import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';

const BACKEND_URL = 'http://localhost:3000';

const Home = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('create'); // 'create' | 'join'
  const [teamName, setTeamName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joinedRoom, setJoinedRoom] = useState(null);
  const [currentTeam, setCurrentTeam] = useState(null);
  const [roomState, setRoomState] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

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

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setErrorMsg('Please enter your Team Name');
      return;
    }
    setErrorMsg('');

    try {
      // 1. Create Auction Room
      const res = await fetch(`${BACKEND_URL}/create-auction`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create room');

      const roomCode = data.room_code;

      // 2. Join as Host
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

      // Socket Join
      socket.emit('join_room', { room_code: roomCode, team_id: joinData.team.id });
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || !teamName.trim()) {
      setErrorMsg('Please enter both Room Code and Team Name');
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

      // Socket Join
      socket.emit('join_room', { room_code: code, team_id: joinData.team.id });
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleStartAuction = async () => {
    if (!joinedRoom || !currentTeam) return;

    // 1. Emit Socket Event
    socket.emit('start_auction', { room_code: joinedRoom, team_id: currentTeam.id });

    // 2. Fallback REST API call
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
    <div style={{ padding: '40px 20px', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      {/* Header Banner */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ fontSize: '3.5rem', fontWeight: '900', marginBottom: '10px' }}>
          <span className="gradient-text-gold">IPL REALTIME</span> AUCTION
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
          Experience the thrill of a live IPL player auction with your friends in real-time. Build your dream squad under budget!
        </p>
      </div>

      {errorMsg && (
        <div style={{
          background: 'rgba(255, 51, 102, 0.15)',
          border: '1px solid var(--ipl-red)',
          color: 'var(--ipl-red)',
          padding: '12px 20px',
          borderRadius: '12px',
          marginBottom: '20px',
          textAlign: 'center',
          fontWeight: '600'
        }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Main Container */}
      {!joinedRoom ? (
        <div className="glass-card" style={{ padding: '36px', maxWidth: '520px', margin: '0 auto' }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', background: 'rgba(0,0,0,0.3)', padding: '6px', borderRadius: '12px' }}>
            <button
              onClick={() => setActiveTab('create')}
              style={{
                flex: 1,
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'create' ? 'var(--ipl-blue)' : 'transparent',
                color: activeTab === 'create' ? '#000' : '#fff',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              ➕ Create Room
            </button>
            <button
              onClick={() => setActiveTab('join')}
              style={{
                flex: 1,
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'join' ? 'var(--ipl-gold)' : 'transparent',
                color: activeTab === 'join' ? '#000' : '#fff',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              🔑 Join Room
            </button>
          </div>

          {activeTab === 'create' ? (
            <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
                  Your Franchise Team Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai Kings, Chennai Superstars"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '14px 18px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid var(--border-glass)',
                    color: '#fff',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                  maxLength={30}
                />
              </div>

              <div style={{ background: 'rgba(0, 240, 255, 0.05)', border: '1px border rgba(0,240,255,0.2)', padding: '12px', borderRadius: '10px', fontSize: '0.85rem', color: 'var(--ipl-blue)' }}>
                ℹ️ Creating a room makes you the Host. You will start with a ₹120 Cr budget.
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                Create Auction Room 🚀
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinRoom} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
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
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid var(--border-glass)',
                    color: 'var(--ipl-gold)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: '700',
                    letterSpacing: '2px',
                    fontSize: '1.2rem',
                    textTransform: 'uppercase',
                    outline: 'none'
                  }}
                  maxLength={6}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
                  Your Franchise Team Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Royal Challengers"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '14px 18px',
                    borderRadius: '12px',
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid var(--border-glass)',
                    color: '#fff',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                  maxLength={30}
                />
              </div>

              <button type="submit" className="btn-gold" style={{ width: '100%' }}>
                Enter Room 🏟️
              </button>
            </form>
          )}
        </div>
      ) : (
        /* Lobby View */
        <div className="glass-card" style={{ padding: '36px', maxWidth: '650px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Auction Room Lobby
            </span>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '10px' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: '900', fontFamily: 'var(--font-mono)', color: 'var(--ipl-gold)' }}>
                {joinedRoom}
              </span>
              <button
                onClick={copyRoomCode}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid var(--border-glass)',
                  color: '#fff',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                {copied ? '✓ Copied!' : '📋 Copy Code'}
              </button>
            </div>
            <p style={{ color: 'var(--ipl-blue)', fontSize: '0.9rem', marginTop: '8px' }}>
              Share this code with your friends to join (Max 8 teams)
            </p>
          </div>

          {/* Connected Teams List */}
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: '#fff', display: 'flex', justifyContent: 'space-between' }}>
              <span>Joined Franchises ({roomState?.teams.length || 0}/8)</span>
              <span style={{ color: 'var(--ipl-green)', fontSize: '0.9rem' }}>● Realtime Ready</span>
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
              {roomState?.teams.map((t) => (
                <div
                  key={t.id}
                  style={{
                    padding: '14px 18px',
                    borderRadius: '12px',
                    background: t.id === currentTeam?.id ? 'rgba(0, 240, 255, 0.12)' : 'rgba(0,0,0,0.3)',
                    border: t.id === currentTeam?.id ? '1px solid var(--ipl-blue)' : '1px solid var(--border-glass)',
                    display: 'flex',
                    alignItems: 'center',
                    justify: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '700', color: '#fff' }}>{t.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ipl-gold)' }}>Purse: ₹120 Cr</div>
                  </div>
                  {t.is_host && (
                    <span style={{ background: 'var(--ipl-gold)', color: '#000', fontSize: '0.7rem', fontWeight: '800', padding: '3px 8px', borderRadius: '10px' }}>
                      HOST
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Controls */}
          {currentTeam?.is_host ? (
            <button
              onClick={handleStartAuction}
              className="btn-gold"
              style={{ width: '100%', fontSize: '1.2rem', padding: '18px' }}
            >
              START LIVE AUCTION ⚡
            </button>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>⏳</div>
              <div style={{ fontWeight: '600', color: 'var(--ipl-blue)' }}>Waiting for Host to start the auction...</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                You are registered as <strong>{currentTeam?.name}</strong>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Home;
