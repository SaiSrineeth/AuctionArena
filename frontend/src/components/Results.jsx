import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';

const BACKEND_URL = 'http://localhost:3000';

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const roomCode = location.state?.roomCode;

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      const url = roomCode ? `${BACKEND_URL}/auction-result/${roomCode}` : `${BACKEND_URL}/auction-result`;
      const res = await fetch(url);
      const data = await res.json();
      setResults(data);
      setLoading(false);

      // Trigger confetti victory fireworks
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
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="glass-card" style={{ padding: '40px 60px', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }} className="timer-ring">⚡</div>
          <h2 className="gradient-text-gold" style={{ fontSize: '1.8rem', marginBottom: '8px' }}>
            AI Engine Analyzing Squads...
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Featherless AI is picking Best 11s, evaluating ratings & generating awards...
          </p>
        </div>
      </div>
    );
  }

  const { top_3, all_teams, winner, awards, winner_summary } = results;

  return (
    <div style={{ padding: '30px 20px', maxWidth: '1300px', margin: '0 auto', width: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Champion Banner */}
      <div className="glass-card-gold" style={{ padding: '40px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <span style={{ fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--ipl-gold)', fontWeight: '800' }}>
          🏆 OFFICIAL IPL AUCTION WINNER 🏆
        </span>
        <h1 className="gradient-text-gold" style={{ fontSize: '3.8rem', fontWeight: '900', margin: '10px 0' }}>
          {winner?.name || 'CHAMPIONS'}
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#fff', maxWidth: '700px', margin: '0 auto', fontStyle: 'italic' }}>
          "{winner_summary || winner?.commentary || 'Triumph achieved through supreme squad balance, star power, and budget efficiency!'}"
        </p>
      </div>

      {/* Top 3 Podium */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ textAlign: 'center', fontSize: '1.8rem', marginBottom: '30px', color: '#fff' }}>
          🥇 TOP 3 FRANCHISE PODIUM 🥇
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', alignItems: 'end' }}>
          {top_3?.map((t, idx) => (
            <div
              key={t.team_id}
              style={{
                background: idx === 0 ? 'linear-gradient(135deg, rgba(234, 160, 35, 0.2), rgba(0,0,0,0.5))' : 'rgba(0,0,0,0.3)',
                border: idx === 0 ? '2px solid var(--ipl-gold)' : '1px solid var(--border-glass)',
                borderRadius: '16px',
                padding: '24px',
                textAlign: 'center',
                transform: idx === 0 ? 'translateY(-10px)' : 'none'
              }}
            >
              <div style={{ fontSize: '3rem', marginBottom: '10px' }}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
              </div>
              <h3 style={{ fontSize: '1.5rem', color: '#fff', marginBottom: '6px' }}>{t.name}</h3>
              <div style={{ fontSize: '1.6rem', fontWeight: '900', color: 'var(--ipl-gold)', marginBottom: '12px' }}>
                Rating: {t.rating} / 10
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span>Spent: <strong style={{ color: '#fff' }}>{formatMoney(t.spent)}</strong></span>
                <span>Purse Left: <strong style={{ color: 'var(--ipl-green)' }}>{formatMoney(t.remaining)}</strong></span>
                <span>Squad: <strong style={{ color: 'var(--ipl-blue)' }}>{t.players_count} Players</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Special Awards Grid */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ textAlign: 'center', fontSize: '1.8rem', marginBottom: '24px', color: '#fff' }}>
          🏅 AUCTION AWARDS & HIGHLIGHTS 🏅
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          
          <div style={{ background: 'rgba(234, 160, 35, 0.1)', border: '1px solid var(--ipl-gold)', padding: '20px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>🏆</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Best Squad</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--ipl-gold)', marginTop: '4px' }}>
              {awards?.best_squad}
            </div>
          </div>

          <div style={{ background: 'rgba(0, 240, 255, 0.1)', border: '1px solid var(--ipl-blue)', padding: '20px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>💰</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Costliest Player</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#fff', marginTop: '4px' }}>
              {awards?.costliest_player?.name || 'N/A'}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--ipl-blue)', fontWeight: '700' }}>
              {formatMoney(awards?.costliest_player?.price)} ({awards?.costliest_player?.team_name})
            </div>
          </div>

          <div style={{ background: 'rgba(138, 43, 226, 0.1)', border: '1px solid var(--ipl-purple)', padding: '20px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>⚖️</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Most Balanced Team</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '800', color: '#C084FC', marginTop: '4px' }}>
              {awards?.most_balanced}
            </div>
          </div>

          <div style={{ background: 'rgba(0, 255, 136, 0.1)', border: '1px solid var(--ipl-green)', padding: '20px', borderRadius: '14px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '6px' }}>💎</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Steal of the Auction</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#fff', marginTop: '4px' }}>
              {awards?.steal_of_auction?.name || 'N/A'}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--ipl-green)', fontWeight: '700' }}>
              {formatMoney(awards?.steal_of_auction?.price)} ({awards?.steal_of_auction?.team_name})
            </div>
          </div>

        </div>
      </div>

      {/* Team Comparison Matrix */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ fontSize: '1.6rem', color: '#fff', marginBottom: '20px' }}>
          📊 TEAM COMPARISON & AI BEST 11 ANALYSIS
        </h2>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--ipl-gold)' }}>
                <th style={{ padding: '14px' }}>Rank</th>
                <th style={{ padding: '14px' }}>Franchise Team</th>
                <th style={{ padding: '14px' }}>Bought Players</th>
                <th style={{ padding: '14px' }}>Spent</th>
                <th style={{ padding: '14px' }}>Remaining Purse</th>
                <th style={{ padding: '14px' }}>AI Rating</th>
                <th style={{ padding: '14px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {all_teams?.map((t, idx) => (
                <tr key={t.team_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '14px', fontWeight: '800', color: idx === 0 ? 'var(--ipl-gold)' : '#fff' }}>
                    #{idx + 1}
                  </td>
                  <td style={{ padding: '14px', fontWeight: '700', color: '#fff' }}>
                    {t.name}
                  </td>
                  <td style={{ padding: '14px', color: 'var(--ipl-blue)' }}>
                    {t.players_count}
                  </td>
                  <td style={{ padding: '14px', fontFamily: 'var(--font-mono)' }}>
                    {formatMoney(t.spent)}
                  </td>
                  <td style={{ padding: '14px', fontFamily: 'var(--font-mono)', color: 'var(--ipl-green)' }}>
                    {formatMoney(t.remaining)}
                  </td>
                  <td style={{ padding: '14px', fontWeight: '800', color: 'var(--ipl-gold)' }}>
                    ★ {t.rating}
                  </td>
                  <td style={{ padding: '14px' }}>
                    <button
                      onClick={() => setSelectedTeam(selectedTeam?.team_id === t.team_id ? null : t)}
                      style={{
                        background: 'rgba(0, 240, 255, 0.1)',
                        border: '1px solid var(--ipl-blue)',
                        color: 'var(--ipl-blue)',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '0.8rem'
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

        {/* Selected Team Best Playing XI Modal / Card */}
        {selectedTeam && (
          <div style={{ marginTop: '24px', background: 'rgba(0,0,0,0.4)', border: '1px solid var(--ipl-blue)', padding: '24px', borderRadius: '16px' }}>
            <h3 style={{ color: 'var(--ipl-blue)', marginBottom: '8px' }}>
              🏏 Best Playing XI for {selectedTeam.name}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '16px' }}>
              AI Verdict: {selectedTeam.commentary}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
              {selectedTeam.best_11?.map((p, pIdx) => (
                <div key={pIdx} style={{ background: 'rgba(255,255,255,0.05)', padding: '10px 14px', borderRadius: '10px' }}>
                  <div style={{ fontWeight: '700', color: '#fff' }}>{p.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ipl-gold)' }}>{p.role} • Rating: {p.rating}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', marginTop: '10px' }}>
        <button onClick={() => navigate('/')} className="btn-gold">
          🏠 Return to Main Lobby
        </button>
      </div>

    </div>
  );
};

export default Results;