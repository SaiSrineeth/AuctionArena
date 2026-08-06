import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { PLAYERS_DATA } from "./playersData.js";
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
 * Creates or retrieves room state
 */
function getOrCreateRoom(roomCode) {
  if (!activeRooms.has(roomCode)) {
    activeRooms.set(roomCode, {
      room_code: roomCode,
      status: "waiting", // "waiting", "live", "ended"
      teams: [],
      players_queue: [...PLAYERS_DATA],
      unsold_players: [],
      current_player_index: 0,
      round: 1, // Round 1 or Round 2
      current_player: null,
      highest_bid: 0,
      leading_team: null, // { id, name }
      timer: 15, // 15-second bidding window
      timer_interval: null,
      skips: new Set(), // set of team_ids that voted skip
      finalized_teams: new Set(), // set of team_ids that marked squad complete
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

// Timer tick runner for room
function startRoomTimer(roomCode) {
  const room = activeRooms.get(roomCode);
  if (!room) return;

  if (room.timer_interval) {
    clearInterval(room.timer_interval);
  }

  room.timer = 15;

  room.timer_interval = setInterval(async () => {
    if (room.status !== "live") {
      clearInterval(room.timer_interval);
      return;
    }

    room.timer -= 1;

    if (room.timer <= 0) {
      clearInterval(room.timer_interval);
      await handlePlayerTimerExpired(roomCode);
    } else {
      io.to(roomCode).emit("timer_tick", { timer: room.timer });
    }
  }, 1000);
}

// Player sold or unsold resolution
async function handlePlayerTimerExpired(roomCode) {
  const room = activeRooms.get(roomCode);
  if (!room || room.status !== "live") return;

  const player = room.current_player;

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
    // Player UNSOLD
    room.unsold_players.push(player);
    io.to(roomCode).emit("player_unsold", { player: player });
  }

  // Move to next player after brief 2-second pause
  setTimeout(async () => {
    await moveToNextPlayer(roomCode);
  }, 2000);
}

// Move to next player in queue or transition to Round 2 / End
async function moveToNextPlayer(roomCode) {
  const room = activeRooms.get(roomCode);
  if (!room) return;

  room.skips.clear();
  room.highest_bid = 0;
  room.leading_team = null;

  const nextIndex = room.current_player_index + 1;

  if (nextIndex < room.players_queue.length) {
    room.current_player_index = nextIndex;
    room.current_player = room.players_queue[nextIndex];
    startRoomTimer(roomCode);
    io.to(roomCode).emit("room_state", getSanitizedRoomState(room));
  } else if (room.round === 1 && room.unsold_players.length > 0) {
    // Transition to Round 2 for unsold players
    room.round = 2;
    room.players_queue = [...room.unsold_players];
    room.unsold_players = [];
    room.current_player_index = 0;
    room.current_player = room.players_queue[0];

    io.to(roomCode).emit("round_changed", { round: 2 });
    startRoomTimer(roomCode);
    io.to(roomCode).emit("room_state", getSanitizedRoomState(room));
  } else {
    // Auction Complete
    await finishAuction(roomCode);
  }
}

// Complete Auction and trigger Featherless AI
async function finishAuction(roomCode) {
  const room = activeRooms.get(roomCode);
  if (!room) return;

  if (room.timer_interval) {
    clearInterval(room.timer_interval);
  }

  room.status = "ended";
  room.current_player = null;

  // Run AI analysis
  const results = await analyzeAuctionWithAI(room.teams, room.purchases);
  room.ai_results = results;

  io.to(roomCode).emit("auction_ended", results);
  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));
}

// --- Express API Routes ---

app.get("/", (req, res) => {
  res.send("IPL Auction Real-Time API Running 🚀");
});

// Seed players route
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
      room_code: roomCode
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

    // Check if team name exists in room
    const existing = room.teams.find((t) => t.name.toLowerCase() === team_name.trim().toLowerCase());
    if (existing) {
      return res.json({ message: "Rejoined room", team: existing });
    }

    const isHost = room.teams.length === 0; // First team is Host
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

// Auction Results endpoint
app.get(["/auction-result", "/auction-result/:roomCode"], async (req, res) => {
  try {
    const roomCode = req.params.roomCode || Array.from(activeRooms.keys())[0];
    const room = activeRooms.get(roomCode);

    if (!room) {
      // Fallback demo mock response
      const demoTeams = [
        { id: "t1", name: "Mumbai Champions", budget: 1200000000, remaining_budget: 80000000 },
        { id: "t2", name: "Chennai Royals", budget: 1200000000, remaining_budget: 120000000 },
        { id: "t3", name: "Bangalore Strikers", budget: 1200000000, remaining_budget: 50000000 }
      ];
      const demoPurchases = [
        { team_id: "t1", price: 200000000, player: PLAYERS_DATA[0] },
        { team_id: "t1", price: 240000000, player: PLAYERS_DATA[6] },
        { team_id: "t2", price: 180000000, player: PLAYERS_DATA[1] },
        { team_id: "t3", price: 220000000, player: PLAYERS_DATA[12] }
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

  startRoomTimer(roomCode);

  io.to(roomCode).emit("auction_started");
  io.to(roomCode).emit("room_state", getSanitizedRoomState(room));

  return { message: "Auction started 🚀", room_state: getSanitizedRoomState(room) };
}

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

  // Place Bid Event (+25L, +50L, +1Cr)
  socket.on("place_bid", ({ room_code, team_id, increment }) => {
    const room = activeRooms.get(room_code);
    if (!room || room.status !== "live") return;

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

    // Rule Enforcement: Overseas Limit (Max 5)
    if (player.is_overseas) {
      const overseasCount = currentBought.filter((p) => p.player?.is_overseas).length;
      if (overseasCount >= 5) {
        socket.emit("error_msg", "Overseas player limit reached (Max 5 foreign players).");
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
    startRoomTimer(room_code);

    io.to(room_code).emit("bid_updated", {
      highest_bid: room.highest_bid,
      leading_team: room.leading_team,
      last_bidder: team.name
    });

    io.to(room_code).emit("room_state", getSanitizedRoomState(room));
  });

  // Skip Vote Event
  socket.on("vote_skip", ({ room_code, team_id }) => {
    const room = activeRooms.get(room_code);
    if (!room || room.status !== "live") return;

    if (room.skips.has(team_id)) {
      room.skips.delete(team_id);
    } else {
      room.skips.add(team_id);
    }

    // Check if ALL teams in room voted skip
    if (room.teams.length > 0 && room.skips.size >= room.teams.length) {
      clearInterval(room.timer_interval);
      io.to(room_code).emit("player_skipped", { player: room.current_player });
      setTimeout(async () => {
        await moveToNextPlayer(room_code);
      }, 1000);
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
    if (!team || !team.is_host) {
      socket.emit("error_msg", "Only the host can end the auction.");
      return;
    }

    await finishAuction(room_code);
  });

  // Mark Squad Final Event
  socket.on("mark_squad_final", ({ room_code, team_id }) => {
    const room = activeRooms.get(room_code);
    if (!room || room.status !== "live") return;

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
