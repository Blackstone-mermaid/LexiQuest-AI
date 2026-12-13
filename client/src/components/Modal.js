import React from 'react';

const s = {
  overlay: { position:'fixed',inset:0,zIndex:500,background:'rgba(5,3,14,0.88)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center' },
  modal: { background:'#110e1a',border:'1px solid rgba(160,100,255,0.22)',borderRadius:20,padding:30,maxWidth:600,width:'90%',maxHeight:'88vh',overflowY:'auto',position:'relative',boxShadow:'0 0 60px rgba(155,89,240,0.2)',animation:'modalIn .2s ease-out' },
  topBar: { position:'absolute',top:0,left:0,right:0,height:2,background:'linear-gradient(90deg,transparent,#9b59f0,#f5c842,#9b59f0,transparent)',borderRadius:'20px 20px 0 0' },
  close: { position:'absolute',top:14,right:14,width:30,height:30,borderRadius:8,background:'rgba(255,255,255,0.05)',border:'1px solid rgba(160,100,255,0.22)',color:'#7a6a99',cursor:'pointer',fontSize:16,display:'flex',alignItems:'center',justifyContent:'center',transition:'all .15s' },
  title: { fontFamily:"'Cinzel Decorative',serif",fontWeight:900,fontSize:16,textAlign:'center',marginBottom:6,color:'#b97dff',letterSpacing:'.1em' },
  sub: { fontSize:11,textAlign:'center',color:'#7a6a99',marginBottom:22,letterSpacing:'.08em',fontFamily:"'Share Tech Mono',monospace" },
  loading: { display:'flex',gap:5,alignItems:'center',justifyContent:'center',margin:'12px 0' },
};

export function AIThinking() {
  return (
    <div style={s.loading}>
      {[0,1,2].map(i => (
        <div key={i} style={{ width:8,height:8,borderRadius:'50%',background:'#9b59f0',animation:'aiDot 1.2s ease-in-out infinite',animationDelay:`${i*0.2}s` }} />
      ))}
      <style>{`@keyframes aiDot{0%,80%,100%{transform:scale(.6);opacity:.4}40%{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}

export function FeedbackBox({ msg, type }) {
  if (!msg) return null;
  const colors = { ok: ['rgba(95,244,176,0.1)','rgba(95,244,176,0.3)','#5ff4b0'], err: ['rgba(255,77,109,0.1)','rgba(255,77,109,0.3)','#ff4d6d'], info: ['rgba(155,89,240,0.1)','rgba(155,89,240,0.3)','#b97dff'] };
  const [bg, border, color] = colors[type] || colors.info;
  return <div style={{ padding:'13px 16px',borderRadius:10,textAlign:'center',fontSize:13,fontWeight:600,background:bg,border:`1px solid ${border}`,color,marginTop:14 }}>{msg}</div>;
}

export function ScoreRow({ items }) {
  return (
    <div style={{ display:'flex',justifyContent:'center',gap:16,marginBottom:14,flexWrap:'wrap' }}>
      {items.map(({ val, key }) => (
        <div key={key} style={{ textAlign:'center',padding:'10px 14px',background:'rgba(155,89,240,0.07)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:10 }}>
          <div style={{ fontFamily:"'Share Tech Mono',monospace",fontSize:18,fontWeight:700,color:'#b97dff' }}>{val}</div>
          <div style={{ fontSize:9,color:'#7a6a99',fontWeight:700,letterSpacing:'.1em' }}>{key}</div>
        </div>
      ))}
    </div>
  );
}

export function GameInput({ id, placeholder, onSubmit, style }) {
  return (
    <input id={id} style={{ width:'100%',background:'rgba(255,255,255,0.04)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:10,padding:'12px 16px',fontFamily:"'Cinzel',serif",fontSize:14,color:'#e8deff',outline:'none',letterSpacing:'.08em',...style }}
      placeholder={placeholder} onKeyDown={e => e.key === 'Enter' && onSubmit()} />
  );
}

export function Btn({ children, onClick, variant = 'primary', full, style }) {
  const variants = {
    primary: { background:'linear-gradient(135deg,#5b21b6,#9b59f0)',border:'1px solid rgba(185,125,255,0.4)',color:'white',boxShadow:'0 4px 18px rgba(155,89,240,0.35)' },
    gold: { background:'linear-gradient(135deg,#92400e,#c8952a)',border:'1px solid rgba(255,200,50,0.35)',color:'white' },
    ghost: { background:'rgba(255,255,255,0.04)',border:'1px solid rgba(160,100,255,0.22)',color:'#7a6a99' },
    danger: { background:'linear-gradient(135deg,#7f1d1d,#ff4d6d)',border:'1px solid rgba(255,77,109,0.4)',color:'white' },
  };
  return (
    <button onClick={onClick} style={{ border:'none',borderRadius:10,padding:'10px 18px',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:11,cursor:'pointer',letterSpacing:'.12em',transition:'all .2s',width: full ? '100%' : undefined,...variants[variant],...style }}>
      {children}
    </button>
  );
}

export default function Modal({ open, onClose, title, sub, children, maxWidth = 600 }) {
  if (!open) return null;
  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...s.modal, maxWidth }}>
        <div style={s.topBar} />
        <button style={s.close} onClick={onClose}>✕</button>
        <div style={s.title}>{title}</div>
        <div style={s.sub}>{sub}</div>
        {children}
      </div>
      <style>{`@keyframes modalIn{from{transform:scale(.94);opacity:0}to{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}
