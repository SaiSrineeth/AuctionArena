import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { socket } from '../socket';

const BACKEND_URL = 'http://localhost:3000';

const AuctionRoom = () => {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [team, setTeam] = useState(() => {
    return location.state?.team || JSON.parse(localStorage.getItem('ipl_team')) || null;
  });

  const [roomState, setRoomState] = useState(null);
  const [localTimer, setLocalTimer] = useState(15);
  const [activeSquadTab, setActiveSquadTab] = useState('All');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [hasSkipped, setHasSkipped] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    socket.emit('join_room', {
      room_code: roomCode,
      team_id: team?.id
    });

    const handleRoomState = (state) => {
      setRoomState(state);
      if (state.timer !== undefined) {
        setLocalTimer(state.timer);
      }
      if (state.status === 'ended') {
        navigate('/results', { state: { roomCode } });
      }
    };

    const handleTimerTick = ({ timer }) => {
      setLocalTimer(timer);
    };

    const handleBidUpdated = () => {
      setHasSkipped(false);
    };

    const handleAuctionEnded = () => {
      navigate('/results', { state: { roomCode } });
    };

    const handleErrorMsg = (msg) => {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 4000);
    };

    socket.on('room_state', handleRoomState);
    socket.on('timer_tick', handleTimerTick);
    socket.on('bid_updated', handleBidUpdated);
    socket.on('auction_ended', handleAuctionEnded);
    socket.on('error_msg', handleErrorMsg);

    return () => {
      socket.off('room_state', handleRoomState);
      socket.off('timer_tick', handleTimerTick);
      socket.off('bid_updated', handleBidUpdated);
      socket.off('auction_ended', handleAuctionEnded);
      socket.off('error_msg', handleErrorMsg);
    };
  }, [roomCode, team, navigate]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  if (!roomState) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)' }}>
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '16px' }} className="timer-ring">⚡</div>
          <h2 style={{ color: 'var(--accent-gold)' }}>Connecting to Live Auction Room...</h2>
        </div>
      </div>
    );
  }

  const { current_player, highest_bid, leading_team, round, teams, purchases, bid_history, skips_count, finalized_teams } = roomState;

  const myTeamState = teams?.find((t) => t.id === team?.id) || team;
  const myPurchases = purchases?.filter((p) => p.team_id === team?.id) || [];
  const isMySquadFinal = finalized_teams?.includes(team?.id);

  const formatMoney = (amount) => {
    if (!amount) return '₹0';
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(amount / 100000).toFixed(0)} Lakhs`;
  };

  const handlePlaceBid = (increment) => {
    if (!team || !roomCode) return;
    socket.emit('place_bid', {
      room_code: roomCode,
      team_id: team.id,
      increment: increment
    });
  };

  const handleToggleSkip = () => {
    if (!team || !roomCode) return;
    setHasSkipped(!hasSkipped);
    socket.emit('vote_skip', {
      room_code: roomCode,
      team_id: team.id
    });
  };

  const handleToggleSquadFinal = () => {
    if (!team || !roomCode) return;
    socket.emit('mark_squad_final', {
      room_code: roomCode,
      team_id: team.id
    });
  };

  const handleEndAuction = () => {
    if (!team || !roomCode) return;
    socket.emit('end_auction', {
      room_code: roomCode,
      team_id: team.id
    });
  };

  const copyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredSquad = myPurchases.filter((p) => {
    if (activeSquadTab === 'All') return true;
    return (p.player?.category || p.player?.role) === activeSquadTab;
  });

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto', width: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: '20px', background: 'var(--bg-main)' }}>
      
      {/* Top Header */}
      <header className="glass-card" style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '800', margin: 0 }}>
            Auction<span className="gradient-text-gold">Arena</span>
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-input)', padding: '6px 12px', borderRadius: '8px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-gold)' }}>{roomCode}</span>
            <button onClick={copyCode} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.8rem' }}>
              {copied ? '✓' : '📋'}
            </button>
          </div>
          <span style={{ background: 'rgba(124, 58, 237, 0.15)', border: '1px solid var(--accent-purple)', color: 'var(--accent-purple)', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: '700' }}>
            Round {round}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button onClick={toggleTheme} className="theme-toggle-btn">
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          <div style={{ background: 'rgba(2, 132, 199, 0.1)', border: '1px solid var(--accent-cyan)', padding: '6px 14px', borderRadius: '12px', fontSize: '0.85rem' }}>
            Playing as: <strong style={{ color: 'var(--accent-cyan)' }}>{myTeamState?.name}</strong>
          </div>

          {/* Mark Squad Complete Button (Available when squad size >= 11) */}
          {myPurchases.length >= 11 && (
            <button
              onClick={handleToggleSquadFinal}
              style={{
                background: isMySquadFinal ? 'var(--accent-green)' : 'rgba(16, 185, 129, 0.15)',
                border: '1px solid var(--accent-green)',
                color: isMySquadFinal ? '#fff' : 'var(--accent-green)',
                padding: '8px 14px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '0.85rem'
              }}
            >
              {isMySquadFinal ? '✓ Squad Finalized' : 'Mark Squad Complete ✓'}
            </button>
          )}

          {/* Host Finish Auction Button */}
          {myTeamState?.is_host && (
            <button onClick={handleEndAuction} style={{ background: 'rgba(239, 44, 44, 0.15)', border: '1px solid var(--accent-red)', color: 'var(--accent-red)', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem' }}>
              ⏹️ Complete & Analyze Auction
            </button>
          )}
        </div>
      </header>

      {errorMsg && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--accent-red)', color: 'var(--accent-red)', padding: '12px 20px', borderRadius: '12px', textAlign: 'center', fontWeight: '700' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Main Auction Stage Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        
        {/* Left Spotlight Player Card */}
        <div className="glass-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {current_player ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span className={`badge-role badge-${current_player.role?.toLowerCase()}`}>
                  {current_player.category} • {current_player.role}
                </span>
                <span className={current_player.is_overseas ? 'badge-role badge-overseas' : 'badge-role badge-batsman'}>
                  {current_player.is_overseas ? '✈️ Overseas' : '🇮🇳 National'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '24px', alignItems: 'center', marginBottom: '24px' }}>
                <img
                  src={current_player.image}
                  alt={current_player.name}
                  style={{ width: '140px', height: '140px', borderRadius: '18px', objectFit: 'cover', border: '1px solid var(--border-glass)' }}
                />
                <div>
                  <h2 style={{ fontSize: '2.2rem', fontWeight: '900', color: 'var(--text-primary)', marginBottom: '6px' }}>
                    {current_player.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Base Price:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.25rem', fontWeight: '700', color: 'var(--accent-gold)' }}>
                      {formatMoney(current_player.base_price)}
                    </span>
                  </div>
                  <div style={{ background: 'var(--bg-input)', padding: '8px 12px', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    📊 {current_player.stats}
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Player Base Rating:</span>
                <span style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--accent-green)' }}>
                  ★ {current_player.rating || 9.0} / 10
                </span>
              </div>
            </>
          ) : (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--accent-gold)' }}>Auction Round Complete</h3>
            </div>
          )}
        </div>

        {/* Right Bidding Console & Live Timer */}
        <div className="glass-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '20px' }}>
          
          {/* Live Timer & Highest Bid Banner */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-input)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
            
            {/* Countdown Ring */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="timer-container">
                <div className="timer-ring"></div>
                <div className={`timer-number ${localTimer <= 5 ? 'timer-urgent' : ''}`}>
                  {localTimer}s
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Live Countdown</div>
                <div style={{ fontSize: '0.9rem', fontWeight: '700', color: localTimer <= 5 ? 'var(--accent-red)' : 'var(--accent-cyan)' }}>
                  {localTimer <= 5 ? '⚡ FINAL SECONDS' : 'Bidding Open'}
                </div>
              </div>
            </div>

            {/* Highest Bid */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Highest Bid</div>
              <div style={{ fontSize: '2rem', fontWeight: '900', fontFamily: 'var(--font-mono)', color: leading_team ? 'var(--accent-gold)' : 'var(--text-secondary)' }}>
                {highest_bid > 0 ? formatMoney(highest_bid) : 'NO BIDS'}
              </div>
              {leading_team && (
                <div style={{ fontSize: '0.85rem', color: 'var(--accent-green)', fontWeight: '700' }}>
                  👑 {leading_team.name}
                </div>
              )}
            </div>

          </div>

          {/* Bid Increments */}
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Place Bid Increments</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <button onClick={() => handlePlaceBid(2500000)} className="btn-bid">
                + ₹25 L
              </button>
              <button onClick={() => handlePlaceBid(5000000)} className="btn-bid">
                + ₹50 L
              </button>
              <button onClick={() => handlePlaceBid(10000000)} className="btn-bid">
                + ₹1 Cr
              </button>
            </div>
          </div>

          {/* Skip Button */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              onClick={handleToggleSkip}
              className={`btn-skip ${hasSkipped ? 'active' : ''}`}
              style={{ flex: 1 }}
            >
              {hasSkipped ? '✓ SKIPPED' : '⏩ SKIP PLAYER'}
            </button>
            <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
              Skips: <strong style={{ color: 'var(--text-primary)' }}>{skips_count}/{teams?.length || 0} Teams</strong>
            </div>
          </div>

        </div>

      </div>

      {/* Bottom Panel: Team Purse & Squad Drawer */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
        
        {/* Left: Purse Dashboard */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--accent-gold)', marginBottom: '16px' }}>
            💼 {myTeamState?.name} Purse Ticker
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Remaining Purse:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-green)' }}>
                {formatMoney(myTeamState?.remaining_budget)}
              </span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Squad Size:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                {myPurchases.length} / 15 Players (Min 11)
              </span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Overseas:</span>
              <span style={{ fontWeight: '700', color: 'var(--accent-cyan)' }}>
                {myPurchases.filter((p) => p.player?.is_overseas).length} / 5 Foreign
              </span>
            </div>
          </div>

          {/* Activity Stream */}
          <div style={{ marginTop: '20px' }}>
            <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: '700' }}>
              ⚡ Live Bid Activity Stream
            </h4>
            <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {bid_history && bid_history.length > 0 ? (
                bid_history.slice().reverse().map((b, idx) => (
                  <div key={idx} style={{ padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-input)', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>{b.team_name}</strong> bid {formatMoney(b.amount)}</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{b.timestamp}</span>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '8px' }}>No bids placed for this player yet.</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Bought Squad Viewer */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>
              🏏 Acquired Squad ({myPurchases.length})
            </h3>

            <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-input)', padding: '4px', borderRadius: '10px' }}>
              {['All', 'Batsmen', 'Bowlers', 'Wicketkeepers', 'All-rounders', 'Uncapped'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveSquadTab(tab)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: activeSquadTab === tab ? 'var(--accent-cyan)' : 'transparent',
                    color: activeSquadTab === tab ? '#fff' : 'var(--text-secondary)',
                    fontWeight: '700',
                    fontSize: '0.75rem',
                    cursor: 'pointer'
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px', maxHeight: '280px', overflowY: 'auto' }}>
            {filteredSquad.length > 0 ? (
              filteredSquad.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-glass)',
                    padding: '10px',
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    justify: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.9rem' }}>{p.player?.name}</div>
                    {p.player?.is_overseas && <span style={{ fontSize: '0.75rem' }}>✈️</span>}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '2px 0' }}>
                    {p.player?.role}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-gold)', fontWeight: '700', fontSize: '0.85rem' }}>
                    {formatMoney(p.price)}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ gridColumn: '1 / -1', padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No players bought in this category yet.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default AuctionRoom;
