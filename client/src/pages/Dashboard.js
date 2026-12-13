import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { getLevel, getXPInLevel, getAccuracy, getRank } from '../utils/theme';
import BgEffects from '../components/BgEffects';
import Confetti, { triggerConfetti } from '../components/Confetti';
import GuessWord from '../components/games/GuessWord';
import SynonymDuel from '../components/games/SynonymDuel';
import AntonymDuel from '../components/games/AntonymDuel';
import Name5 from '../components/games/Name5';
import FillBlank from '../components/games/FillBlank';
import WordRace from '../components/games/WordRace';
import ContextClash from '../components/games/ContextClash';
import WordMorph from '../components/games/WordMorph';
import Multiplayer from '../components/Multiplayer';
import ResultModal from '../components/ResultModal';

const GAME_DEFS = [
  { id:'guess', name:'Guess The Word', tag:'WORD RECALL', color:'#b97dff', border:'rgba(155,89,240,0.3)', bg:'rgba(155,89,240,0.14)', desc:'AI Hangman. Hidden word with semantic clues & hints.', xp:'+150 XP', diff:3 },
  { id:'name5', name:'Name 5 Words', tag:'THEME', color:'#22d3ee', border:'rgba(6,182,212,0.3)', bg:'rgba(6,182,212,0.14)', desc:'AI picks a theme. Name 5 related words in 45 seconds.', xp:'+200 XP', diff:4 },
  { id:'fillblank', name:'Fill The Blank', tag:'CONTEXT', color:'#f5c842', border:'rgba(245,200,66,0.3)', bg:'rgba(245,200,66,0.14)', desc:'Complete AI-generated sentences with vocabulary words.', xp:'+120 XP', diff:2 },
  { id:'synonym', name:'Synonym Duel', tag:'SYNONYMS', color:'#5ff4b0', border:'rgba(95,244,176,0.3)', bg:'rgba(95,244,176,0.14)', desc:'Find synonyms. Rare words earn bonus XP multipliers.', xp:'+250 XP', diff:4 },
  { id:'antonym', name:'Antonym Duel', tag:'ANTONYMS', color:'#ff8fa3', border:'rgba(255,77,109,0.3)', bg:'rgba(255,77,109,0.14)', desc:'Find the opposites. Rare antonyms earn triple XP.', xp:'+250 XP', diff:4 },
  { id:'race', name:'Word Race', tag:'SPEED', color:'#b97dff', border:'rgba(155,89,240,0.3)', bg:'rgba(155,89,240,0.14)', desc:'Rapid word association. Build combos up to 8x!', xp:'+300 XP', diff:5 },
  { id:'context', name:'Context Clash', tag:'NEW', color:'#fb923c', border:'rgba(249,115,22,0.3)', bg:'rgba(249,115,22,0.14)', desc:'Pick the right word meaning. Wrong picks get funny alternate sentences!', xp:'+100 XP', diff:2 },
  { id:'morph', name:'Word Morph', tag:'NEW', color:'#f5c842', border:'rgba(245,200,66,0.3)', bg:'rgba(245,200,66,0.14)', desc:'Transform base words into all their morphological forms.', xp:'+40/form', diff:3 },
];

