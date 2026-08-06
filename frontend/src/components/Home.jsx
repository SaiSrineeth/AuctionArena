import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';

const BACKEND_URL = 'http://localhost:3000';

const Home = () => {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [activeTab, setActiveTab] = useState('create'); // 'create' | 'join'
  const [teamName, setTeamName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joinedRoom, setJoinedRoom] = useState(null);
  const [currentTeam, setCurrentTeam] = useState(null);
  const [roomState, setRoomState] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleRoomState = (state) => {
      setRoomState(state);
      if (state.status === 'live') {
        navigate(`/auction/${state.room_code}`, {
          state: { team: currentTeam || state.teams.find((t) => t.name === teamName) }
        });
      }
    };

    const handleAuctionStarted = () => {
      if (joinedRoom) {
        navigate(`/auction/${joinedRoom}`, {
          state: { team: currentTeam }
        });
      }
    };

    const handleErrorMsg = (msg) => {
      setErrorMsg(msg);
    };

    socket.on('room_state', handleRoomState);
    socket.on('auction_started', handleAuctionStarted);
    socket.on('error_msg', handleErrorMsg);

    return () => {
      socket.off('room_state', handleRoomState);
      socket.off('auction_started', handleAuctionStarted);
      socket.off('error_msg', handleErrorMsg);
    };
  }, [navigate, currentTeam, teamName, joinedRoom]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setErrorMsg('Please enter your Franchise Team Name');
      return;
    }
    setErrorMsg('');

    try {
      const res = await fetch(`${BACKEND_URL}/create-auction`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create room');

      const roomCode = data.room_code;

      const joinRes = await fetch(`${BACKEND_URL}/join-auction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_code: roomCode, team_name: teamName.trim() })
      });
      const joinData = await joinRes.json();
      if (!joinRes.ok) throw new Error(joinData.error || 'Failed to join room');

      setJoinedRoom(roomCode);
      setCurrentTeam(joinData.team);
      localStorage.setItem('ipl_team', JSON.stringify(joinData.team));

      socket.emit('join_room', { room_code: roomCode, team_id: joinData.team.id });
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || !teamName.trim()) {
      setErrorMsg('Please enter both Room Code and Franchise Team Name');
      return;
    }
    setErrorMsg('');

    try {
      const code = roomCodeInput.trim().toUpperCase();
      const joinRes = await fetch(`${BACKEND_URL}/join-auction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_code: code, team_name: teamName.trim() })
      });
      const joinData = await joinRes.json();
      if (!joinRes.ok) throw new Error(joinData.error || 'Failed to join room');

      setJoinedRoom(code);
      setCurrentTeam(joinData.team);
      localStorage.setItem('ipl_team', JSON.stringify(joinData.team));

      socket.emit('join_room', { room_code: code, team_id: joinData.team.id });
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleStartAuction = async () => {
    if (!joinedRoom || !currentTeam) return;

    socket.emit('start_auction', { room_code: joinedRoom, team_id: currentTeam.id });

    try {
      const res = await fetch(`${BACKEND_URL}/start-auction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_code: joinedRoom, team_id: currentTeam.id })
      });
      const data = await res.json();
      if (res.ok) {
        navigate(`/auction/${joinedRoom}`, { state: { team: currentTeam } });
      } else if (data.error) {
        setErrorMsg(data.error);
      }
    } catch (e) {
      console.warn('REST start fallback error:', e.message);
    }
  };

  const copyRoomCode = () => {
    if (joinedRoom) {
      navigator.clipboard.writeText(joinedRoom);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
      
      {/* Left Side: Brand & Background */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          backgroundImage: 'linear-gradient(135deg, rgba(11, 15, 25, 0.85), rgba(15, 23, 42, 0.95)), url("/stadium_bg.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: '60px 50px',
          display: 'flex',
          flexDirection: 'column',
          justify: 'space-between',
          borderRight: '1px solid var(--border-glass)'
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', background: 'rgba(234, 160, 35, 0.15)', border: '1px solid var(--accent-gold)', padding: '6px 14px', borderRadius: '20px', color: 'var(--accent-gold)', fontWeight: '800', fontSize: '0.85rem', marginBottom: '24px' }}>
            ⚡ REAL-TIME CRICKET AUCTION PLATFORM
          </div>
          
          <h1 style={{ fontSize: '3.8rem', fontWeight: '900', lineHeight: 1.1, marginBottom: '20px' }}>
            Auction<span className="gradient-text-gold">Arena</span>
          </h1>

          <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: '520px', lineHeight: 1.6, marginBottom: '40px' }}>
            Experience the thrill of a live cricket player auction. Strategize, outbid opponents in real-time, enforce squad rules, and analyze team depth with AI.
          </p>

          {/* Highlights List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px' }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <span style={{ background: 'rgba(0, 240, 255, 0.15)', color: 'var(--accent-cyan)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', flexShrink: 0 }}>⚡</span>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block' }}>Realtime Live Bidding</strong>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Instant bid increments (+25L, +50L, +1Cr) with live timer auto-resets.</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <span style={{ background: 'rgba(234, 160, 35, 0.15)', color: 'var(--accent-gold)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', flexShrink: 0 }}>🤖</span>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block' }}>Featherless AI Analytics</strong>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Automated Best 11 selection, squad rating, and award distributions.</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <span style={{ background: 'rgba(157, 78, 221, 0.15)', color: 'var(--accent-purple)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', flexShrink: 0 }}>⚖️</span>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block' }}>Rule Enforcement Engine</strong>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Automatic purse limits, 11-15 player squad size, and max 5 foreign players.</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          AuctionArena © 2026 • Full-Stack Cricket Simulation
        </div>
      </div>

      {/* Right Side: Form & Lobby Controls */}
      <div style={{ flex: 1, padding: '40px 50px', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: 'var(--bg-main)' }}>
        
        {/* Top Controls Bar */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '30px' }}>
          <button onClick={toggleTheme} className="theme-toggle-btn">
            {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>

        {errorMsg && (
          <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--accent-red)', color: 'var(--accent-red)', padding: '14px 20px', borderRadius: '12px', marginBottom: '24px', fontWeight: '600' }}>
            ⚠️ {errorMsg}
          </div>
        )}

        {!joinedRoom ? (
          <div className="glass-card" style={{ padding: '36px', width: '100%', maxWidth: '480px', margin: '0 auto' }}>
            
            {/* Tab Selector */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '28px', background: 'rgba(0,0,0,0.2)', padding: '6px', borderRadius: '14px' }}>
              <button
                onClick={() => setActiveTab('create')}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: activeTab === 'create' ? 'var(--accent-cyan)' : 'transparent',
                  color: activeTab === 'create' ? '#fff' : 'var(--text-secondary)',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                ➕ Create Room
              </button>
              <button
                onClick={() => setActiveTab('join')}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: activeTab === 'join' ? 'var(--accent-gold)' : 'transparent',
                  color: activeTab === 'join' ? '#000' : 'var(--text-secondary)',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                🔑 Join Room
              </button>
            </div>

            {activeTab === 'create' ? (
              <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    Franchise Team Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai Strikers, Royal Superstars"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '14px 18px',
                      borderRadius: '12px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--text-primary)',
                      fontSize: '1rem',
                      outline: 'none'
                    }}
                    maxLength={30}
                  />
                </div>

                <div style={{ background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(2, 132, 199, 0.2)', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', color: 'var(--accent-cyan)' }}>
                  ℹ️ Creating a room makes you the Host. Starting purse: ₹120 Cr.
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', padding: '16px' }}>
                  Create Auction Room 🚀
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinRoom} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    6-Character Room Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. X7K9L2"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    style={{
                      width: '100%',
                      padding: '14px 18px',
                      borderRadius: '12px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--accent-gold)',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: '700',
                      letterSpacing: '3px',
                      fontSize: '1.2rem',
                      textTransform: 'uppercase',
                      outline: 'none'
                    }}
                    maxLength={6}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    Franchise Team Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Chennai Champions"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '14px 18px',
                      borderRadius: '12px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--text-primary)',
                      fontSize: '1rem',
                      outline: 'none'
                    }}
                    maxLength={30}
                  />
                </div>

                <button type="submit" className="btn-gold" style={{ width: '100%', padding: '16px' }}>
                  Enter Auction Room 🏟️
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Lobby View with Guidelines */
          <div className="glass-card" style={{ padding: '36px', width: '100%', maxWidth: '580px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>
                Lobby Code
              </span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '6px' }}>
                <span style={{ fontSize: '2.5rem', fontWeight: '900', fontFamily: 'var(--font-mono)', color: 'var(--accent-gold)' }}>
                  {joinedRoom}
                </span>
                <button onClick={copyRoomCode} style={{ background: 'var(--bg-input)', border: '1px solid var(--border-glass)', color: 'var(--text-primary)', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' }}>
                  {copied ? '✓ Copied!' : '📋 Copy'}
                </button>
              </div>
            </div>

            {/* Joined Franchises List */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between' }}>
                <span>Connected Franchises ({roomState?.teams.length || 0}/8)</span>
                <span style={{ color: 'var(--accent-green)', fontSize: '0.85rem' }}>● Socket Connected</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px' }}>
                {roomState?.teams.map((t) => (
                  <div key={t.id} style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--bg-input)', border: t.id === currentTeam?.id ? '1px solid var(--accent-cyan)' : '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.9rem' }}>{t.name}</span>
                    {t.is_host && <span style={{ background: 'var(--accent-gold)', color: '#000', fontSize: '0.65rem', fontWeight: '900', padding: '2px 6px', borderRadius: '6px' }}>HOST</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Clear Rules & Guidelines Accordion / Box */}
            <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border-glass)', padding: '18px', borderRadius: '14px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  📜 Official Auction Rules & Purse Rules
                </h4>
                <button onClick={() => setShowRulesModal(!showRulesModal)} style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '700' }}>
                  {showRulesModal ? 'Hide Rules ▲' : 'View Details ▼'}
                </button>
              </div>

              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>• <strong>Purse Limit:</strong> Each team starts with a fixed budget of <strong>₹120 Crore</strong>.</div>
                <div>• <strong>Squad Size:</strong> Min <strong>11 players</strong>, Max <strong>15 players</strong>.</div>
                <div>• <strong>Foreign Overseas Limit:</strong> Max <strong>5 overseas players</strong> per team.</div>
                {showRulesModal && (
                  <>
                    <div>• <strong>Best Playing XI Requirements:</strong> Min 4 Batsmen, 4 Bowlers, 2 All-rounders, 1 Wicketkeeper.</div>
                    <div>• <strong>Bidding Increments:</strong> Buttons for +₹25L, +₹50L, +₹1Cr. Bids reset timer to 15s.</div>
                    <div>• <strong>Skip Vote:</strong> When all teams click Skip, player skips immediately.</div>
                    <div>• <strong>Round 2:</strong> Unsold players advance to Round 2 before final completion.</div>
                  </>
                )}
              </div>
            </div>

            {/* Action Button */}
            {currentTeam?.is_host ? (
              <button onClick={handleStartAuction} className="btn-gold" style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }}>
                START LIVE AUCTION ⚡
              </button>
            ) : (
              <div style={{ textAlign: 'center', padding: '16px', background: 'var(--bg-input)', borderRadius: '12px', color: 'var(--accent-cyan)', fontWeight: '600' }}>
                ⏳ Waiting for Host ({roomState?.teams.find((t) => t.is_host)?.name}) to start the auction...
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default Home;
