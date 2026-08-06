import dotenv from "dotenv";
import { PLAYERS_DATA } from "./playersData.js";
dotenv.config();

/**
 * Heuristic team analysis algorithm used as primary logic or fallback
 */
export function analyzeTeamsHeuristic(teams, purchases) {
  // If no teams present, generate sample preview teams
  if (!teams || teams.length === 0) {
    teams = [
      { id: "t1", name: "Mumbai Champions", budget: 1200000000, remaining_budget: 180000000 },
      { id: "t2", name: "Chennai Super Royals", budget: 1200000000, remaining_budget: 220000000 },
      { id: "t3", name: "Bangalore Strikers", budget: 1200000000, remaining_budget: 120000000 }
    ];
    purchases = [
      { team_id: "t1", price: 200000000, player: PLAYERS_DATA[0] }, // Virat Kohli
      { team_id: "t1", price: 240000000, player: PLAYERS_DATA[6] }, // Jasprit Bumrah
      { team_id: "t1", price: 150000000, player: PLAYERS_DATA[12] }, // Heinrich Klaasen
      { team_id: "t1", price: 180000000, player: PLAYERS_DATA[17] }, // Hardik Pandya
      { team_id: "t1", price: 30000000, player: PLAYERS_DATA[23] }, // Rinku Singh
      { team_id: "t2", price: 180000000, player: PLAYERS_DATA[1] }, // Rohit Sharma
      { team_id: "t2", price: 220000000, player: PLAYERS_DATA[8] }, // Rashid Khan
      { team_id: "t2", price: 200000000, player: PLAYERS_DATA[13] }, // MS Dhoni
      { team_id: "t3", price: 220000000, player: PLAYERS_DATA[2] }, // Suryakumar Yadav
      { team_id: "t3", price: 240000000, player: PLAYERS_DATA[7] }  // Mitchell Starc
    ];
  }
  const teamStats = teams.map((team) => {
    const teamBought = purchases.filter((p) => p.team_id === team.id);
    const boughtPlayers = teamBought.map((p) => p.players || p.player);

    const batsmen = boughtPlayers.filter((p) => p.role === "Batsman");
    const bowlers = boughtPlayers.filter((p) => p.role === "Bowler");
    const keepers = boughtPlayers.filter((p) => p.role === "Wicketkeeper");
    const allrounders = boughtPlayers.filter((p) => p.role === "All-rounder");
    const overseas = boughtPlayers.filter((p) => p.is_overseas);

    const totalSpent = teamBought.reduce((sum, p) => sum + (p.price || 0), 0);
    const remainingBudget = team.remaining_budget !== undefined ? team.remaining_budget : (1200000000 - totalSpent);

    // Pick best 11
    // Sort players by rating descending
    const sortedPlayers = [...boughtPlayers].sort((a, b) => (b.rating || 8) - (a.rating || 8));

    // Draft best 11 obeying role minimums if available
    let xi = [];
    const pickRoles = (pool, count) => {
      const selected = pool.slice(0, count);
      xi.push(...selected);
      return pool.slice(count);
    };

    let remBat = pickRoles(sortedPlayers.filter((p) => p.role === "Batsman"), 4);
    let remBowl = pickRoles(sortedPlayers.filter((p) => p.role === "Bowler"), 4);
    let remAR = pickRoles(sortedPlayers.filter((p) => p.role === "All-rounder"), 2);
    let remWK = pickRoles(sortedPlayers.filter((p) => p.role === "Wicketkeeper"), 1);

    // Fill remaining spots up to 11 with highest rated available
    const remainingPool = [...remBat, ...remBowl, ...remAR, ...remWK].sort(
      (a, b) => (b.rating || 8) - (a.rating || 8)
    );

    while (xi.length < 11 && remainingPool.length > 0) {
      xi.push(remainingPool.shift());
    }

    // If squad size is less than 11, take all available
    if (xi.length < 11 && boughtPlayers.length > 0) {
      xi = [...boughtPlayers].slice(0, 11);
    }

    // Calculate rating out of 10
    const avgPlayerRating = xi.length > 0
      ? xi.reduce((acc, p) => acc + (p.rating || 8.0), 0) / xi.length
      : 5.0;

    // Balance bonus
    let balanceBonus = 0;
    if (batsmen.length >= 4) balanceBonus += 0.3;
    if (bowlers.length >= 4) balanceBonus += 0.3;
    if (allrounders.length >= 2) balanceBonus += 0.2;
    if (keepers.length >= 1) balanceBonus += 0.2;
    if (overseas.length <= 5) balanceBonus += 0.2;

    const finalRating = Math.min(10.0, Math.max(1.0, +(avgPlayerRating * 0.8 + balanceBonus).toFixed(1)));

    return {
      team_id: team.id,
      name: team.name,
      players_count: boughtPlayers.length,
      spent: totalSpent,
      remaining: remainingBudget,
      rating: finalRating,
      batsmen_count: batsmen.length,
      bowlers_count: bowlers.length,
      allrounders_count: allrounders.length,
      keepers_count: keepers.length,
      overseas_count: overseas.length,
      best_11: xi,
      all_bought: boughtPlayers,
      commentary: `Solid squad of ${boughtPlayers.length} players with strong core depth.`
    };
  });

  // Sort teams by rating descending
  teamStats.sort((a, b) => b.rating - a.rating);

  // Awards calculation
  let costliestPlayer = null;
  let highestBid = 0;
  let stealPlayer = null;
  let bestStealValue = 0;

  purchases.forEach((p) => {
    const player = p.players || p.player;
    if (p.price > highestBid && player) {
      highestBid = p.price;
      costliestPlayer = {
        name: player.name,
        price: p.price,
        team_name: teams.find((t) => t.id === p.team_id)?.name || "Unknown Team"
      };
    }

    // Steal value = rating / (price in Cr)
    const priceInCr = (p.price || 20000000) / 10000000;
    const stealValue = (player?.rating || 8.0) / Math.max(0.2, priceInCr);
    if (stealValue > bestStealValue && player) {
      bestStealValue = stealValue;
      stealPlayer = {
        name: player.name,
        rating: player.rating,
        price: p.price,
        team_name: teams.find((t) => t.id === p.team_id)?.name || "Unknown Team"
      };
    }
  });

  // Most balanced team
  const mostBalanced = [...teamStats].sort((a, b) => {
    const scoreA = Math.abs(a.batsmen_count - 4) + Math.abs(a.bowlers_count - 4) + Math.abs(a.allrounders_count - 2) + Math.abs(a.keepers_count - 1);
    const scoreB = Math.abs(b.batsmen_count - 4) + Math.abs(b.bowlers_count - 4) + Math.abs(b.allrounders_count - 2) + Math.abs(b.keepers_count - 1);
    return scoreA - scoreB;
  })[0];

  return {
    top_3: teamStats.slice(0, 3),
    all_teams: teamStats,
    winner: teamStats[0] || null,
    awards: {
      best_squad: teamStats[0]?.name || "N/A",
      costliest_player: costliestPlayer || { name: "N/A", price: 0, team_name: "N/A" },
      most_balanced: mostBalanced?.name || "N/A",
      steal_of_auction: stealPlayer || { name: "N/A", rating: 9.0, price: 0, team_name: "N/A" }
    }
  };
}

