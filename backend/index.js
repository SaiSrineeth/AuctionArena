import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { PLAYERS_DATA, sortPlayersByRoleOrder } from "./playersData.js";
import { analyzeAuctionWithAI } from "./aiService.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Initialize Supabase if credentials exist, otherwise log fallback
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
let supabase = null;

if (supabaseUrl && supabaseAnonKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log("Supabase client initialized ✅");
  } catch (err) {
    console.warn("Supabase init error:", err.message);
  }
}

// In-Memory state for fast, synchronized real-time room sessions
const activeRooms = new Map();

/**
 * Creates or retrieves room state with all 166 players sorted:
 * 1. Batsmen -> 2. Wicketkeepers -> 3. Bowlers -> 4. All-rounders
 */
function getOrCreateRoom(roomCode) {
  if (!activeRooms.has(roomCode)) {
    activeRooms.set(roomCode, {
      room_code: roomCode,
      status: "waiting", // "waiting", "live", "paused", "ended"
      teams: [],
      players_queue: sortPlayersByRoleOrder([...PLAYERS_DATA]),
      unsold_players: [],
      current_player_index: 0,
      round: 1, // Round 1, Round 2, Round 3...
      current_player: null,
      highest_bid: 0,
      leading_team: null, // { id, name }
      timer: 15, // 15-second bidding window
      timer_interval: null,
      skips: new Set(), // set of team_ids that voted skip
      finalized_teams: new Set(), // set of team_ids that marked squad complete
      is_transitioning: false,
      purchases: [], // Array of { team_id, player_id, price, player }
      bid_history: [], // Array of { team_name, amount, player_name, timestamp }
      ai_results: null
    });
  }
  return activeRooms.get(roomCode);
}

// Helper to sanitize room state for client emission
function getSanitizedRoomState(room) {
  return {
    room_code: room.room_code,
    status: room.status,
    teams: room.teams,
    current_player: room.current_player,
    current_player_index: room.current_player_index,
    total_players: room.players_queue.length,
    unsold_count: room.unsold_players.length,
    round: room.round,
    highest_bid: room.highest_bid,
    leading_team: room.leading_team,
    timer: room.timer,
    skips_count: room.skips.size,
    finalized_teams: Array.from(room.finalized_teams || []),
    purchases: room.purchases,
    bid_history: room.bid_history.slice(-10), // Last 10 bids
    ai_results: room.ai_results
  };
}

// Timer tick runner for room with configurable duration
function startRoomTimer(roomCode, duration = 15) {
  const room = activeRooms.get(roomCode);
  if (!room) return;

  if (room.timer_interval) {
    clearInterval(room.timer_interval);
    room.timer_interval = null;
  }

  room.timer = duration;

  room.timer_interval = setInterval(async () => {
    if (room.status !== "live") {
      clearInterval(room.timer_interval);
      room.timer_interval = null;
      return;
    }

    room.timer -= 1;

    if (room.timer <= 0) {
      clearInterval(room.timer_interval);
      room.timer_interval = null;
      await handlePlayerTimerExpired(roomCode);
    } else {
      io.to(roomCode).emit("timer_tick", { timer: room.timer });
    }
  }, 1000);
}

// Player sold or unsold resolution
async function handlePlayerTimerExpired(roomCode, delayMs = 2000) {
  const room = activeRooms.get(roomCode);
  if (!room || room.status !== "live" || room.is_transitioning) return;

  room.is_transitioning = true;
  if (room.timer_interval) {
    clearInterval(room.timer_interval);
    room.timer_interval = null;
  }

  const player = room.current_player;
  if (!player) {
    room.is_transitioning = false;
    return;
  }

  if (room.leading_team && room.highest_bid > 0) {
    // Player SOLD
    const winningTeam = room.teams.find((t) => t.id === room.leading_team.id);
    if (winningTeam) {
      winningTeam.remaining_budget -= room.highest_bid;
      room.purchases.push({
        team_id: winningTeam.id,
        player_id: player.id,
        price: room.highest_bid,
        player: player
      });

      // Persist to Supabase if available
      if (supabase) {
        try {
          await supabase.from("team_players").insert([{
            team_id: winningTeam.id,
            player_id: player.id,
            price: room.highest_bid
          }]);
          await supabase.from("teams").update({ remaining_budget: winningTeam.remaining_budget }).eq("id", winningTeam.id);
        } catch (e) {
          console.warn("Supabase record error:", e.message);
        }
      }

      io.to(roomCode).emit("player_sold", {
        player: player,
        winning_team: winningTeam.name,
        price: room.highest_bid
      });
    }
  } else {
    // Player UNSOLD -> add to unsold pool for subsequent rounds
    if (!room.unsold_players.some((p) => p.id === player.id)) {
      room.unsold_players.push(player);
    }
    io.to(roomCode).emit("player_unsold", { player: player });
  }

  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));

  // Move to next player after brief pause
  setTimeout(async () => {
    await moveToNextPlayer(roomCode);
  }, delayMs);
}