function SidebarIcon({ children, active, onClick, tip }) {
  return (
    <div onClick={onClick} title={tip} style={{ width:46,height:46,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',transition:'all .2s',color:active?'#b97dff':'#7a6a99',border:`1px solid ${active?'rgba(160,100,255,0.22)':'transparent'}`,background:active?'rgba(155,89,240,0.12)':'transparent',position:'relative',boxShadow:active?'0 0 18px rgba(155,89,240,0.3)':undefined }}
      onMouseEnter={e => { if(!active){e.currentTarget.style.background='rgba(155,89,240,0.08)';e.currentTarget.style.color='#b97dff';} }}
      onMouseLeave={e => { if(!active){e.currentTarget.style.background='transparent';e.currentTarget.style.color='#7a6a99';} }}>
      {active && <div style={{ position:'absolute',left:-1,top:'50%',transform:'translateY(-50%)',width:3,height:22,background:'#9b59f0',borderRadius:'0 3px 3px 0',boxShadow:'0 0 8px rgba(155,89,240,0.8)' }} />}
      {children}
    </div>
  );
}

function HudChip({ children, color, borderColor, bg }) {
  return (
    <div style={{ display:'flex',alignItems:'center',gap:7,background:bg||'rgba(155,89,240,0.08)',border:`1px solid ${borderColor||'rgba(160,100,255,0.22)'}`,padding:'5px 13px',borderRadius:30,fontSize:12,fontWeight:700,fontFamily:"'Share Tech Mono',monospace",color:color||'#e8deff',transition:'all .2s',cursor:'default' }}>
      {children}
    </div>
  );
}

function GameCard({ game, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ background:'rgba(20,14,38,0.92)',border:`1px solid ${hov?game.color:'rgba(160,100,255,0.22)'}`,borderRadius:14,padding:'18px 14px',cursor:'pointer',transition:'all .25s',position:'relative',overflow:'hidden',display:'flex',flexDirection:'column',gap:8,transform:hov?'translateY(-3px)':'none',boxShadow:hov?`0 0 18px ${game.color}55`:undefined }}>
      <div style={{ position:'absolute',inset:0,background:hov?`radial-gradient(ellipse at top,${game.color}18,transparent)`:'transparent',transition:'all .25s',borderRadius:14,pointerEvents:'none' }} />
      <div style={{ width:42,height:42,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',background:game.bg,border:`1px solid ${game.border}`,color:game.color,position:'relative',zIndex:1 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {game.id==='guess'&&<><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></>}
          {game.id==='name5'&&<><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></>}
          {game.id==='fillblank'&&<><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/></>}
          {game.id==='synonym'&&<><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></>}
          {game.id==='antonym'&&<><line x1="17" y1="17" x2="22" y2="22"/><line x1="2" y1="2" x2="7" y2="7"/><path d="M9 4.5a5 5 0 015 5"/><path d="M15 9.5a5 5 0 01-5 5"/></>}
          {game.id==='race'&&<><polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/></>}
          {game.id==='context'&&<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
          {game.id==='morph'&&<><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></>}
        </svg>
      </div>
      <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:11,color:'#fff',letterSpacing:'.05em',position:'relative',zIndex:1 }}>{game.name}</div>
      <div style={{ fontSize:11,color:'#7a6a99',lineHeight:1.4,position:'relative',zIndex:1,flex:1 }}>{game.desc}</div>
      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',position:'relative',zIndex:1,marginTop:4 }}>
        <span style={{ fontSize:10,fontWeight:700,color:'#f5c842',fontFamily:"'Share Tech Mono',monospace" }}>{game.xp}</span>
        <div style={{ display:'flex',gap:3 }}>{[1,2,3,4,5].map(n=><div key={n} style={{ width:5,height:5,borderRadius:'50%',background:n<=game.diff?game.color:'rgba(255,255,255,0.12)',boxShadow:n<=game.diff?`0 0 4px ${game.color}`:undefined }} />)}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout, vocabVault, achievements, weeklyStats, addSession } = useStore();
  const [activeGame, setActiveGame] = useState(null);
  const [mpOpen, setMpOpen] = useState(false);
  const [result, setResult] = useState(null);
  const [activeSB, setActiveSB] = useState('home');

  const xp = user?.xp || 0;
  const level = getLevel(xp);
  const xpInLevel = getXPInLevel(xp);
  const rank = getRank(level);
  const acc = getAccuracy(user);
  const firstLetter = user?.username?.[0]?.toUpperCase() || '?';

  function openGame(id) { addSession(); setActiveGame(id); }

  const handleGameClose = useCallback((score, gameId) => {
    setActiveGame(null);
    if (score > 0) {
      triggerConfetti();
      setResult({ score, gameId, title: 'QUEST COMPLETE!', sub: `Well done, ${user?.username}!` });
    }
  }, [user]);

  const handleLogout = () => { logout(); navigate('/'); };

  const barLabel = (k, v) => (
    <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:7 }}>
      <div style={{ width:72,fontSize:10,fontWeight:700,color:'#7a6a99',fontFamily:"'Cinzel',serif" }}>{k}</div>
      <div style={{ flex:1,height:5,background:'rgba(255,255,255,0.05)',borderRadius:2,overflow:'hidden' }}><div style={{ width:`${v}%`,height:'100%',background:'linear-gradient(90deg,#9b59f0,#b97dff)',boxShadow:'0 0 7px rgba(155,89,240,0.5)',borderRadius:2 }} /></div>
      <div style={{ fontSize:10,fontWeight:700,color:'#b97dff',fontFamily:"'Share Tech Mono',monospace" }}>{v}%</div>
    </div>
  );

  return (
    <div style={{ display:'flex',minHeight:'100vh',position:'relative' }}>
      <BgEffects />
      <Confetti />

      {/* SIDEBAR */}
      <nav style={{ width:68,background:'rgba(8,5,18,0.96)',borderRight:'1px solid rgba(160,100,255,0.22)',display:'flex',flexDirection:'column',alignItems:'center',padding:'18px 0',gap:4,position:'fixed',top:0,left:0,bottom:0,zIndex:200 }}>
        <div onClick={() => navigate('/')} style={{ width:42,height:42,marginBottom:18,cursor:'pointer',background:'linear-gradient(135deg,#3d1f8c,#6b35d4)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 0 18px rgba(155,89,240,0.5)',fontFamily:"'Cinzel Decorative',serif",fontWeight:900,fontSize:16,color:'#e8c4ff',border:'1px solid rgba(185,125,255,0.4)' }}>L</div>
        <SidebarIcon active={activeSB==='home'} onClick={() => setActiveSB('home')} tip="Dashboard">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </SidebarIcon>
        <SidebarIcon active={activeSB==='play'} onClick={() => { setActiveSB('play'); openGame('guess'); }} tip="Play">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </SidebarIcon>
        <SidebarIcon active={activeSB==='daily'} onClick={() => { setActiveSB('daily'); openGame('synonym'); }} tip="Daily Challenge">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        </SidebarIcon>
        <SidebarIcon active={activeSB==='mp'} onClick={() => { setActiveSB('mp'); setMpOpen(true); }} tip="Multiplayer">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
        </SidebarIcon>
        <SidebarIcon active={activeSB==='ach'} onClick={() => setActiveSB('ach')} tip="Achievements">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
        </SidebarIcon>
        <div style={{ marginTop:'auto',display:'flex',flexDirection:'column',alignItems:'center',gap:4 }}>
          <SidebarIcon onClick={handleLogout} tip="Logout">
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </SidebarIcon>
        </div>
      </nav>

      {/* MAIN */}
      <main style={{ marginLeft:68,flex:1,padding:'20px 24px',maxWidth:1380,position:'relative',zIndex:2 }}>

        {/* TOPBAR */}
        <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:22,background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:14,padding:'10px 18px',backdropFilter:'blur(20px)' }}>
          <span style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:13,color:'#b97dff',letterSpacing:'.2em',flex:1 }}>LEXIQUEST AI</span>
          <HudChip>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            {xp.toLocaleString()} XP
          </HudChip>
          <HudChip color="#f5c842" borderColor="rgba(255,200,50,0.35)" bg="rgba(245,200,66,0.07)">
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/></svg>
            {(user?.coins || 0).toLocaleString()}
          </HudChip>
          <HudChip color="#ff8fa3" borderColor="rgba(255,77,109,0.3)" bg="rgba(255,77,109,0.07)">
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0"/></svg>
            {user?.streak || 0} Day
          </HudChip>
          <div style={{ width:36,height:36,borderRadius:10,background:'linear-gradient(135deg,#1a0e35,#9b59f0)',border:'2px solid #9b59f0',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel Decorative',serif",fontSize:15,fontWeight:900,color:'white',boxShadow:'0 0 14px rgba(155,89,240,0.5)',cursor:'pointer',flexShrink:0 }}>{firstLetter}</div>
        </div>

        {/* HERO GRID */}
        <div style={{ display:'grid',gridTemplateColumns:'230px 1fr 200px',gap:14,marginBottom:22 }}>
          {/* PLAYER CARD */}
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:16,padding:20,position:'relative',overflow:'hidden',backdropFilter:'blur(20px)' }}>
            <div style={{ position:'absolute',top:0,left:0,right:0,height:2,background:'linear-gradient(90deg,transparent,#9b59f0,transparent)' }} />
            <div style={{ position:'relative',width:70,height:70,margin:'0 auto 14px' }}>
              <div style={{ position:'absolute',inset:-5,borderRadius:'50%',border:'1.5px solid transparent',background:'conic-gradient(from 0deg,#9b59f0,#f5c842,#9b59f0) border-box',WebkitMask:'linear-gradient(#fff 0 0) padding-box,linear-gradient(#fff 0 0)',WebkitMaskComposite:'destination-out',maskComposite:'exclude',animation:'spinSlow 5s linear infinite' }} />
              <div style={{ width:70,height:70,borderRadius:'50%',background:'linear-gradient(135deg,#1a0e35,#2d1466)',border:'2px solid #9b59f0',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel Decorative',serif",fontSize:26,fontWeight:900,color:'white',boxShadow:'0 0 18px rgba(155,89,240,0.5)',position:'relative',zIndex:1 }}>{firstLetter}</div>
              <div style={{ position:'absolute',bottom:-3,right:-3,zIndex:2,background:'linear-gradient(135deg,#f5c842,#a06010)',borderRadius:8,padding:'2px 7px',fontFamily:"'Cinzel',serif",fontSize:9,fontWeight:700,color:'#000',border:'1.5px solid #0a0812',boxShadow:'0 0 10px rgba(245,200,66,0.5)' }}>LV.{level}</div>
              <style>{`@keyframes spinSlow{to{transform:rotate(360deg)}}`}</style>
            </div>
            <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:15,textAlign:'center',marginBottom:3 }}>{user?.username}</div>
            <div style={{ fontSize:10,color:'#b97dff',letterSpacing:'.12em',fontWeight:600,textAlign:'center',marginBottom:14,fontFamily:"'Share Tech Mono',monospace" }}>◆ {rank.toUpperCase()}</div>
            <div style={{ display:'flex',justifyContent:'space-between',fontSize:10,color:'#7a6a99',marginBottom:5,fontFamily:"'Share Tech Mono',monospace" }}><span>XP</span><span>{xpInLevel} / 1,000</span></div>
            <div style={{ height:7,background:'rgba(255,255,255,0.05)',borderRadius:3,overflow:'hidden',border:'1px solid rgba(155,89,240,0.15)',marginBottom:10 }}>
              <div style={{ height:'100%',width:`${(xpInLevel/10)}%`,background:'linear-gradient(90deg,#9b59f0,#c084fc)',boxShadow:'0 0 10px rgba(155,89,240,0.6)',borderRadius:3,transition:'width 0.5s' }} />
            </div>
            <div style={{ display:'flex',gap:6,marginTop:4 }}>
              {[['words','WORDS'],[user?.wins||0,'WINS'],[acc,'ACC']].map(([v,k],i) => (
                <div key={k} style={{ flex:1,textAlign:'center',padding:'8px 4px',background:'rgba(155,89,240,0.07)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:9 }}>
                  <div style={{ fontFamily:"'Share Tech Mono',monospace",fontSize:13,fontWeight:700,color:'#b97dff' }}>{i===0?(user?.words||0):v}</div>
                  <div style={{ fontSize:9,color:'#7a6a99',fontWeight:700,letterSpacing:'.08em',marginTop:2 }}>{k}</div>
                </div>
              ))}
            </div>
          </div>

          {/* DAILY CHALLENGE */}
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(255,200,50,0.35)',borderRadius:16,padding:22,position:'relative',overflow:'hidden',backdropFilter:'blur(20px)' }}>
            <div style={{ position:'absolute',inset:0,background:'radial-gradient(ellipse 70% 50% at 50% 0%,rgba(245,200,66,0.07) 0%,transparent 60%)',pointerEvents:'none' }} />
            <div style={{ display:'inline-flex',alignItems:'center',gap:6,background:'rgba(245,200,66,0.12)',border:'1px solid rgba(255,200,50,0.35)',borderRadius:20,padding:'4px 12px',fontSize:10,fontWeight:700,color:'#f5c842',letterSpacing:'.12em',fontFamily:"'Cinzel',serif",marginBottom:12,boxShadow:'0 0 12px rgba(245,200,66,0.2)' }}>
              ★ DAILY QUEST
            </div>
            <h2 style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:20,marginBottom:8 }}>SYNONYM STORM</h2>
            <p style={{ fontSize:12,color:'#7a6a99',lineHeight:1.6,marginBottom:16 }}>Battle through synonym duels. Each correct answer charges your power meter. Defeat the Lexicon Guardian to claim today's epic rewards!</p>
            <div style={{ display:'flex',gap:8,flexWrap:'wrap',marginBottom:16 }}>
              {[['#5ff4b0','rgba(95,244,176,0.3)','rgba(95,244,176,0.1)','⚡ +500 XP'],['#f5c842','rgba(255,200,50,0.35)','rgba(245,200,66,0.1)','◆ +200 COINS'],['#ff8fa3','rgba(255,77,109,0.3)','rgba(255,77,109,0.1)','🔥 STREAK']].map(([c,b,bg,t])=>(
                <div key={t} style={{ display:'flex',alignItems:'center',gap:5,borderRadius:8,padding:'5px 11px',fontSize:11,fontWeight:700,fontFamily:"'Share Tech Mono',monospace",color:c,border:`1px solid ${b}`,background:bg }}>{t}</div>
              ))}
            </div>
            <button onClick={() => openGame('synonym')} style={{ width:'100%',background:'linear-gradient(135deg,#92400e,#c8952a)',border:'1px solid rgba(255,200,50,0.35)',color:'white',padding:13,borderRadius:12,fontFamily:"'Cinzel',serif",fontSize:12,fontWeight:700,letterSpacing:'.15em',cursor:'pointer',boxShadow:'0 4px 18px rgba(245,200,66,0.25)' }}>▶ ENTER THE ARENA</button>
          </div>

          {/* STREAK */}
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(255,77,109,0.25)',borderRadius:16,padding:20,backdropFilter:'blur(20px)',display:'flex',flexDirection:'column',gap:10 }}>
            <div style={{ fontFamily:"'Cinzel',serif",fontSize:9,fontWeight:700,color:'#7a6a99',letterSpacing:'.2em' }}>CURRENT STREAK</div>
            <div style={{ fontFamily:"'Cinzel Decorative',serif",fontWeight:900,fontSize:44,lineHeight:1,background:'linear-gradient(135deg,#ff8fa3,#ff4d6d)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',filter:'drop-shadow(0 0 16px rgba(255,77,109,0.5))' }}>{user?.streak || 0}</div>
            <div style={{ fontSize:11,color:'#ff8fa3',fontWeight:700,fontFamily:"'Share Tech Mono',monospace" }}>DAYS ON FIRE</div>
            <div style={{ display:'flex',gap:5,flexWrap:'wrap' }}>
              {[...Array(7)].map((_, i) => (
                <div key={i} style={{ width:26,height:26,borderRadius:7,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,background:i<(user?.streak||0)?'linear-gradient(135deg,#ff4d6d,#be123c)':'rgba(255,77,109,0.04)',border:i<(user?.streak||0)?'none':'1px solid rgba(255,77,109,0.2)',boxShadow:i<(user?.streak||0)?'0 0 8px rgba(255,77,109,0.4)':undefined,color:i<(user?.streak||0)?'white':'transparent' }}>{i<(user?.streak||0)?'✓':''}</div>
              ))}
            </div>
            <div style={{ fontSize:10,color:'#7a6a99',fontWeight:600 }}>Complete today's challenge!</div>
          </div>
        </div>

        {/* STATS */}
        <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:10 }}>
          <span style={{ color:'#b97dff' }}>◆</span> CHARACTER STATS
          <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
        </div>
        <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:22 }}>
          {[[(user?.words||0),'Words Mastered','Keep playing!'],[acc,'Accuracy Rate','AI powered'],[(user?.wins||0),'Quests Won','Win more!'],[level,'Current Level',`${Math.round(xpInLevel/10)}% to Lv.${level+1}`]].map(([v,k,d])=>(
            <div key={k} style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:14,padding:16,textAlign:'center',backdropFilter:'blur(20px)',cursor:'pointer',transition:'all .2s' }}
              onMouseEnter={e=>{e.currentTarget.style.borderColor='#9b59f0';e.currentTarget.style.boxShadow='0 0 18px rgba(155,89,240,0.35)';}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(160,100,255,0.22)';e.currentTarget.style.boxShadow='none';}}>
              <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:26,background:'linear-gradient(135deg,#fff,#b97dff)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',lineHeight:1.1 }}>{v}</div>
              <div style={{ fontSize:10,color:'#7a6a99',fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase',marginTop:4 }}>{k}</div>
              <div style={{ fontSize:10,color:'#5ff4b0',fontWeight:700,marginTop:3,fontFamily:"'Share Tech Mono',monospace" }}>{d}</div>
            </div>
          ))}
        </div>

        {/* MULTIPLAYER BANNER */}
        <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',marginBottom:14,display:'flex',alignItems:'center',gap:10 }}>
          <span style={{ color:'#b97dff' }}>◆</span> MULTIPLAYER ARENA
          <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
        </div>
        <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(255,200,50,0.35)',borderRadius:20,padding:24,position:'relative',overflow:'hidden',marginBottom:22,backdropFilter:'blur(20px)' }}>
          <div style={{ position:'absolute',inset:0,background:'radial-gradient(ellipse 60% 40% at 50% 0%,rgba(245,200,66,0.07),transparent)',pointerEvents:'none' }} />
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,alignItems:'start',position:'relative',zIndex:1 }}>
            <div>
              <h3 style={{ fontFamily:"'Cinzel Decorative',serif",fontSize:18,fontWeight:900,color:'#f5c842',marginBottom:8 }}>◆ Challenge Players</h3>
              <p style={{ fontSize:12,color:'#7a6a99',lineHeight:1.6,marginBottom:16 }}>Create a room, share the 6-digit code with friends, and compete in the same vocabulary game simultaneously via real-time Socket.IO. Highest score wins!</p>
              <div style={{ display:'flex',gap:10,flexWrap:'wrap' }}>
                <button onClick={() => setMpOpen(true)} style={{ background:'linear-gradient(135deg,#92400e,#c8952a)',border:'1px solid rgba(255,200,50,0.35)',color:'white',padding:'10px 20px',borderRadius:10,fontFamily:"'Cinzel',serif",fontSize:11,fontWeight:700,cursor:'pointer',letterSpacing:'.1em' }}>◆ Create Room</button>
                <button onClick={() => setMpOpen(true)} style={{ background:'linear-gradient(135deg,#5b21b6,#9b59f0)',border:'1px solid rgba(185,125,255,0.4)',color:'white',padding:'10px 20px',borderRadius:10,fontFamily:"'Cinzel',serif",fontSize:11,fontWeight:700,cursor:'pointer',letterSpacing:'.1em' }}>▶ Join Room</button>
              </div>
            </div>
            <div>
              <div style={{ fontFamily:"'Cinzel',serif",fontSize:10,fontWeight:700,color:'#7a6a99',letterSpacing:'.15em',marginBottom:10 }}>HOW IT WORKS</div>
              {['Create a room & choose a game mode','Share the 6-digit code with friends','Everyone plays the same challenge','Live scores update — best score wins!'].map((s,i)=>(
                <div key={i} style={{ display:'flex',alignItems:'center',gap:10,fontSize:12,color:'#7a6a99',marginBottom:8 }}>
                  <div style={{ width:22,height:22,borderRadius:6,background:'rgba(245,200,66,0.15)',border:'1px solid rgba(255,200,50,0.35)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel',serif",fontSize:10,fontWeight:700,color:'#f5c842',flexShrink:0 }}>{i+1}</div>
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* GAMES */}
        <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',marginBottom:14,display:'flex',alignItems:'center',gap:10 }}>
          <span style={{ color:'#b97dff' }}>◆</span> SKILL TREE — GAME MODES
          <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
        </div>
        <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:22 }}>
          {GAME_DEFS.map(g => <GameCard key={g.id} game={g} onClick={() => openGame(g.id)} />)}
        </div>

        {/* BOTTOM GRID */}
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:22 }}>
          {/* ANALYTICS */}
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:16,padding:22,backdropFilter:'blur(20px)' }}>
            <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',marginBottom:0,display:'flex',alignItems:'center',gap:10 }}>
              <span style={{ color:'#b97dff' }}>◆</span> WEEKLY PROGRESS
              <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
            </div>
            <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,margin:'14px 0' }}>
              {[[weeklyStats.words,'#b97dff','rgba(155,89,240,0.07)','rgba(160,100,255,0.22)','WORDS'],[weeklyStats.sessions,'#22d3ee','rgba(6,182,212,0.07)','rgba(6,182,212,0.2)','SESSIONS'],[weeklyStats.xp,'#f5c842','rgba(245,200,66,0.07)','rgba(255,200,50,0.35)','XP']].map(([v,c,bg,b,k])=>(
                <div key={k} style={{ textAlign:'center',padding:10,background:bg,border:`1px solid ${b}`,borderRadius:10 }}>
                  <div style={{ fontFamily:"'Share Tech Mono',monospace",fontSize:16,fontWeight:700,color:c }}>{v}</div>
                  <div style={{ fontSize:9,color:'#7a6a99',fontWeight:700,letterSpacing:'.1em' }}>{k}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop:16 }}>
              <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:9,color:'#7a6a99',letterSpacing:'.2em',marginBottom:12 }}>SKILL MASTERY</div>
              {barLabel('Academic', Math.min(82, 40 + (user?.wins||0) * 3))}
              {barLabel('Emotions', Math.min(75, 35 + (user?.words||0) * 2))}
              {barLabel('Science', Math.min(91, 50 + (user?.wins||0) * 2))}
              {barLabel('Arts', Math.min(70, 30 + (user?.xp||0) / 50))}
            </div>
          </div>

          {/* VOCAB VAULT */}
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:16,padding:22,backdropFilter:'blur(20px)' }}>
            <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',marginBottom:14,display:'flex',alignItems:'center',gap:10 }}>
              <span style={{ color:'#b97dff' }}>◆</span> VOCABULARY VAULT
              <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
            </div>
            {vocabVault.length === 0
              ? <div style={{ textAlign:'center',color:'#7a6a99',fontSize:13,padding:30,fontFamily:"'Cinzel',serif" }}>Play games to fill your vault!</div>
              : [...vocabVault].reverse().slice(0, 6).map((v, i) => (
                <div key={i} style={{ display:'flex',alignItems:'center',gap:12,padding:'11px 13px',borderRadius:11,background:'rgba(155,89,240,0.05)',border:'1px solid rgba(155,89,240,0.1)',cursor:'pointer',transition:'all .2s',marginBottom:8 }}
                  onMouseEnter={e => e.currentTarget.style.borderColor='#9b59f0'}
                  onMouseLeave={e => e.currentTarget.style.borderColor='rgba(155,89,240,0.1)'}>
                  <div style={{ width:34,height:34,borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(155,89,240,0.12)',border:'1px solid rgba(160,100,255,0.22)',flexShrink:0 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b97dff" strokeWidth="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontFamily:"'Cinzel',serif",fontSize:12,fontWeight:700,color:'#fff' }}>{v.word.toUpperCase()}</div>
                    <div style={{ fontSize:10,color:'#7a6a99',marginTop:2 }}>{v.def}</div>
                  </div>
                  <div style={{ display:'flex',flexDirection:'column',alignItems:'flex-end',gap:3 }}>
                    <div style={{ width:48,height:4,background:'rgba(255,255,255,0.06)',borderRadius:2,overflow:'hidden' }}>
                      <div style={{ height:'100%',width:`${v.masteryPct}%`,background:'linear-gradient(90deg,#5ff4b0,#34d399)',boxShadow:'0 0 5px #5ff4b0',borderRadius:2 }} />
                    </div>
                    <span style={{ fontSize:9,fontWeight:700,color:'#5ff4b0',fontFamily:"'Share Tech Mono',monospace" }}>{v.masteryPct}%</span>
                  </div>
                </div>
              ))
            }
          </div>
        </div>

        {/* ACHIEVEMENTS + LEADERBOARD */}
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:22 }}>
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:16,padding:22,backdropFilter:'blur(20px)' }}>
            <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',marginBottom:14,display:'flex',alignItems:'center',gap:10 }}>
              <span style={{ color:'#b97dff' }}>◆</span> ACHIEVEMENTS
              <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
            </div>
            <div style={{ display:'flex',flexWrap:'wrap',gap:10 }}>
              {[{ id:'first-step', name:'FIRST STEP', cond:(user?.xp||0)>=10 },{ id:'ignited', name:'IGNITED', cond:(user?.wins||0)>=3 },{ id:'speed-mage', name:'SPEED MAGE', cond:(user?.wins||0)>=5 },{ id:'glory', name:'GLORY', cond:(user?.xp||0)>=1000 },{ id:'lorekeeper', name:'LOREKEEPER', cond:(user?.words||0)>=10 },{ id:'legend', name:'LEGEND', cond:(user?.xp||0)>=5000 },{ id:'night-owl', name:'NIGHT OWL', cond:false },{ id:'guardian', name:'GUARDIAN', cond:(user?.wins||0)>=20 }].map(a => {
                const unlocked = a.cond || achievements.includes(a.id);
                return (
                  <div key={a.id} style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:6,padding:'12px 14px',borderRadius:12,cursor:'pointer',transition:'all .25s',textAlign:'center',minWidth:74,border:`1px solid ${unlocked?'rgba(245,200,66,0.35)':'rgba(255,255,255,0.05)'}`,background:unlocked?'rgba(245,200,66,0.05)':'rgba(255,255,255,0.02)',boxShadow:unlocked?'0 0 14px rgba(245,200,66,0.15)':undefined }}>
                    <div style={{ width:40,height:40,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',background:unlocked?'linear-gradient(135deg,rgba(245,200,66,0.18),rgba(245,200,66,0.04))':'rgba(255,255,255,0.04)',border:`1px solid ${unlocked?'rgba(245,200,66,0.4)':'rgba(255,255,255,0.07)'}`,filter:unlocked?'none':'grayscale(1) opacity(.35)',boxShadow:unlocked?'0 0 14px rgba(245,200,66,0.25)':undefined }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={unlocked?'#f5c842':'currentColor'} strokeWidth="1.8"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
                    </div>
                    <div style={{ fontSize:9,fontWeight:700,color:unlocked?'#f5c842':'#7a6a99',fontFamily:"'Cinzel',serif",letterSpacing:'.06em' }}>{a.name}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:16,padding:22,backdropFilter:'blur(20px)' }}>
            <div style={{ fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:10,color:'#7a6a99',letterSpacing:'.25em',marginBottom:14,display:'flex',alignItems:'center',gap:10 }}>
              <span style={{ color:'#b97dff' }}>◆</span> LEADERBOARD
              <div style={{ flex:1,height:1,background:'linear-gradient(90deg,rgba(160,100,255,0.22),transparent)' }} />
            </div>
            {[{ n:'LexiLegend',av:'L',xp:98430,rank:'g' },{ n:'WordWizard',av:'W',xp:87220,rank:'s' },{ n:'VocabViking',av:'V',xp:73190,rank:'b' },{ n:'SynonymSage',av:'S',xp:61440,rank:'' },null].map((p, i) => {
              const isMe = p === null;
              const pp = isMe ? { n:user?.username||'You',av:firstLetter,xp:user?.xp||0,rank:'' } : p;
              const rankColors = { g:'#f5c842', s:'#cbd5e1', b:'#b45309' };
              return (
                <div key={i} style={{ display:'flex',alignItems:'center',gap:12,padding:'10px 14px',borderRadius:11,border:`1px solid ${isMe?'rgba(160,100,255,0.3)':'transparent'}`,background:isMe?'rgba(155,89,240,0.1)':'transparent',cursor:'pointer',transition:'all .2s',marginBottom:5 }}
                  onMouseEnter={e => !isMe && (e.currentTarget.style.background='rgba(155,89,240,0.06)')}
                  onMouseLeave={e => !isMe && (e.currentTarget.style.background='transparent')}>
                  <div style={{ width:26,textAlign:'center',fontFamily:"'Cinzel',serif",fontWeight:900,fontSize:13,color:rankColors[pp.rank]||'#7a6a99' }}>{isMe?'—':i+1}</div>
                  <div style={{ width:32,height:32,borderRadius:'50%',background:'linear-gradient(135deg,#1a0e35,#2d1466)',border:'2px solid rgba(155,89,240,0.3)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel Decorative',serif",fontSize:13,fontWeight:900,color:'white' }}>{pp.av}</div>
                  <div style={{ flex:1,fontWeight:600,fontSize:13 }}>{pp.n}{isMe&&<span style={{ fontSize:9,color:'#b97dff',fontFamily:"'Share Tech Mono',monospace",marginLeft:6 }}>(YOU)</span>}</div>
                  <div style={{ fontFamily:"'Share Tech Mono',monospace",fontSize:11,color:isMe?'#b97dff':'#7a6a99' }}>{pp.xp.toLocaleString()} XP</div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* MASCOT */}
      <div style={{ position:'fixed',bottom:22,right:22,zIndex:300,display:'flex',alignItems:'flex-end',gap:10 }}>
        <div style={{ background:'rgba(20,14,38,0.92)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:'14px 14px 0 14px',padding:'11px 14px',maxWidth:190,fontSize:12,fontWeight:500,boxShadow:'0 0 18px rgba(155,89,240,0.3)',animation:'floatMas 3s ease-in-out infinite' }}>
          <span style={{ color:'#f5c842',fontFamily:"'Cinzel',serif",fontSize:10,fontWeight:700 }}>LEXI</span><br/>
          Click any game card to start your vocabulary adventure!
        </div>
        <div style={{ width:50,height:50,borderRadius:'50%',background:'linear-gradient(135deg,#1a0e35,#9b59f0)',border:'2px solid #9b59f0',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',boxShadow:'0 0 18px rgba(155,89,240,0.5)',animation:'floatMas 3s ease-in-out infinite',animationDelay:'.3s',fontFamily:"'Cinzel Decorative',serif",fontSize:18,fontWeight:900,color:'white' }}>{firstLetter}</div>
        <style>{`@keyframes floatMas{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}`}</style>
      </div>

      {/* GAMES */}
      <GuessWord open={activeGame==='guess'} onClose={handleGameClose} />
      <SynonymDuel open={activeGame==='synonym'} onClose={handleGameClose} />
      <AntonymDuel open={activeGame==='antonym'} onClose={handleGameClose} />
      <Name5 open={activeGame==='name5'} onClose={handleGameClose} />
      <FillBlank open={activeGame==='fillblank'} onClose={handleGameClose} />
      <WordRace open={activeGame==='race'} onClose={handleGameClose} />
      <ContextClash open={activeGame==='context'} onClose={handleGameClose} />
      <WordMorph open={activeGame==='morph'} onClose={handleGameClose} />

      <Multiplayer open={mpOpen} onClose={() => { setMpOpen(false); setActiveSB('home'); }} onStartGame={(gameId, onDone) => { setMpOpen(false); setActiveGame(gameId); }} />

      <ResultModal open={!!result} onClose={() => setResult(null)} onPlayAgain={() => { const g = result?.gameId; setResult(null); openGame(g); }} title={result?.title} sub={result?.sub} score={result?.score} />
    </div>
  );
}
