import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useSocket } from '../hooks/useSocket';
import Modal, { Btn, FeedbackBox } from './Modal';

const GAME_LABELS = { synonym:'Synonym Duel', antonym:'Antonym Duel', race:'Word Race', context:'Context Clash', name5:'Name 5 Words', morph:'Word Morph' };

export default function Multiplayer({ open, onClose, onStartGame }) {
  const user = useStore(s => s.user);
  const [mode, setMode] = useState('choose'); // choose | create | join | lobby | ingame
  const [selectedGame, setSelectedGame] = useState('synonym');
  const [roomCode, setRoomCode] = useState('');
  const [room, setRoom] = useState(null);
  const [scores, setScores] = useState({});
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [myScore, setMyScore] = useState(0);

  const socket = useSocket({
    room_created: ({ code, room }) => { setRoomCode(code); setRoom(room); setMode('lobby'); },
    room_joined: ({ room }) => { setRoom(room); setMode('lobby'); },
    room_updated: ({ room }) => setRoom(room),
    game_started: ({ room }) => { setMode('ingame'); onStartGame(room.game, (score) => { socket.emit('game_over', { code: room.code, finalScore: score }); setMyScore(score); setMode('results'); }); },
    scores_updated: ({ scores, players }) => setScores({ scores, players }),
    join_error: ({ message }) => setJoinError(message),
  });

  function createRoom() {
    socket.emit('create_room', { username: user.username, avatar: user.username[0].toUpperCase(), game: selectedGame });
  }

  function joinRoom() {
    if (!joinCode.trim()) return;
    setJoinError('');
    socket.emit('join_room', { code: joinCode.trim().toUpperCase(), username: user.username, avatar: user.username[0].toUpperCase() });
  }

  function markReady() {
    socket.emit('player_ready', { code: roomCode });
  }

  function startGame() {
    socket.emit('start_game', { code: roomCode });
  }

  function copyCode() {
    navigator.clipboard?.writeText(roomCode).catch(() => {});
  }

  function handleClose() {
    setMode('choose'); setRoom(null); setRoomCode(''); setJoinCode(''); setJoinError(''); setScores({}); setMyScore(0);
    onClose();
  }

  const panel = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 12, padding: '14px 16px', marginBottom: 10 };
  const input = { width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Cinzel Decorative',serif", fontSize: 20, color: '#e8deff', outline: 'none', textAlign: 'center', letterSpacing: '.3em' };

  return (
    <Modal open={open} onClose={handleClose} title="MULTIPLAYER ARENA" sub="CHALLENGE REAL PLAYERS IN REAL TIME" maxWidth={520}>
      {mode === 'choose' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, textAlign: 'center', marginBottom: 8 }}>Create a room and invite friends, or join an existing room with a 6-digit code.</p>
          <Btn onClick={() => setMode('create')} variant="gold" full>◆ Create a Room</Btn>
          <Btn onClick={() => setMode('join')} variant="primary" full>▶ Join a Room</Btn>
        </div>
      )}

      {mode === 'create' && (
        <div>
          <p style={{ color: '#7a6a99', fontSize: 12, fontFamily: "'Cinzel',serif", letterSpacing: '.12em', marginBottom: 10 }}>SELECT GAME MODE</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
            {Object.entries(GAME_LABELS).map(([k, v]) => (
              <div key={k} onClick={() => setSelectedGame(k)} style={{ padding: '10px 14px', borderRadius: 10, background: selectedGame === k ? 'rgba(95,244,176,0.15)' : 'rgba(255,255,255,0.04)', border: `2px solid ${selectedGame === k ? '#5ff4b0' : 'rgba(160,100,255,0.22)'}`, cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, color: selectedGame === k ? '#5ff4b0' : '#e8deff', transition: 'all .2s' }}>
                <div style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Cinzel',serif", fontSize: 9, fontWeight: 700 }}>{k[0].toUpperCase()}</div>
                {v}
              </div>
            ))}
          </div>
          <Btn onClick={createRoom} variant="gold" full>◆ CREATE ROOM</Btn>
          <Btn onClick={() => setMode('choose')} variant="ghost" full style={{ marginTop: 8 }}>← Back</Btn>
        </div>
      )}

      {mode === 'join' && (
        <div>
          <p style={{ color: '#7a6a99', fontSize: 13, textAlign: 'center', marginBottom: 16, lineHeight: 1.6 }}>Enter the 6-digit room code shared by the host.</p>
          <input style={input} placeholder="ENTER CODE" maxLength={6} value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && joinRoom()} />
          {joinError && <p style={{ color: '#ff4d6d', fontSize: 12, textAlign: 'center', marginTop: 8 }}>{joinError}</p>}
          <Btn onClick={joinRoom} variant="primary" full style={{ marginTop: 12 }}>▶ JOIN ROOM</Btn>
          <Btn onClick={() => setMode('choose')} variant="ghost" full style={{ marginTop: 8 }}>← Back</Btn>
        </div>
      )}

      {mode === 'lobby' && room && (
        <div>
          <p style={{ color: '#7a6a99', fontSize: 11, fontFamily: "'Cinzel',serif", letterSpacing: '.15em', marginBottom: 4, textAlign: 'center' }}>ROOM CODE — SHARE WITH FRIENDS</p>
          <div onClick={copyCode} title="Click to copy" style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 32, fontWeight: 900, letterSpacing: '.3em', textAlign: 'center', color: '#f5c842', textShadow: '0 0 18px rgba(245,200,66,0.5)', padding: 16, background: 'rgba(245,200,66,0.07)', border: '1px solid rgba(255,200,50,0.35)', borderRadius: 12, margin: '8px 0', cursor: 'pointer' }}>{roomCode}</div>
          <p style={{ textAlign: 'center', fontSize: 10, color: '#7a6a99', fontFamily: "'Share Tech Mono'", marginBottom: 14 }}>Click to copy • Game: {GAME_LABELS[room.game]}</p>
          <div style={{ marginBottom: 16 }}>
            <p style={{ color: '#7a6a99', fontSize: 10, fontFamily: "'Cinzel',serif", letterSpacing: '.12em', marginBottom: 8 }}>PLAYERS IN LOBBY ({room.players?.length || 0}/8)</p>
            {room.players?.map((p, i) => (
              <div key={i} style={{ display:'flex',alignItems:'center',gap:10,padding:'10px 14px',borderRadius:10,background:'rgba(155,89,240,0.06)',border:'1px solid rgba(160,100,255,0.22)',marginBottom:6 }}>
                <div style={{ width:32,height:32,borderRadius:9,background:'linear-gradient(135deg,#1a0e35,#9b59f0)',border:'1px solid rgba(160,100,255,0.22)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel Decorative',serif",fontSize:13,fontWeight:900,color:'white',flexShrink:0 }}>{p.avatar}</div>
                <div style={{ flex:1,fontFamily:"'Cinzel',serif",fontSize:12,fontWeight:700 }}>{p.username}{p.id === socket.id ? ' (You)' : ''}</div>
                <div style={{ fontSize:10,fontFamily:"'Share Tech Mono'",color:p.ready?'#5ff4b0':'#7a6a99' }}>{p.ready ? '✓ Ready' : 'Waiting...'}</div>
              </div>
            ))}
          </div>
          {room.host === socket.id
            ? <Btn onClick={startGame} variant="gold" full>▶ START GAME</Btn>
            : <Btn onClick={markReady} variant="primary" full>✓ MARK READY</Btn>
          }
        </div>
      )}

      {mode === 'results' && (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: "'Cinzel',serif", fontSize: 12, color: '#7a6a99', letterSpacing: '.12em', marginBottom: 14 }}>FINAL SCORES</p>
          {scores.players?.map((p, i) => (
            <div key={i} style={{ display:'flex',alignItems:'center',gap:12,padding:'12px 16px',borderRadius:11,background:p.id===socket.id?'rgba(155,89,240,0.1)':'rgba(255,255,255,0.03)',border:`1px solid ${p.id===socket.id?'rgba(160,100,255,0.3)':'transparent'}`,marginBottom:8 }}>
              <div style={{ width:32,height:32,borderRadius:'50%',background:'linear-gradient(135deg,#1a0e35,#9b59f0)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel Decorative',serif",fontSize:13,fontWeight:900,color:'white' }}>{p.avatar}</div>
              <div style={{ flex:1,fontWeight:600 }}>{p.username}</div>
              <div style={{ fontFamily:"'Share Tech Mono'",fontSize:14,fontWeight:700,color:'#b97dff' }}>{scores.scores?.[p.id] || 0} XP</div>
            </div>
          ))}
          <p style={{ fontSize: 24, fontFamily: "'Cinzel Decorative',serif", color: '#f5c842', marginTop: 16 }}>Your Score: {myScore} XP</p>
          <Btn onClick={handleClose} variant="primary" full style={{ marginTop: 14 }}>CLOSE</Btn>
        </div>
      )}
    </Modal>
  );
}