/**
 * Main AI Analysis function calling Featherless AI API with fallback
 */
export async function analyzeAuctionWithAI(teams, purchases) {
  const baseAnalysis = analyzeTeamsHeuristic(teams, purchases);

  const apiKey = process.env.FEATHERLESS_API_KEY;
  if (!apiKey) {
    console.log("No FEATHERLESS_API_KEY found, using heuristic analysis.");
    return baseAnalysis;
  }

  try {
    const promptData = baseAnalysis.all_teams.map((t) => ({
      team_name: t.name,
      bought_players: t.all_bought.map((p) => `${p.name} (${p.role}, Rating: ${p.rating})`),
      total_spent_cr: (t.spent / 10000000).toFixed(2),
      remaining_purse_cr: (t.remaining / 10000000).toFixed(2)
    }));

    const systemPrompt = `You are an elite IPL Cricket Auction Analyst and Head Scout. Analyze these IPL auction squads and produce realistic expert evaluations, playing XIs, ratings (1.0 to 10.0), and awards.
Output strictly valid JSON with no markdown formatting around it.

Expected JSON format:
{
  "team_evaluations": [
    {
      "team_name": "string",
      "rating": 8.8,
      "ai_commentary": "Brief 2-sentence expert verdict on squad balance and title chance."
    }
  ],
  "winner_summary": "1 sentence why the top team won the auction."
}`;

    const userPrompt = `Here is the final auction data for teams: ${JSON.stringify(promptData, null, 2)}`;

    const response = await fetch("https://api.featherless.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "Qwen/Qwen2.5-7B-Instruct",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      console.warn("Featherless AI HTTP error:", response.status, await response.text());
      return baseAnalysis;
    }

    const resJson = await response.json();
    const content = resJson.choices?.[0]?.message?.content;

    if (content) {
      // Clean JSON content if wrapped in ```json ... ```
      const cleaned = content.replace(/```json/g, "").replace(/```/g, "").trim();
      const aiResult = JSON.parse(cleaned);

      if (aiResult.team_evaluations && Array.isArray(aiResult.team_evaluations)) {
        aiResult.team_evaluations.forEach((evalItem) => {
          const match = baseAnalysis.all_teams.find((t) => t.name === evalItem.team_name);
          if (match) {
            if (evalItem.rating) match.rating = Math.min(10.0, Math.max(1.0, +evalItem.rating.toFixed(1)));
            if (evalItem.ai_commentary) match.commentary = evalItem.ai_commentary;
          }
        });

        // Re-sort after AI ratings
        baseAnalysis.all_teams.sort((a, b) => b.rating - a.rating);
        baseAnalysis.top_3 = baseAnalysis.all_teams.slice(0, 3);
        baseAnalysis.winner = baseAnalysis.all_teams[0];
        baseAnalysis.awards.best_squad = baseAnalysis.winner?.name || baseAnalysis.awards.best_squad;
        if (aiResult.winner_summary) {
          baseAnalysis.winner_summary = aiResult.winner_summary;
        }
      }
    }

    return baseAnalysis;
  } catch (err) {
    console.error("Error executing Featherless AI analysis:", err.message);
    return baseAnalysis;
  }
}