// Move to next player in queue or transition to next round if min squad of 11 not reached
async function moveToNextPlayer(roomCode) {
  const room = activeRooms.get(roomCode);
  if (!room || room.status === "ended") return;

  room.skips.clear();
  room.highest_bid = 0;
  room.leading_team = null;
  room.is_transitioning = false;

  const nextIndex = room.current_player_index + 1;

  if (nextIndex < room.players_queue.length) {
    room.current_player_index = nextIndex;
    room.current_player = room.players_queue[nextIndex];
    if (room.status === "live") {
      startRoomTimer(roomCode, 15);
    }
    io.to(roomCode).emit("room_state", getSanitizedRoomState(room));
  } else {
    // Current queue ended. Check if ANY team has < 11 players
    const teamsNeedingPlayers = room.teams.filter((team) => {
      const boughtCount = room.purchases.filter((p) => p.team_id === team.id).length;
      return boughtCount < 11;
    });

    // If any team does NOT have min 11 players and unsold players remain, MUST continue to next round!
    if (teamsNeedingPlayers.length > 0 && room.unsold_players.length > 0) {
      room.round += 1;
      // Re-sort unsold players strictly by: Batsmen -> Wicketkeepers -> Bowlers -> All-rounders
      room.players_queue = sortPlayersByRoleOrder([...room.unsold_players]);
      room.unsold_players = [];
      room.current_player_index = 0;
      room.current_player = room.players_queue[0];

      io.to(roomCode).emit("round_changed", {
        round: room.round,
        total_players: room.players_queue.length,
        teams_needing_players: teamsNeedingPlayers.map((t) => t.name)
      });
      if (room.status === "live") {
        startRoomTimer(roomCode, 15);
      }
      io.to(roomCode).emit("room_state", getSanitizedRoomState(room));
    } else {
      // All teams have >= 11 players (or no unsold players left) -> Auction Complete
      await finishAuction(roomCode);
    }
  }
}

// Complete Auction and trigger Featherless AI
async function finishAuction(roomCode) {
  const room = activeRooms.get(roomCode);
  if (!room) return;

  if (room.timer_interval) {
    clearInterval(room.timer_interval);
    room.timer_interval = null;
  }

  room.status = "ended";
  room.current_player = null;

  // Run AI analysis
  const results = await analyzeAuctionWithAI(room.teams, room.purchases);
  room.ai_results = results;

  io.to(roomCode).emit("auction_ended", results);
  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));
}

// Helper to start auction
function startAuctionInternal(roomCode, teamId) {
  const room = activeRooms.get(roomCode);
  if (!room) return { error: "Room not found" };

  const team = room.teams.find((t) => t.id === teamId);
  // Allow start if team is host or if team is the only team in room
  if (!team || (!team.is_host && room.teams.length > 1)) {
    return { error: "Only the room host can start the auction." };
  }

  room.status = "live";
  room.current_player_index = 0;
  room.current_player = room.players_queue[0];
  room.highest_bid = 0;
  room.leading_team = null;

  startRoomTimer(roomCode, 15);

  io.to(roomCode).emit("auction_started");
  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));

  return { message: "Auction started 🚀", room_state: getSanitizedRoomState(room) };
}

