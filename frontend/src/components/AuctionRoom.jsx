import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { socket } from '../socket';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || `http://${window.location.hostname}:3000`;

const AuctionRoom = () => {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [team] = useState(() => {
    return location.state?.team || JSON.parse(localStorage.getItem('ipl_team')) || null;
  });

  const [roomState, setRoomState] = useState(null);
  const [localTimer, setLocalTimer] = useState(15);
  const [activeSquadTab, setActiveSquadTab] = useState('All');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusBanner, setStatusBanner] = useState(null);
  const [copied, setCopied] = useState(false);
  const [hasSkipped, setHasSkipped] = useState(false);
  const [imgError, setImgError] = useState(false);
  const lastPlayerKeyRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    socket.emit('join_room', {
      room_code: roomCode,
      team_id: team?.id
    });

    const showBanner = (text, type = 'info', duration = 3500) => {
      setStatusBanner({ text, type });
      setTimeout(() => {
        setStatusBanner((prev) => (prev?.text === text ? null : prev));
      }, duration);
    };

    const handleRoomState = (state) => {
      setRoomState(state);
      if (state.timer !== undefined) {
        setLocalTimer(state.timer);
      }
      const nextKey = `${state.round}-${state.current_player?.id || 'none'}`;
      if (lastPlayerKeyRef.current !== nextKey) {
        lastPlayerKeyRef.current = nextKey;
        setHasSkipped(false);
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

    const handlePlayerSold = ({ player, winning_team, price }) => {
      const amt = price >= 10000000 ? `₹${(price / 10000000).toFixed(2)} Cr` : `₹${(price / 100000).toFixed(0)} L`;
      showBanner(`🔨 SOLD! ${player?.name} joined ${winning_team} for ${amt}`, 'success', 3000);
    };

    const handlePlayerUnsold = ({ player }) => {
      showBanner(`⏭️ UNSOLD: ${player?.name} moved to unsold pool for the next round`, 'warning', 2500);
    };

    const handleRoundChanged = ({ round, total_players, teams_needing_players }) => {
      const teamsList = teams_needing_players?.length ? ` (${teams_needing_players.join(', ')} need min 11)` : '';
      showBanner(`🔄 ROUND ${round} STARTED with ${total_players} unsold players!${teamsList}`, 'round', 6000);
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
    socket.on('player_sold', handlePlayerSold);
    socket.on('player_unsold', handlePlayerUnsold);
    socket.on('round_changed', handleRoundChanged);
    socket.on('auction_ended', handleAuctionEnded);
    socket.on('error_msg', handleErrorMsg);

    return () => {
      socket.off('room_state', handleRoomState);
      socket.off('timer_tick', handleTimerTick);
      socket.off('bid_updated', handleBidUpdated);
      socket.off('player_sold', handlePlayerSold);
      socket.off('player_unsold', handlePlayerUnsold);
      socket.off('round_changed', handleRoundChanged);
      socket.off('auction_ended', handleAuctionEnded);
      socket.off('error_msg', handleErrorMsg);
    };
  }, [roomCode, team, navigate]);

  // Reset image error state whenever current player changes
  useEffect(() => {
    setImgError(false);
  }, [roomState?.current_player?.id]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  if (!roomState) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', padding: '20px' }}>
        <div className="glass-card" style={{ padding: '36px', textAlign: 'center', maxWidth: '420px', width: '100%' }}>
          <div style={{ fontSize: '2rem', marginBottom: '16px', margin: '0 auto 16px auto' }} className="timer-ring">⚡</div>
          <h2 style={{ color: 'var(--accent-gold)', fontSize: '1.3rem' }}>Connecting to Live Auction Room...</h2>
        </div>
      </div>
    );
  }

  const {
    current_player,
    current_player_index,
    total_players,
    unsold_count,
    highest_bid,
    leading_team,
    round,
    teams,
    purchases,
    bid_history,
    skips_count,
    finalized_teams,
    status
  } = roomState;

  const myTeamState = teams?.find((t) => t.id === team?.id) || team;
  const myPurchases = purchases?.filter((p) => p.team_id === team?.id) || [];
  const isMySquadFinal = finalized_teams?.includes(team?.id);
  const isPaused = status === 'paused';

  const batsmenCount = myPurchases.filter((p) => p.player?.role === 'Batsman').length;
  const wkCount = myPurchases.filter((p) => p.player?.role === 'Wicketkeeper').length;
  const bowlerCount = myPurchases.filter((p) => p.player?.role === 'Bowler').length;
  const arCount = myPurchases.filter((p) => p.player?.role === 'All-rounder').length;
  const overseasCount = myPurchases.filter((p) => p.player?.is_overseas).length;

  const formatMoney = (amount) => {
    if (!amount) return '₹0';
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(amount / 100000).toFixed(0)} L`;
  };

  const handlePlaceBid = (increment) => {
    if (!team || !roomCode || isPaused) return;
    socket.emit('place_bid', {
      room_code: roomCode,
      team_id: team.id,
      increment: increment
    });
  };

  const handleToggleSkip = () => {
    if (!team || !roomCode || isPaused) return;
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

  const handlePauseAuction = async () => {
    if (!team || !roomCode) return;
    socket.emit('pause_auction', {
      room_code: roomCode,
      team_id: team.id
    });
    try {
      await fetch(`${BACKEND_URL}/pause-auction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_code: roomCode, team_id: team.id })
      });
    } catch (e) {
      console.warn('Pause API fallback error:', e.message);
    }
  };

  const handleResumeAuction = async () => {
    if (!team || !roomCode) return;
    socket.emit('resume_auction', {
      room_code: roomCode,
      team_id: team.id
    });
    try {
      await fetch(`${BACKEND_URL}/resume-auction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_code: roomCode, team_id: team.id })
      });
    } catch (e) {
      console.warn('Resume API fallback error:', e.message);
    }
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

  const bannerStyles = {
    success: { bg: 'rgba(16, 185, 129, 0.16)', border: 'var(--accent-green)', color: 'var(--accent-green)' },
    warning: { bg: 'rgba(234, 160, 35, 0.16)', border: 'var(--accent-gold)', color: 'var(--accent-gold)' },
    round: { bg: 'rgba(124, 58, 237, 0.2)', border: 'var(--accent-purple)', color: 'var(--text-primary)' },
    info: { bg: 'rgba(2, 132, 199, 0.15)', border: 'var(--accent-cyan)', color: 'var(--accent-cyan)' }
  };

  return (
    <div className="auction-page-wrapper">
      {/* Top Header */}
      <header className="glass-card auction-header">
        <div className="auction-header-group">
          <h2 style={{ fontSize: '1.35rem', fontWeight: '800', margin: 0 }}>
            Auction<span className="gradient-text-gold">Arena</span>
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-input)', padding: '6px 10px', borderRadius: '8px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-gold)', fontSize: '0.9rem' }}>{roomCode}</span>
            <button onClick={copyCode} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.8rem' }}>
              {copied ? '✓' : '📋'}
            </button>
          </div>
          <span style={{ background: 'rgba(124, 58, 237, 0.15)', border: '1px solid var(--accent-purple)', color: 'var(--accent-purple)', padding: '4px 10px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: '700' }}>
            Round {round} • {(current_player_index || 0) + 1}/{total_players || 0}
          </span>
          {unsold_count > 0 && (
            <span style={{ background: 'rgba(234, 160, 35, 0.12)', border: '1px solid var(--accent-gold)', color: 'var(--accent-gold)', padding: '4px 10px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: '700' }}>
              Unsold Pool: {unsold_count}
            </span>
          )}
          <Link
            to="/about"
            target="_blank"
            style={{
              fontSize: '0.78rem',
              color: 'var(--accent-cyan)',
              textDecoration: 'none',
              background: 'var(--bg-input)',
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1px solid var(--border-glass)',
              fontWeight: '700'
            }}
          >
            📖 Guide
          </Link>
        </div>

        <div className="auction-header-group">
          <button onClick={toggleTheme} className="theme-toggle-btn">
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          <div style={{ background: 'rgba(2, 132, 199, 0.1)', border: '1px solid var(--accent-cyan)', padding: '6px 12px', borderRadius: '12px', fontSize: '0.82rem' }}>
            Team: <strong style={{ color: 'var(--accent-cyan)' }}>{myTeamState?.name}</strong>
          </div>

          {/* Host Pause / Resume Button */}
          {myTeamState?.is_host && (
            isPaused ? (
              <button
                onClick={handleResumeAuction}
                style={{
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  border: 'none',
                  color: '#fff',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontWeight: '800',
                  fontSize: '0.82rem',
                  boxShadow: '0 2px 10px rgba(16, 185, 129, 0.3)'
                }}
              >
                ▶️ Resume
              </button>
            ) : (
              <button
                onClick={handlePauseAuction}
                style={{
                  background: 'rgba(234, 160, 35, 0.15)',
                  border: '1px solid var(--accent-gold)',
                  color: 'var(--accent-gold)',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontWeight: '800',
                  fontSize: '0.82rem'
                }}
              >
                ⏸️ Pause
              </button>
            )
          )}

          {/* Mark Squad Complete Button (Available when squad size >= 11) */}
          {myPurchases.length >= 11 && (
            <button
              onClick={handleToggleSquadFinal}
              style={{
                background: isMySquadFinal ? 'var(--accent-green)' : 'rgba(16, 185, 129, 0.15)',
                border: '1px solid var(--accent-green)',
                color: isMySquadFinal ? '#fff' : 'var(--accent-green)',
                padding: '8px 12px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '0.82rem'
              }}
            >
              {isMySquadFinal ? '✓ Squad Final' : 'Mark Final ✓'}
            </button>
          )}

          {/* Host Finish Auction Button */}
          {myTeamState?.is_host && (
            <button onClick={handleEndAuction} style={{ background: 'rgba(239, 44, 44, 0.15)', border: '1px solid var(--accent-red)', color: 'var(--accent-red)', padding: '8px 14px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '0.82rem' }}>
              ⏹️ Stop & Analyze
            </button>
          )}
        </div>
      </header>

      {/* Paused Banner */}
      {isPaused && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(234, 160, 35, 0.2), rgba(217, 119, 6, 0.3))',
          border: '2px solid var(--accent-gold)',
          color: 'var(--text-primary)',
          padding: '14px 18px',
          borderRadius: '14px',
          textAlign: 'center',
          fontWeight: '800',
          fontSize: '0.95rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          <span style={{ fontSize: '1.3rem' }}>⏸️</span>
          <span>AUCTION PAUSED BY HOST — Bidding is temporarily suspended.</span>
        </div>
      )}

      {/* Event / Round Notification Banner */}
      {statusBanner && (
        <div style={{
          background: bannerStyles[statusBanner.type]?.bg,
          border: `1px solid ${bannerStyles[statusBanner.type]?.border}`,
          color: bannerStyles[statusBanner.type]?.color,
          padding: '12px 18px',
          borderRadius: '12px',
          textAlign: 'center',
          fontWeight: '700',
          fontSize: '0.95rem'
        }}>
          {statusBanner.text}
        </div>
      )}

      {errorMsg && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--accent-red)', color: 'var(--accent-red)', padding: '12px 18px', borderRadius: '12px', textAlign: 'center', fontWeight: '700', fontSize: '0.92rem' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Main Auction Stage Grid */}
      <div className="auction-stage-grid">
        {/* Left Spotlight Player Card */}
        <div className="glass-card auction-card-pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {current_player ? (
            <>
              {/* Badges */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`badge-role badge-${current_player.role?.toLowerCase().replace('-', '')}`}>
                    {current_player.category} • {current_player.role}
                  </span>
                  <span style={{
                    background: current_player.is_uncapped ? 'rgba(234, 160, 35, 0.15)' : 'rgba(2, 132, 199, 0.15)',
                    border: current_player.is_uncapped ? '1px solid var(--accent-gold)' : '1px solid var(--accent-cyan)',
                    color: current_player.is_uncapped ? 'var(--accent-gold)' : 'var(--accent-cyan)',
                    padding: '4px 10px',
                    borderRadius: '14px',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    textTransform: 'uppercase'
                  }}>
                    {current_player.is_uncapped ? 'Uncapped' : 'Capped'}
                  </span>
                </div>
                <span className={current_player.is_overseas ? 'badge-role badge-overseas' : 'badge-role badge-batsman'}>
                  {current_player.is_overseas ? '✈️ Overseas' : '🇮🇳 National'}
                </span>
              </div>

              {/* Player Avatar & Name */}
              <div className="player-spotlight-body">
                {!imgError ? (
                  <img
                    src={current_player.image}
                    alt={current_player.name}
                    onError={() => setImgError(true)}
                    className="player-avatar-box"
                    style={{
                      border: '2px solid var(--border-glass)',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
                    }}
                  />
                ) : (
                  <div
                    className="player-avatar-box"
                    style={{
                      background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(15, 23, 42, 0.8))',
                      border: '2px solid var(--accent-cyan)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <span style={{ fontSize: '2.2rem' }}>
                      {current_player.role === 'Batsman' ? '🏏' : current_player.role === 'Bowler' ? '🎯' : current_player.role === 'Wicketkeeper' ? '🧤' : '⚡'}
                    </span>
                    <span style={{ fontSize: '0.8rem', fontWeight: '800', color: 'var(--accent-cyan)' }}>
                      {current_player.name.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                )}

                <div>
                  <h2 className="player-name-title">
                    {current_player.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap', justifyContent: 'inherit' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Base Price:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.25rem', fontWeight: '800', color: 'var(--accent-gold)' }}>
                      {formatMoney(current_player.base_price)}
                    </span>
                  </div>
                  <div style={{ background: 'var(--bg-input)', padding: '8px 12px', borderRadius: '10px', fontSize: '0.84rem', color: 'var(--text-secondary)', border: '1px solid var(--border-glass)' }}>
                    📊 {current_player.stats}
                  </div>
                </div>
              </div>

              {/* Scouting Profile (Base rating intentionally hidden during live auction) */}
              <div style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Scouting Profile:</span>
                <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--accent-cyan)' }}>
                  {current_player.is_uncapped ? '🌟 Emerging Franchise Prospect' : '🏆 Seasoned League Performer'}
                </span>
              </div>
            </>
          ) : (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--accent-gold)' }}>Auction Round Transitioning...</h3>
            </div>
          )}
        </div>

        {/* Right Bidding Console & Live Timer */}
        <div className="glass-card auction-card-pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '18px' }}>
          {/* Live Timer & Highest Bid Banner */}
          <div className="timer-bid-banner">
            {/* Countdown Ring */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="timer-container">
                <div className="timer-ring" style={{ animationPlayState: isPaused ? 'paused' : 'running' }}></div>
                <div className={`timer-number ${localTimer <= 5 && !isPaused ? 'timer-urgent' : ''}`}>
                  {localTimer}s
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Countdown</div>
                <div style={{ fontSize: '0.9rem', fontWeight: '700', color: isPaused ? 'var(--accent-gold)' : (localTimer <= 5 ? 'var(--accent-red)' : 'var(--accent-cyan)') }}>
                  {isPaused ? '⏸️ PAUSED' : (localTimer <= 5 ? '⚡ FINAL SECONDS' : 'Bidding Open')}
                </div>
              </div>
            </div>

            {/* Highest Bid */}
            <div style={{ textAlign: 'right', marginLeft: 'auto' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Current Highest Bid</div>
              <div className="highest-bid-amount" style={{ color: leading_team ? 'var(--accent-gold)' : 'var(--text-secondary)' }}>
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
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>
              {highest_bid === 0 && current_player
                ? `Open Bid (${formatMoney(current_player.base_price)}) or Raise`
                : 'Place Bid Increments'}{' '}
              {isPaused && '(Disabled while paused)'}
            </div>
            <div className="bid-increments-grid">
              <button
                onClick={() => handlePlaceBid(2500000)}
                disabled={isPaused}
                className="btn-bid"
                style={{ opacity: isPaused ? 0.4 : 1, cursor: isPaused ? 'not-allowed' : 'pointer' }}
              >
                + ₹25 L
              </button>
              <button
                onClick={() => handlePlaceBid(5000000)}
                disabled={isPaused}
                className="btn-bid"
                style={{ opacity: isPaused ? 0.4 : 1, cursor: isPaused ? 'not-allowed' : 'pointer' }}
              >
                + ₹50 L
              </button>
              <button
                onClick={() => handlePlaceBid(10000000)}
                disabled={isPaused}
                className="btn-bid"
                style={{ opacity: isPaused ? 0.4 : 1, cursor: isPaused ? 'not-allowed' : 'pointer' }}
              >
                + ₹1 Cr
              </button>
            </div>
          </div>

          {/* Skip Button */}
          <div className="skip-row">
            <button
              onClick={handleToggleSkip}
              disabled={isPaused}
              className={`btn-skip ${hasSkipped ? 'active' : ''}`}
              style={{ flex: 1, minWidth: '150px', opacity: isPaused ? 0.4 : 1, cursor: isPaused ? 'not-allowed' : 'pointer' }}
            >
              {hasSkipped ? '✓ SKIPPED' : '⏩ SKIP PLAYER'}
            </button>
            <div style={{ background: 'var(--bg-input)', padding: '12px 14px', borderRadius: '12px', fontSize: '0.84rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
              Skips: <strong style={{ color: 'var(--text-primary)' }}>{skips_count}/{teams?.length || 0} Teams</strong>
            </div>
          </div>
        </div>
      </div>

      {/* All Franchises Minimum-11 Status Strip */}
      <div className="glass-card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <h3 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: '800' }}>
            🏟️ Franchises Live Standings (Rounds continue until all teams reach Min 11 players)
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Round {round} Active
          </span>
        </div>
        <div className="teams-status-grid">
          {teams?.map((t) => {
            const count = purchases?.filter((p) => p.team_id === t.id).length || 0;
            const metMin = count >= 11;
            const isFin = finalized_teams?.includes(t.id);
            return (
              <div
                key={t.id}
                style={{
                  background: 'var(--bg-input)',
                  border: t.id === team?.id ? '1px solid var(--accent-cyan)' : '1px solid var(--border-glass)',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: '700', fontSize: '0.86rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.name} {isFin ? '✓' : ''}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--accent-gold)', fontFamily: 'var(--font-mono)' }}>
                    {formatMoney(t.remaining_budget)} left
                  </div>
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: '800',
                  padding: '4px 8px',
                  borderRadius: '8px',
                  background: metMin ? 'rgba(16, 185, 129, 0.16)' : 'rgba(234, 160, 35, 0.16)',
                  color: metMin ? 'var(--accent-green)' : 'var(--accent-gold)',
                  flexShrink: 0
                }}>
                  {count}/11 {metMin ? '✓' : 'min'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Panel: Team Purse & Squad Drawer */}
      <div className="auction-bottom-grid">
        {/* Left: Purse Dashboard */}
        <div className="glass-card auction-card-pad">
          <h3 style={{ fontSize: '1.08rem', color: 'var(--accent-gold)', marginBottom: '14px' }}>
            💼 {myTeamState?.name} Dashboard
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ background: 'var(--bg-input)', padding: '11px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Remaining Purse:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-green)' }}>
                {formatMoney(myTeamState?.remaining_budget)}
              </span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '11px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Squad Size:</span>
              <span style={{ fontWeight: '700', color: myPurchases.length >= 11 ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                {myPurchases.length} / 15 (Min 11)
              </span>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: '11px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Foreign Overseas:</span>
              <span style={{ fontWeight: '700', color: 'var(--accent-cyan)' }}>
                {overseasCount} / 5 Overseas
              </span>
            </div>
          </div>

          {/* Activity Stream */}
          <div style={{ marginTop: '18px' }}>
            <h4 style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', fontWeight: '700' }}>
              ⚡ Live Bid Activity Stream
            </h4>
            <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {bid_history && bid_history.length > 0 ? (
                bid_history.slice().reverse().map((b, idx) => (
                  <div key={idx} style={{ padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-input)', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <span><strong>{b.team_name}</strong> bid {formatMoney(b.amount)}</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>{b.timestamp}</span>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', padding: '8px' }}>No bids placed for this player yet.</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Bought Squad Viewer & Role Composition */}
        <div className="glass-card auction-card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={{ fontSize: '1.08rem', color: 'var(--text-primary)' }}>
              🏏 Acquired Squad & Composition ({myPurchases.length})
            </h3>

            {/* 4 Standard Categories + All */}
            <div className="squad-tabs-bar">
              {['All', 'Batsmen', 'Wicketkeepers', 'Bowlers', 'All-rounders'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveSquadTab(tab)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: activeSquadTab === tab ? 'var(--accent-cyan)' : 'transparent',
                    color: activeSquadTab === tab ? '#fff' : 'var(--text-secondary)',
                    fontWeight: '700',
                    fontSize: '0.74rem',
                    cursor: 'pointer'
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Squad Composition Summary */}
          <div className="squad-composition-grid">
            <div style={{ background: 'var(--bg-input)', padding: '8px', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Batsmen</div>
              <div style={{ fontWeight: '800', fontSize: '0.9rem', color: batsmenCount >= 4 ? 'var(--accent-green)' : 'var(--accent-cyan)' }}>{batsmenCount}/4+</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '8px', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Keepers</div>
              <div style={{ fontWeight: '800', fontSize: '0.9rem', color: wkCount >= 1 ? 'var(--accent-green)' : 'var(--accent-gold)' }}>{wkCount}/1+</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '8px', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Bowlers</div>
              <div style={{ fontWeight: '800', fontSize: '0.9rem', color: bowlerCount >= 4 ? 'var(--accent-green)' : 'var(--accent-pink)' }}>{bowlerCount}/4+</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '8px', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>All-rounders</div>
              <div style={{ fontWeight: '800', fontSize: '0.9rem', color: arCount >= 2 ? 'var(--accent-green)' : 'var(--accent-purple)' }}>{arCount}/2+</div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '8px', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Overseas</div>
              <div style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--accent-green)' }}>{overseasCount}/5</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(170px, 100%), 1fr))', gap: '10px', maxHeight: '260px', overflowY: 'auto' }}>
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
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                    <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.88rem' }}>{p.player?.name}</div>
                    {p.player?.is_overseas && <span style={{ fontSize: '0.75rem', flexShrink: 0 }}>✈️</span>}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', margin: '2px 0' }}>
                    {p.player?.role} {p.player?.is_uncapped ? '(Uncapped)' : ''}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-gold)', fontWeight: '700', fontSize: '0.84rem' }}>
                    {formatMoney(p.price)}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ gridColumn: '1 / -1', padding: '28px 16px', textAlign: 'center', color: 'var(--text-secondary)' }}>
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
