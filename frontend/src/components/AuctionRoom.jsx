import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { socket } from '../socket';

const BACKEND_URL = 'http://localhost:3000';

const AuctionRoom = () => {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [team, setTeam] = useState(() => {
    return location.state?.team || JSON.parse(localStorage.getItem('ipl_team')) || null;
  });

  const [roomState, setRoomState] = useState(null);
  const [activeSquadTab, setActiveSquadTab] = useState('All');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [hasSkipped, setHasSkipped] = useState(false);

  useEffect(() => {
    socket.emit('join_room', {
      room_code: roomCode,
      team_id: team?.id
    });

    const handleRoomState = (state) => {
      setRoomState(state);
      if (state.status === 'ended') {
        navigate('/results', { state: { roomCode } });
      }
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
    socket.on('bid_updated', handleBidUpdated);
    socket.on('auction_ended', handleAuctionEnded);
    socket.on('error_msg', handleErrorMsg);

    return () => {
      socket.off('room_state', handleRoomState);
      socket.off('bid_updated', handleBidUpdated);
      socket.off('auction_ended', handleAuctionEnded);
      socket.off('error_msg', handleErrorMsg);
    };
  }, [roomCode, team, navigate]);

  if (!roomState) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⚡</div>
          <h2 style={{ color: 'var(--ipl-gold)' }}>Connecting to Live Auction Room...</h2>
        </div>
      </div>
    );
  }

  const { current_player, highest_bid, leading_team, timer, round, teams, purchases, bid_history, skips_count } = roomState;

  // Find user's team details from roomState
  const myTeamState = teams?.find((t) => t.id === team?.id) || team;
  const myPurchases = purchases?.filter((p) => p.team_id === team?.id) || [];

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

  // Filtered bought squad
  const filteredSquad = myPurchases.filter((p) => {
    if (activeSquadTab === 'All') return true;
    return (p.player?.category || p.player?.role) === activeSquadTab;
  });

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto', width: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Top Bar */}
      <header className="glass-card" style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '800' }}>
            <span className="gradient-text-gold">IPL LIVE</span> AUCTION
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.3)', padding: '6px 12px', borderRadius: '8px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--ipl-gold)' }}>{roomCode}</span>
            <button onClick={copyCode} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.8rem' }}>
              {copied ? '✓' : '📋'}
            </button>
          </div>
          <span style={{ background: 'rgba(138, 43, 226, 0.2)', border: '1px solid var(--ipl-purple)', color: '#C084FC', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: '700' }}>
            Round {round}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Franchises: <strong style={{ color: '#fff' }}>{teams?.length || 0}</strong>
          </div>
          <div style={{ background: 'rgba(0, 240, 255, 0.1)', border: '1px solid var(--ipl-blue)', padding: '6px 14px', borderRadius: '12px', fontSize: '0.9rem' }}>
            Playing as: <strong style={{ color: 'var(--ipl-blue)' }}>{myTeamState?.name}</strong>
          </div>
          {myTeamState?.is_host && (
            <button onClick={handleEndAuction} style={{ background: 'rgba(255,51,102,0.2)', border: '1px solid var(--ipl-red)', color: 'var(--ipl-red)', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem' }}>
              ⏹️ End Auction
            </button>
          )}
        </div>
      </header>

      {errorMsg && (
        <div style={{ background: 'rgba(255, 51, 102, 0.2)', border: '1px solid var(--ipl-red)', color: '#fff', padding: '12px 20px', borderRadius: '12px', textAlign: 'center', fontWeight: '700' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Main Auction Stage Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'stretch' }}>
        
        {/* Left: Player Spotlight Card */}
        <div className="glass-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
          {current_player ? (
            <>
              {/* Card Header Tags */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span className={`badge-role badge-${current_player.role?.toLowerCase()}`}>
                  {current_player.category} • {current_player.role}
                </span>
                <span className={current_player.is_overseas ? 'badge-role badge-overseas' : 'badge-role badge-batsman'}>
                  {current_player.is_overseas ? '✈️ Overseas' : '🇮🇳 Indian'}
                </span>
              </div>

              {/* Player Media & Info */}
              <div style={{ display: 'flex', gap: '24px', alignItems: 'center', marginBottom: '24px' }}>
                <img
                  src={current_player.image}
                  alt={current_player.name}
                  style={{ width: '150px', height: '150px', borderRadius: '20px', objectFit: 'cover', border: '2px solid var(--border-glass)' }}
                />
                <div>
                  <h2 style={{ fontSize: '2.2rem', fontWeight: '900', color: '#fff', marginBottom: '8px' }}>
                    {current_player.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>Base Price:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.3rem', fontWeight: '700', color: 'var(--ipl-gold)' }}>
                      {formatMoney(current_player.base_price)}
                    </span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.05)', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    📊 {current_player.stats}
                  </div>
                </div>
              </div>

              {/* Player Rating Bar */}
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Player Base Rating:</span>
                <span style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--ipl-green)' }}>
                  ★ {current_player.rating || 9.0} / 10
                </span>
              </div>
            </>
          ) : (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--ipl-gold)' }}>Auction Concluded or Loading...</h3>
            </div>
          )}
        </div>

        {/* Right: Bidding Controls & Live Timer */}
        <div className="glass-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '20px' }}>
          
          {/* Timer & Current Bid Banner */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,0,0,0.4)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-glass)' }}>
            
            {/* Circular Timer */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="timer-container">
                <div className="timer-ring"></div>
                <div className={`timer-number ${timer <= 5 ? 'timer-urgent' : ''}`}>
                  {timer}s
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Countdown</div>
                <div style={{ fontSize: '0.95rem', fontWeight: '700', color: timer <= 5 ? 'var(--ipl-red)' : 'var(--ipl-blue)' }}>
                  {timer <= 5 ? '⚡ FINAL SECONDS' : 'Bidding Open'}
                </div>
              </div>
            </div>

            {/* Highest Bid Display */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Current Highest Bid</div>
              <div style={{ fontSize: '2.2rem', fontWeight: '900', fontFamily: 'var(--font-mono)', color: leading_team ? 'var(--ipl-gold)' : 'var(--text-muted)' }}>
                {highest_bid > 0 ? formatMoney(highest_bid) : 'NO BIDS'}
              </div>
              {leading_team && (
                <div style={{ fontSize: '0.9rem', color: 'var(--ipl-green)', fontWeight: '700' }}>
                  👑 {leading_team.name}
                </div>
              )}
            </div>

          </div>

          {/* Bid Increment Buttons */}
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '10px' }}>Place Bid Increments</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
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
            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '12px 18px', borderRadius: '12px', fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              Skips: <strong style={{ color: '#fff' }}>{skips_count}/{teams?.length || 0} Teams</strong>
            </div>
          </div>

        </div>

      </div>

      {/* Bottom Panel: Team Dashboard & Bought Squad Drawer */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
        
        {/* Left: My Team Purse & Stat Breakdown */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--ipl-gold)', marginBottom: '16px' }}>
            💼 {myTeamState?.name} Dashboard
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Remaining Purse:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--ipl-green)', fontSize: '1.1rem' }}>
                {formatMoney(myTeamState?.remaining_budget)}
              </span>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Squad Size:</span>
              <span style={{ fontWeight: '700', color: '#fff' }}>
                {myPurchases.length} / 15 Players (Min 11)
              </span>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Foreign Players:</span>
              <span style={{ fontWeight: '700', color: 'var(--ipl-blue)' }}>
                {myPurchases.filter((p) => p.player?.is_overseas).length} / 5 Overseas
              </span>
            </div>
          </div>

          {/* Recent Live Activity Stream */}
          <div style={{ marginTop: '20px' }}>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase' }}>
              ⚡ Live Bid Activity Stream
            </h4>
            <div className="ticker-log">
              {bid_history && bid_history.length > 0 ? (
                bid_history.slice().reverse().map((b, idx) => (
                  <div key={idx} className="ticker-item">
                    <span><strong>{b.team_name}</strong> bid {formatMoney(b.amount)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{b.timestamp}</span>
                  </div>
                ))
              ) : (
                <div style={{ padding: '12px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No bids placed for this player yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Categorized Squad Viewer */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ fontSize: '1.2rem', color: '#fff' }}>
              🏏 Acquired Squad ({myPurchases.length})
            </h3>

            {/* Category Filter Tabs */}
            <div style={{ display: 'flex', gap: '6px', background: 'rgba(0,0,0,0.3)', padding: '4px', borderRadius: '10px' }}>
              {['All', 'Batsmen', 'Bowlers', 'Wicketkeepers', 'All-rounders', 'Uncapped'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveSquadTab(tab)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: activeSquadTab === tab ? 'var(--ipl-blue)' : 'transparent',
                    color: activeSquadTab === tab ? '#000' : '#fff',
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

          {/* Squad Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
            {filteredSquad.length > 0 ? (
              filteredSquad.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid var(--border-glass)',
                    padding: '12px',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    justify: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: '700', color: '#fff', fontSize: '0.95rem' }}>{p.player?.name}</div>
                    {p.player?.is_overseas && <span style={{ fontSize: '0.8rem' }}>✈️</span>}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0' }}>
                    {p.player?.role}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--ipl-gold)', fontWeight: '700', fontSize: '0.85rem' }}>
                    {formatMoney(p.price)}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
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