// Helper to pause auction (Host only)
function pauseAuctionInternal(roomCode, teamId) {
  const room = activeRooms.get(roomCode);
  if (!room) return { error: "Room not found" };

  const team = room.teams.find((t) => t.id === teamId);
  if (!team || (!team.is_host && room.teams.length > 1)) {
    return { error: "Only the room host can pause the auction." };
  }

  if (room.status !== "live") {
    return { error: "Auction is not live." };
  }

  if (room.timer_interval) {
    clearInterval(room.timer_interval);
    room.timer_interval = null;
  }

  room.status = "paused";
  io.to(roomCode).emit("auction_paused");
  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));

  return { message: "Auction paused ⏸️", room_state: getSanitizedRoomState(room) };
}

// Helper to resume auction (Host only)
function resumeAuctionInternal(roomCode, teamId) {
  const room = activeRooms.get(roomCode);
  if (!room) return { error: "Room not found" };

  const team = room.teams.find((t) => t.id === teamId);
  if (!team || (!team.is_host && room.teams.length > 1)) {
    return { error: "Only the room host can resume the auction." };
  }

  if (room.status !== "paused") {
    return { error: "Auction is not paused." };
  }

  room.status = "live";
  const resumeSeconds = Math.max(3, room.timer || 15);
  startRoomTimer(roomCode, resumeSeconds);

  io.to(roomCode).emit("auction_resumed");
  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));

  return { message: "Auction resumed ▶️", room_state: getSanitizedRoomState(room) };
}

// --- Express API Routes ---

app.get("/", (req, res) => {
  res.send("AuctionArena Real-Time API Running 🚀");
});

// Seed players route - returns all 166 players
app.get("/players", (req, res) => {
  res.json(PLAYERS_DATA);
});

