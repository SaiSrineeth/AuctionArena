import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const About = () => {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', padding: '24px 14px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        
        {/* Navigation & Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <button
              onClick={() => navigate('/')}
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-primary)',
                padding: '8px 16px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              ← Back to Arena
            </button>
          </div>

          <button onClick={toggleTheme} className="theme-toggle-btn">
            {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>

        {/* Title Header */}
        <div className="glass-card auction-card-pad" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-gold)', fontWeight: '800' }}>
            OFFICIAL PLATFORM ARCHITECTURE & RULEBOOK
          </span>
          <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 3rem)', fontWeight: '900', margin: '12px 0 14px 0', lineHeight: 1.15 }}>
            Auction<span className="gradient-text-gold">Arena</span> System Guide
          </h1>
          <p style={{ fontSize: 'clamp(0.95rem, 2.2vw, 1.12rem)', color: 'var(--text-secondary)', maxWidth: '720px', margin: '0 auto', lineHeight: 1.6 }}>
            A comprehensive overview of the full-stack real-time cricket auction engine, rule enforcement algorithms, multi-round auction flows, and Featherless AI squad analytics.
          </p>
        </div>

        {/* Section 1: Core Mechanics */}
        <div className="glass-card auction-card-pad">
          <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--accent-cyan)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            ⚡ 1. Platform Overview & Real-Time Engine
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '16px', fontSize: '0.95rem' }}>
            <strong>AuctionArena</strong> is a real-time multiplayer cricket auction simulation platform designed for 1 to 8 players. Users can create a custom auction room or join an existing room with an alphanumeric 6-character room code.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '14px' }}>
            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
              <strong style={{ color: 'var(--accent-gold)', display: 'block', marginBottom: '6px' }}>Starting Purse</strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Each franchise is allocated a fixed budget of <strong>₹120 Crore (₹120,00,00,000)</strong> at room creation.</span>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
              <strong style={{ color: 'var(--accent-cyan)', display: 'block', marginBottom: '6px' }}>Host Privileges</strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>The room creator is designated as the Host with authority to Start, Pause, Resume, and Conclude the auction at any moment.</span>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
              <strong style={{ color: 'var(--accent-green)', display: 'block', marginBottom: '6px' }}>WebSocket Synchronization</strong>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Powered by Socket.io, every bid, timer tick, player sale, and pause state is propagated instantly across all connected clients.</span>
            </div>
          </div>
        </div>

        {/* Section 2: Player Database & Sequence */}
        <div className="glass-card auction-card-pad">
          <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--accent-gold)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            🏏 2. Database Player Pool & Ordered Sequence
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '16px', fontSize: '0.95rem' }}>
            The database stores a curated pool of <strong>166 premier cricketers</strong> spanning international superstars, seasoned league veterans, and rising domestic prodigies.
          </p>

          <div style={{ background: 'var(--bg-input)', padding: '18px', borderRadius: '14px', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '12px' }}>
              Sequential Category Order (Enforced)
            </h3>
            <ol style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: '0.92rem' }}>
              <li><strong style={{ color: 'var(--text-primary)' }}>Batsmen (42 Players):</strong> Top-order openers, anchors, and middle-order powerhitters.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Wicketkeepers (22 Players):</strong> Explosive keeper-batsmen and match-finishers.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Bowlers (59 Players):</strong> Express pacers, swing spearheads, and mystery spinners.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>All-rounders (43 Players):</strong> Elite two-dimensional players delivering batting depth and key overs.</li>
            </ol>
          </div>

          <div style={{ background: 'rgba(234, 160, 35, 0.08)', border: '1px solid rgba(234, 160, 35, 0.25)', padding: '14px', borderRadius: '12px', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            💡 <strong>Integration of Uncapped Talent:</strong> Emerging and uncapped talents are directly integrated into their primary roles (Batsman, Wicketkeeper, Bowler, or All-rounder). Base ratings are masked during the live auction to emulate real-world scouting tension.
          </div>
        </div>

        {/* Section 3: Live Bidding Console & Controls */}
        <div className="glass-card auction-card-pad">
          <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--accent-purple)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            ⏱️ 3. Bidding Console, Timers & Controls
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• 15-Second Dynamic Countdown:</strong> Each player is put on the block for 15 seconds. Every valid bid resets the countdown clock back to 15 seconds to ensure fair competitive bidding.
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Quick-Bid Increments:</strong> Three direct bidding buttons allow teams to raise the stakes:
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap' }}>
                <span className="badge-role badge-batsman">+ ₹25 Lakhs</span>
                <span className="badge-role badge-allrounder">+ ₹50 Lakhs</span>
                <span className="badge-role badge-keeper">+ ₹1 Crore</span>
              </div>
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Host Pause / Resume:</strong> The host can pause the auction anytime using the ⏸️ Pause button. While paused, countdown halts and bidding is locked until the host clicks ▶️ Resume.
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Consensus Skip:</strong> If every franchise in the room votes to skip a player, the auction instantly transitions to the next player (adding unsold players to Round 2+ if no bids were placed).
            </div>
          </div>
        </div>

        {/* Section 4: Squad Limits & Multi-Round Rules */}
        <div className="glass-card auction-card-pad">
          <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--accent-green)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            📋 4. Squad Composition & Multi-Round Continuation
          </h2>
          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', marginBottom: '16px' }}>
            <table style={{ width: '100%', minWidth: '500px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--accent-gold)' }}>
                  <th style={{ padding: '10px' }}>Rule</th>
                  <th style={{ padding: '10px' }}>Requirement</th>
                  <th style={{ padding: '10px' }}>Enforcement Mechanism</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <td style={{ padding: '10px', fontWeight: '700' }}>Squad Size</td>
                  <td style={{ padding: '10px' }}>Min 11, Max 15 Players</td>
                  <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>Bidding blocked once 15 players are bought; rounds continue until all reach 11.</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <td style={{ padding: '10px', fontWeight: '700' }}>Overseas Players</td>
                  <td style={{ padding: '10px' }}>Max 5 Foreign Players</td>
                  <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>Bids on overseas players blocked if team already has 5.</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <td style={{ padding: '10px', fontWeight: '700' }}>Budget Limit</td>
                  <td style={{ padding: '10px' }}>₹120 Crore Ceiling</td>
                  <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>Cannot bid beyond purse; reserves ₹30L per remaining mandatory slot.</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                  <td style={{ padding: '10px', fontWeight: '700' }}>Role Limits</td>
                  <td style={{ padding: '10px' }}>Max 7 Bat, 7 Bowl, 5 AR, 3 WK</td>
                  <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>Preserves balanced Playing XI (Min 4 Bat, 4 Bowl, 2 AR, 1 WK).</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <strong style={{ color: 'var(--accent-cyan)', display: 'block', marginBottom: '6px' }}>Multi-Round Auto-Progression</strong>
            <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              If a round concludes and any team has fewer than the mandatory <strong>11 players</strong>, the auction will NOT end — it automatically launches <strong>Round 2 (and subsequent rounds)</strong> with the unsold players, strictly preserving the sequence: Batsmen → Wicketkeepers → Bowlers → All-rounders. The Host can also stop the auction at any time.
            </span>
          </div>
        </div>

        {/* Section 5: Featherless AI Analytics */}
        <div className="glass-card auction-card-pad">
          <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--accent-cyan)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            🤖 5. Featherless AI Squad Analytics & Awards
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '16px', fontSize: '0.95rem' }}>
            Upon auction conclusion, the backend invokes <strong>Featherless AI</strong> (`Qwen/Qwen2.5-7B-Instruct`) acting as an elite cricket head scout and auction analyst.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '12px' }}>
            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🏏</div>
              <strong style={{ color: 'var(--text-primary)', display: 'block' }}>Best Playing XI</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AI drafts the optimal 11 players per franchise obeying role distribution.</span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>★</div>
              <strong style={{ color: 'var(--accent-gold)', display: 'block' }}>Team Rating (1-10)</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Calculated from player skills, depth, balance, and purse efficiency.</span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🏅</div>
              <strong style={{ color: 'var(--accent-purple)', display: 'block' }}>Special Awards</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Awards Best Squad, Costliest Player, Most Balanced Team & Steal of Auction.</span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🏆</div>
              <strong style={{ color: 'var(--accent-green)', display: 'block' }}>Auction Winner</strong>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Final highlight and podium presentation for the top franchise.</span>
            </div>
          </div>
        </div>

        {/* Section 6: Tech Stack */}
        <div className="glass-card auction-card-pad">
          <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--accent-gold)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            🛠️ 6. Full-Stack Technical Stack
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '12px' }}>
            <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: '10px' }}>
              <strong style={{ color: 'var(--accent-cyan)' }}>Frontend:</strong>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>React 19, Vite 8, Socket.io-client, React Router 7</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: '10px' }}>
              <strong style={{ color: 'var(--accent-gold)' }}>Backend:</strong>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Node.js, Express 5, Socket.io Server, Dotenv</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: '10px' }}>
              <strong style={{ color: 'var(--accent-purple)' }}>Database:</strong>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Supabase PostgreSQL (166 Players, Auctions, Teams)</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: '10px' }}>
              <strong style={{ color: 'var(--accent-green)' }}>AI Engine:</strong>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Featherless AI (Qwen/Qwen2.5-7B-Instruct)</div>
            </div>
          </div>
        </div>

        {/* Bottom Action */}
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <button onClick={() => navigate('/')} className="btn-gold" style={{ padding: '16px 36px', fontSize: '1.1rem' }}>
            🚀 Enter AuctionArena Lobby
          </button>
        </div>

      </div>
    </div>
  );
};

export default About;
