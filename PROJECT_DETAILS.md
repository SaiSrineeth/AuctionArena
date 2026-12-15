# AuctionArena — Complete Project Architecture & Specification Guide

## 1. Project Overview
**AuctionArena** is a full-stack, real-time multiplayer cricket player auction platform designed to simulate a professional franchise auction. The platform connects 1 to 8 players in a synchronized live room where participants draft squads under real-world budgetary and composition constraints.

- **Platform Name:** AuctionArena
- **Theme:** Dark & Light Glassmorphism with Live Broadcaster Aesthetics
- **Architecture:** Client-Server Real-Time WebSockets (Socket.io) + REST API + Supabase PostgreSQL + Featherless AI

---

## 2. Franchise Setup & Purse Rules
- **Starting Budget (Purse):** Fixed budget of **₹120 Crore (₹120,00,00,000 INR)** per franchise.
- **Squad Size Constraints:**
  - **Minimum Squad:** 11 Players
  - **Maximum Squad:** 15 Players
- **Foreign / Overseas Player Limit:** Maximum **5 Overseas Players** per squad.
- **Playing XI Composition Requirements (Evaluated by AI Engine):**
  - Minimum **4 Batsmen**
  - Minimum **4 Bowlers**
  - Minimum **2 All-rounders**
  - Minimum **1 Wicketkeeper**
- **Purse Cap:** A franchise cannot place a bid that exceeds their current remaining purse balance.

---

## 3. Database Player Pool (166 Players)
All 166 real cricket players from the database are retrieved and presented in a strict sequential category order:

1. **Batsmen (42 Players):**
   - Openers, top-order anchors, and middle-order aggressors.
   - Includes marquee stars such as Virat Kohli, Rohit Sharma, Shubman Gill, Suryakumar Yadav, Yashasvi Jaiswal, Travis Head, David Miller, etc.
2. **Wicketkeepers (22 Players):**
   - Wicketkeeper-batsmen and clutch finishers.
   - Includes MS Dhoni, Rishabh Pant, Heinrich Klaasen, Jos Buttler, Nicholas Pooran, Sanju Samson, KL Rahul, Quinton de Kock, etc.
3. **Bowlers (59 Players):**
   - Express pace, swing bowlers, and spinners.
   - Includes Jasprit Bumrah, Mitchell Starc, Pat Cummins, Trent Boult, Rashid Khan, Kagiso Rabada, Mohammed Shami, Arshdeep Singh, Yuzvendra Chahal, etc.
4. **All-rounders (43 Players):**
   - Elite dual-threat players delivering batting depth and bowling overs.
   - Includes Hardik Pandya, Ravindra Jadeja, Sunil Narine, Axar Patel, Cameron Green, Liam Livingstone, Glenn Phillips, etc.

### Uncapped Players Integration:
- Uncapped domestic prodigies (e.g., Rinku Singh, Ayush Badoni, Harshit Rana, Mayank Yadav) are **seamlessly categorized into their true playing roles** (Batsmen, Bowlers, Wicketkeepers, All-rounders).
- Uncapped players feature an **Uncapped** badge, but they are not segregated into an isolated auction stage.

### Player Ratings During Auction:
- **Base ratings are hidden during the live bidding stage** to emulate realistic scouting uncertainty. Ratings are analyzed and revealed only during the final AI squad evaluation.

---

## 4. Live Auction Mechanics & Bidding Console
- **Synchronized Live Timer:**
  - 15-second countdown timer runs on the server and broadcasts 1-second ticks (`timer_tick`) to all connected clients.
  - Every valid bid placed immediately **resets the timer back to 15 seconds**, ensuring fair bidding competition.
- **Three Quick-Bid Increment Buttons:**
  - `+ ₹25 Lakhs` (25,00,000 INR)
  - `+ ₹50 Lakhs` (50,00,000 INR)
  - `+ ₹1 Crore` (1,00,00,000 INR)
- **Consensus Skip System:**
  - Every franchise has a **SKIP PLAYER** toggle.
  - When **all connected franchises** in the room vote skip, the current player is immediately skipped and sent to the unsold pool to save time.
- **Host Auction Controls:**
  - **Start Auction:** Host triggers the live sequence when all friends have joined the lobby.
  - **Pause Auction (`⏸️ Pause`):** Host can freeze the countdown and lock bidding at any instant.
  - **Resume Auction (`▶️ Resume`):** Host unfreezes the room and resumes the timer from where it was paused.
  - **Complete & Analyze Auction (`⏹️ End`):** Host can conclude the auction at any moment to trigger AI analytics.

---

## 5. Multi-Round Progression (Min 11 Rule)
- When a round ends (all players in queue have been put up for auction):
  - The system checks if every franchise has acquired at least **11 players**.
  - If **any franchise has fewer than 11 players** and unsold players remain:
    - The room advances automatically to **Round 2, Round 3, etc.**
    - The unsold players are re-queued and re-ordered in the exact same sequence: **Batsmen → Wicketkeepers → Bowlers → All-rounders**.
  - If all teams have reached 11+ players, or when the host chooses to end, the auction concludes.
- **Mark Squad Complete:** Any franchise with 11+ players can mark their squad complete.

---

## 6. Featherless AI Analytics & Awards Engine
When the auction finishes, the system sends the full squads to **Featherless AI** (`Qwen/Qwen2.5-7B-Instruct` via `https://api.featherless.ai/v1/chat/completions`) using the `FEATHERLESS_API_KEY`:

1. **Best Playing XI Selection:**
   - The AI evaluates each squad's players and selects the top balanced 11 (satisfying 4 Bat, 4 Bowl, 2 AR, 1 WK).
2. **Team Rating (Out of 10):**
   - Weighted score calculated from player ratings, balance, bowling depth, batting firepower, and remaining purse efficiency.
3. **Special Awards:**
   - 🏆 **Best Squad:** Franchise with the highest rating and squad depth.
   - 💰 **Costliest Player:** Player sold for the highest bid in the auction.
   - ⚖️ **Most Balanced Team:** Franchise with the cleanest role distribution.
   - 💎 **Steal of the Auction:** High-rated player acquired at a budget-friendly price.
4. **Podium Presentation:**
   - Gold, Silver, and Bronze podium with animated confetti fireworks.
   - Complete comparison matrix showing spent budget, remaining purse, squad size, and AI commentary.

---

## 7. Full-Stack Tech Stack
| Component | Technology | Role |
| :--- | :--- | :--- |
| **Frontend UI** | React 19, Vite 8, React Router 7 | Responsive, Glassmorphic Dark/Light interface |
| **Real-time Client** | Socket.io-client 4.8 | Low-latency state sync, live countdown, instant bids |
| **Celebrations** | Canvas-Confetti | Victory podium animation |
| **Backend Server** | Node.js 22, Express 5 | REST API endpoints, room management |
| **WebSockets** | Socket.io Server 4.8 | Bid broadcasting, pause/resume, timer coordination |
| **Database** | Supabase PostgreSQL | 166 Players catalog, auctions, teams, purchases |
| **AI Scouting** | Featherless AI | LLM evaluation for Best XI, team ratings, awards |

---

## 8. Running the Application Locally
### Start Backend Server:
```bash
cd backend
node index.js
# Backend runs on http://localhost:3000
```

### Start Frontend Application:
```bash
cd frontend
npm run dev
# Frontend runs on http://localhost:5173
```