// Create Auction Room
app.post("/create-auction", async (req, res) => {
  try {
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const room = getOrCreateRoom(roomCode);

    if (supabase) {
      try {
        await supabase.from("auctions").insert([{ room_code: roomCode }]);
      } catch (e) {
        console.warn("Supabase room save warning:", e.message);
      }
    }

    res.json({
      message: "Auction room created successfully",
      room_code: roomCode,
      total_players: room.players_queue.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Join Auction Room
app.post("/join-auction", async (req, res) => {
  try {
    const { room_code, team_name } = req.body;

    if (!room_code || !team_name) {
      return res.status(400).json({ error: "Room code and Team name are required" });
    }

    const cleanRoomCode = room_code.trim().toUpperCase();
    const room = getOrCreateRoom(cleanRoomCode);

    if (room.teams.length >= 8) {
      return res.status(400).json({ error: "Maximum 8 teams allowed per auction room" });
    }

    const existing = room.teams.find((t) => t.name.toLowerCase() === team_name.trim().toLowerCase());
    if (existing) {
      return res.json({ message: "Rejoined room", team: existing });
    }

    const isHost = room.teams.length === 0;
    const newTeam = {
      id: "team_" + Math.random().toString(36).substring(2, 9),
      name: team_name.trim(),
      budget: 1200000000, // 120 Cr
      remaining_budget: 1200000000,
      is_host: isHost
    };

    room.teams.push(newTeam);

    if (supabase) {
      try {
        const { data: auc } = await supabase.from("auctions").select("id").eq("room_code", cleanRoomCode).single();
        if (auc) {
          await supabase.from("teams").insert([{
            auction_id: auc.id,
            name: newTeam.name,
            budget: 1200000000,
            remaining_budget: 1200000000
          }]);
        }
      } catch (e) {
        console.warn("Supabase team save warning:", e.message);
      }
    }

    io.to(cleanRoomCode).emit("room_state", getSanitizedRoomState(room));

    res.json({
      message: "Joined auction successfully",
      team: newTeam,
      room_code: cleanRoomCode
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Auction REST API
app.post("/start-auction", (req, res) => {
  try {
    const { room_code, team_id } = req.body;
    const result = startAuctionInternal(room_code, team_id);
    if (result.error) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pause Auction REST API
app.post("/pause-auction", (req, res) => {
  try {
    const { room_code, team_id } = req.body;
    const result = pauseAuctionInternal(room_code, team_id);
    if (result.error) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resume Auction REST API
app.post("/resume-auction", (req, res) => {
  try {
    const { room_code, team_id } = req.body;
    const result = resumeAuctionInternal(room_code, team_id);
    if (result.error) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auction Results endpoint
app.get(["/auction-result", "/auction-result/:roomCode"], async (req, res) => {
  try {
    const roomCode = req.params.roomCode || Array.from(activeRooms.keys())[0];
    const room = activeRooms.get(roomCode);

    if (!room) {
      const demoTeams = [
        { id: "t1", name: "Mumbai Champions", budget: 1200000000, remaining_budget: 80000000 },
        { id: "t2", name: "Chennai Royals", budget: 1200000000, remaining_budget: 120000000 },
        { id: "t3", name: "Bangalore Strikers", budget: 1200000000, remaining_budget: 50000000 }
      ];
      const demoPurchases = [
        { team_id: "t1", price: 200000000, player: PLAYERS_DATA[0] },
        { team_id: "t1", price: 240000000, player: PLAYERS_DATA[64] },
        { team_id: "t2", price: 180000000, player: PLAYERS_DATA[1] },
        { team_id: "t3", price: 220000000, player: PLAYERS_DATA[42] }
      ];
      const result = await analyzeAuctionWithAI(demoTeams, demoPurchases);
      return res.json(result);
    }

    if (!room.ai_results) {
      room.ai_results = await analyzeAuctionWithAI(room.teams, room.purchases);
    }

    res.json(room.ai_results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Socket.io Real-Time Event Handlers ---

io.on("connection", (socket) => {
  console.log("Socket Client connected:", socket.id);

  // Join Room Event
  socket.on("join_room", ({ room_code, team_id }) => {
    if (!room_code) return;
    const cleanCode = room_code.trim().toUpperCase();
    socket.join(cleanCode);

    const room = getOrCreateRoom(cleanCode);
    socket.emit("room_state", getSanitizedRoomState(room));
    io.to(cleanCode).emit("room_state", getSanitizedRoomState(room));
  });

  // Start Auction Event (Host Only)
  socket.on("start_auction", ({ room_code, team_id }) => {
    const result = startAuctionInternal(room_code, team_id);
    if (result.error) {
      socket.emit("error_msg", result.error);
    }
  });

  // Pause Auction Event (Host Only)
  socket.on("pause_auction", ({ room_code, team_id }) => {
    const result = pauseAuctionInternal(room_code, team_id);
    if (result.error) {
      socket.emit("error_msg", result.error);
    }
  });

  // Resume Auction Event (Host Only)
  socket.on("resume_auction", ({ room_code, team_id }) => {
    const result = resumeAuctionInternal(room_code, team_id);
    if (result.error) {
      socket.emit("error_msg", result.error);
    }
  });

  // Place Bid Event (+25L, +50L, +1Cr)
  socket.on("place_bid", ({ room_code, team_id, increment }) => {
    const room = activeRooms.get(room_code);
    if (!room) return;

    if (room.status === "paused") {
      socket.emit("error_msg", "Auction is currently paused by the host.");
      return;
    }

    if (room.status !== "live" || room.is_transitioning) return;

    const team = room.teams.find((t) => t.id === team_id);
    if (!team) {
      socket.emit("error_msg", "Team not recognized.");
      return;
    }

    const player = room.current_player;
    if (!player) return;

    const nextBid = room.highest_bid === 0 ? player.base_price : room.highest_bid + increment;

    // Rule Enforcement: Cannot bid beyond remaining purse
    if (nextBid > team.remaining_budget) {
      socket.emit("error_msg", `Insufficient purse! Remaining budget is ₹${(team.remaining_budget / 10000000).toFixed(2)} Cr.`);
      return;
    }

    // Rule Enforcement: Max Squad limit (15)
    const currentBought = room.purchases.filter((p) => p.team_id === team.id);
    if (currentBought.length >= 15) {
      socket.emit("error_msg", "Squad limit reached (Max 15 players).");
      return;
    }

    // Rule Enforcement: Reserve minimum ₹30L per remaining mandatory slot (Min 11 players)
    const remainingSlotsNeeded = Math.max(0, 11 - (currentBought.length + 1));
    const minReserveRequired = remainingSlotsNeeded * 3000000;
    if (team.remaining_budget - nextBid < minReserveRequired) {
      socket.emit(
        "error_msg",
        `Must reserve at least ₹${(minReserveRequired / 10000000).toFixed(2)} Cr for your remaining ${remainingSlotsNeeded} mandatory squad slot(s) (Min 11 players).`
      );
      return;
    }

    // Rule Enforcement: Overseas Limit (Max 5)
    if (player.is_overseas) {
      const overseasCount = currentBought.filter((p) => p.player?.is_overseas).length;
      if (overseasCount >= 5) {
        socket.emit("error_msg", "Overseas player limit reached (Max 5 foreign players).");
        return;
      }
    }

    // Rule Enforcement: Role maximum limits (keeping room for min role requirements)
    const ROLE_MAX_LIMITS = {
      Batsman: 7,
      Bowler: 7,
      "All-rounder": 5,
      Wicketkeeper: 3
    };
    const maxForRole = ROLE_MAX_LIMITS[player.role];
    if (maxForRole) {
      const roleCount = currentBought.filter((p) => p.player?.role === player.role).length;
      if (roleCount >= maxForRole) {
        socket.emit("error_msg", `Role limit reached: Maximum ${maxForRole} ${player.role}s allowed per squad.`);
        return;
      }
    }

    // Record Valid Bid
    room.highest_bid = nextBid;
    room.leading_team = { id: team.id, name: team.name };
    room.skips.clear(); // Reset skip votes on new bid

    room.bid_history.push({
      team_name: team.name,
      amount: nextBid,
      player_name: player.name,
      timestamp: new Date().toLocaleTimeString()
    });

    // Reset Timer back to 15s upon new bid
    startRoomTimer(room_code, 15);

    io.to(room_code).emit("bid_updated", {
      highest_bid: room.highest_bid,
      leading_team: room.leading_team,
      last_bidder: team.name
    });

    io.to(room_code).emit("room_state", getSanitizedRoomState(room));
  });

  // Skip Vote Event
  socket.on("vote_skip", async ({ room_code, team_id }) => {
    const room = activeRooms.get(room_code);
    if (!room || room.status !== "live" || room.is_transitioning) return;

    if (room.skips.has(team_id)) {
      room.skips.delete(team_id);
    } else {
      room.skips.add(team_id);
    }

    // Check if ALL teams in room voted skip
    if (room.teams.length > 0 && room.skips.size >= room.teams.length) {
      io.to(room_code).emit("player_skipped", {
        player: room.current_player,
        had_bid: Boolean(room.leading_team && room.highest_bid > 0)
      });
      await handlePlayerTimerExpired(room_code, 800);
    } else {
      io.to(room_code).emit("skip_updated", { skips_count: room.skips.size });
      io.to(room_code).emit("room_state", getSanitizedRoomState(room));
    }
  });

  // End Auction (Host Only)
  socket.on("end_auction", async ({ room_code, team_id }) => {
    const room = activeRooms.get(room_code);
    if (!room) return;

    const team = room.teams.find((t) => t.id === team_id);
    if (!team || (!team.is_host && room.teams.length > 1)) {
      socket.emit("error_msg", "Only the host can end the auction.");
      return;
    }

    await finishAuction(room_code);
  });

  // Mark Squad Final Event
  socket.on("mark_squad_final", ({ room_code, team_id }) => {
    const room = activeRooms.get(room_code);
    if (!room || (room.status !== "live" && room.status !== "paused")) return;

    const teamBought = room.purchases.filter((p) => p.team_id === team_id);
    if (teamBought.length < 11) {
      socket.emit("error_msg", "Minimum 11 players required before marking squad complete.");
      return;
    }

    if (!room.finalized_teams) room.finalized_teams = new Set();

    if (room.finalized_teams.has(team_id)) {
      room.finalized_teams.delete(team_id);
    } else {
      room.finalized_teams.add(team_id);
    }

    io.to(room_code).emit("room_state", getSanitizedRoomState(room));
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`AuctionArena Real-Time Server running on port ${PORT} 🚀`);
});
