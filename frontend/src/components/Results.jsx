import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || `http://${window.location.hostname}:3000`;

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const roomCode = location.state?.roomCode;

  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [squadRevealTeamId, setSquadRevealTeamId] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    fetchResults();
  }, []);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const fetchResults = async () => {
    try {
      const url = roomCode ? `${BACKEND_URL}/auction-result/${roomCode}` : `${BACKEND_URL}/auction-result`;
      const res = await fetch(url);
      const data = await res.json();
      setResults(data);
      if (data?.all_teams?.length > 0) {
        setSquadRevealTeamId(data.all_teams[0].team_id);
      }
      setLoading(false);

      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
    } catch (err) {
      console.error('Error fetching auction results:', err);
      setLoading(false);
    }
  };

  const formatMoney = (amount) => {
    if (!amount) return '₹0 Cr';
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  };

  if (loading || !results) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', padding: '20px' }}>
        <div className="glass-card auction-card-pad" style={{ textAlign: 'center', maxWidth: '460px', width: '100%' }}>
          <div style={{ fontSize: '3rem', margin: '0 auto 16px auto' }} className="timer-ring">⚡</div>
          <h2 className="gradient-text-gold" style={{ fontSize: 'clamp(1.3rem, 4vw, 1.8rem)', marginBottom: '8px' }}>
            Featherless AI Analyzing Squads...
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Evaluating ratings, playing XIs & generating awards...
          </p>
        </div>
      </div>
    );
  }

  const { top_3, all_teams, winner, awards, winner_summary } = results;
  const activeSquadTeam = all_teams?.find((t) => t.team_id === squadRevealTeamId) || all_teams?.[0];

  return (
    <div className="results-page-wrapper">
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.5rem)', fontWeight: '800', margin: 0 }}>
          Auction<span className="gradient-text-gold">Arena</span> Analytics
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate('/about')}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-glass)',
              color: 'var(--accent-cyan)',
              padding: '8px 14px',
              borderRadius: '20px',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '0.84rem'
            }}
          >
            📖 System Guide
          </button>
          <button onClick={toggleTheme} className="theme-toggle-btn">
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>
        </div>
      </div>

      {/* Champion Banner */}
      <div className="glass-card-gold auction-card-pad" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <span style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-gold)', fontWeight: '800' }}>
          🏆 OFFICIAL AUCTIONARENA WINNER 🏆
        </span>
        <h1 className="gradient-text-gold" style={{ fontSize: 'clamp(2rem, 6vw, 3.6rem)', fontWeight: '900', margin: '10px 0', lineHeight: 1.15 }}>
          {winner?.name || 'CHAMPIONS'}
        </h1>
        <p style={{ fontSize: 'clamp(0.95rem, 2.2vw, 1.15rem)', color: 'var(--text-primary)', maxWidth: '700px', margin: '0 auto', fontStyle: 'italic', lineHeight: 1.5 }}>
          "{winner_summary || winner?.commentary || 'Triumph achieved through supreme squad balance, star power, and budget efficiency!'}"
        </p>
      </div>

      {/* Top 3 Podium */}
      <div className="glass-card auction-card-pad">
        <h2 style={{ textAlign: 'center', fontSize: 'clamp(1.3rem, 3vw, 1.8rem)', marginBottom: '24px', color: 'var(--text-primary)' }}>
          🥇 TOP 3 FRANCHISE PODIUM 🥇
        </h2>
        <div className="podium-grid">
          {top_3?.map((t, idx) => (
            <div
              key={t.team_id}
              className={idx === 0 ? 'podium-first-card' : ''}
              style={{
                background: idx === 0 ? 'linear-gradient(135deg, rgba(234, 160, 35, 0.15), var(--bg-card))' : 'var(--bg-input)',
                border: idx === 0 ? '2px solid var(--accent-gold)' : '1px solid var(--border-glass)',
                borderRadius: '16px',
                padding: '22px',
                textAlign: 'center',
                transform: idx === 0 ? 'translateY(-10px)' : 'none'
              }}
            >
              <div style={{ fontSize: '2.6rem', marginBottom: '8px' }}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
              </div>
              <h3 style={{ fontSize: '1.3rem', color: 'var(--text-primary)', marginBottom: '6px' }}>{t.name}</h3>
              <div style={{ fontSize: '1.35rem', fontWeight: '900', color: 'var(--accent-gold)', marginBottom: '12px' }}>
                Rating: {t.rating} / 10
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span>Spent: <strong style={{ color: 'var(--text-primary)' }}>{formatMoney(t.spent)}</strong></span>
                <span>Purse Left: <strong style={{ color: 'var(--accent-green)' }}>{formatMoney(t.remaining)}</strong></span>
                <span>Squad: <strong style={{ color: 'var(--accent-cyan)' }}>{t.players_count} Players</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Special Awards Grid */}
      <div className="glass-card auction-card-pad">
        <h2 style={{ textAlign: 'center', fontSize: 'clamp(1.3rem, 3vw, 1.8rem)', marginBottom: '20px', color: 'var(--text-primary)' }}>
          🏅 AUCTION AWARDS & HIGHLIGHTS 🏅
        </h2>
        <div className="awards-grid">
          <div style={{ background: 'rgba(234, 160, 35, 0.1)', border: '1px solid var(--accent-gold)', padding: '18px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>🏆</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Best Squad</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--accent-gold)', marginTop: '4px' }}>
              {awards?.best_squad}
            </div>
          </div>

          <div style={{ background: 'rgba(2, 132, 199, 0.1)', border: '1px solid var(--accent-cyan)', padding: '18px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>💰</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Costliest Player</div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>
              {awards?.costliest_player?.name || 'N/A'}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--accent-cyan)', fontWeight: '700' }}>
              {formatMoney(awards?.costliest_player?.price)} ({awards?.costliest_player?.team_name})
            </div>
          </div>

          <div style={{ background: 'rgba(124, 58, 237, 0.1)', border: '1px solid var(--accent-purple)', padding: '18px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>⚖️</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Most Balanced Team</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--accent-purple)', marginTop: '4px' }}>
              {awards?.most_balanced}
            </div>
          </div>

          <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--accent-green)', padding: '18px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>💎</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Steal of the Auction</div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>
              {awards?.steal_of_auction?.name || 'N/A'}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--accent-green)', fontWeight: '700' }}>
              {formatMoney(awards?.steal_of_auction?.price)} ({awards?.steal_of_auction?.team_name})
            </div>
          </div>
        </div>
      </div>

      {/* Team Comparison Matrix */}
      <div className="glass-card auction-card-pad">
        <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.6rem)', color: 'var(--text-primary)', marginBottom: '16px' }}>
          📊 TEAM COMPARISON & AI BEST 11 ANALYSIS
        </h2>

        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', minWidth: '620px', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--accent-gold)', fontSize: '0.9rem' }}>
                <th style={{ padding: '12px' }}>Rank</th>
                <th style={{ padding: '12px' }}>Franchise Team</th>
                <th style={{ padding: '12px' }}>Players</th>
                <th style={{ padding: '12px' }}>Spent</th>
                <th style={{ padding: '12px' }}>Remaining</th>
                <th style={{ padding: '12px' }}>AI Rating</th>
                <th style={{ padding: '12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {all_teams?.map((t, idx) => (
                <tr key={t.team_id} style={{ borderBottom: '1px solid var(--border-glass)', fontSize: '0.92rem' }}>
                  <td style={{ padding: '12px', fontWeight: '800', color: idx === 0 ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                    #{idx + 1}
                  </td>
                  <td style={{ padding: '12px', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {t.name}
                  </td>
                  <td style={{ padding: '12px', color: 'var(--accent-cyan)' }}>
                    {t.players_count}
                  </td>
                  <td style={{ padding: '12px', fontFamily: 'var(--font-mono)' }}>
                    {formatMoney(t.spent)}
                  </td>
                  <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', color: 'var(--accent-green)' }}>
                    {formatMoney(t.remaining)}
                  </td>
                  <td style={{ padding: '12px', fontWeight: '800', color: 'var(--accent-gold)' }}>
                    ★ {t.rating}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <button
                      onClick={() => setSelectedTeam(selectedTeam?.team_id === t.team_id ? null : t)}
                      style={{
                        background: 'rgba(2, 132, 199, 0.1)',
                        border: '1px solid var(--accent-cyan)',
                        color: 'var(--accent-cyan)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {selectedTeam?.team_id === t.team_id ? 'Hide XI' : 'View Best XI 🏏'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedTeam && (
          <div style={{ marginTop: '20px', background: 'var(--bg-input)', border: '1px solid var(--accent-cyan)', padding: '20px', borderRadius: '16px' }}>
            <h3 style={{ color: 'var(--accent-cyan)', marginBottom: '8px', fontSize: '1.1rem' }}>
              🏏 Best Playing XI for {selectedTeam.name}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '14px', lineHeight: 1.5 }}>
              AI Verdict: {selectedTeam.commentary}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(170px, 100%), 1fr))', gap: '10px' }}>
              {selectedTeam.best_11?.map((p, pIdx) => (
                <div key={pIdx} style={{ background: 'var(--bg-card)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                  <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.9rem' }}>{p.name}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--accent-gold)' }}>{p.role} • Rating: {p.rating}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Final Squads Reveal Section */}
      {activeSquadTeam && (
        <div className="glass-card auction-card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.5rem)', color: 'var(--text-primary)' }}>
              🏏 Final Squads Reveal
            </h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {all_teams?.map((t) => (
                <button
                  key={t.team_id}
                  onClick={() => setSquadRevealTeamId(t.team_id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-glass)',
                    background: activeSquadTeam.team_id === t.team_id ? 'var(--accent-gold)' : 'var(--bg-input)',
                    color: activeSquadTeam.team_id === t.team_id ? '#000' : 'var(--text-primary)',
                    fontWeight: '700',
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="squad-composition-grid">
            <div style={{ background: 'var(--bg-input)', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Batsmen</div>
              <div style={{ fontWeight: '800', color: 'var(--accent-cyan)' }}>{activeSquadTeam.batsmen_count}</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Keepers</div>
              <div style={{ fontWeight: '800', color: 'var(--accent-gold)' }}>{activeSquadTeam.keepers_count}</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Bowlers</div>
              <div style={{ fontWeight: '800', color: 'var(--accent-pink)' }}>{activeSquadTeam.bowlers_count}</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>All-rounders</div>
              <div style={{ fontWeight: '800', color: 'var(--accent-purple)' }}>{activeSquadTeam.allrounders_count}</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '10px', borderRadius: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Overseas</div>
              <div style={{ fontWeight: '800', color: 'var(--accent-green)' }}>{activeSquadTeam.overseas_count}/5</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(170px, 100%), 1fr))', gap: '10px' }}>
            {activeSquadTeam.all_bought?.length > 0 ? (
              activeSquadTeam.all_bought.map((p, idx) => (
                <div key={idx} style={{ background: 'var(--bg-input)', border: '1px solid var(--border-glass)', padding: '10px 12px', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.88rem' }}>{p.name}</span>
                    {p.is_overseas && <span style={{ fontSize: '0.75rem' }}>✈️</span>}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {p.role} {p.is_uncapped ? '(Uncapped)' : ''}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                No players bought by this franchise.
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: '8px', marginBottom: '12px' }}>
        <button onClick={() => navigate('/')} className="btn-gold">
          🏠 Return to Main Lobby
        </button>
      </div>
    </div>
  );
};

export default Results;
