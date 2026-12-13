import React from 'react';
import Modal, { AIThinking, FeedbackBox, ScoreRow, GameInput, Btn } from '../Modal';

export { AIThinking, FeedbackBox, ScoreRow, GameInput, Btn, Modal };

export function AnswerChip({ word, valid, extra }) {
  const c = valid
    ? { border: '1px solid rgba(95,244,176,0.4)', background: 'rgba(95,244,176,0.07)', color: '#5ff4b0' }
    : { border: '1px solid rgba(255,77,109,0.4)', background: 'rgba(255,77,109,0.07)', color: '#ff4d6d' };
  return (
    <div style={{ display:'flex',alignItems:'center',gap:10,padding:'10px 14px',borderRadius:9,...c,fontFamily:"'Share Tech Mono',monospace",fontSize:13,marginBottom:6 }}>
      <div style={{ width:18,height:18,borderRadius:'50%',border:`1px solid ${valid?'#5ff4b0':'#ff4d6d'}`,background:valid?'rgba(95,244,176,0.2)':'rgba(255,77,109,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,flexShrink:0 }}>{valid ? '✓' : '✗'}</div>
      <span>{word}</span>
      {extra && <span style={{ marginLeft:'auto',color:'#f5c842',fontSize:11 }}>{extra}</span>}
    </div>
  );
}

export function TimerDisplay({ time, color='#b97dff' }) {
  const m = Math.floor(time/60), s = time%60;
  return <div style={{ display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:28,color,margin:'8px 0' }}>{m}:{s<10?'0':''}{s}</div>;
}

export function WordBoxes({ word, revealed }) {
  if (!word) return null;
  return (
    <div style={{ display:'flex',gap:7,justifyContent:'center',flexWrap:'wrap',margin:'18px 0' }}>
      {word.split('').map((ch, i) => {
        const rev = revealed[i], sp = ch===' ';
        return (
          <div key={i} style={{ minWidth:44,height:52,borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel',serif",fontWeight:700,fontSize:19,transition:'all .3s',...(sp?{minWidth:14,background:'transparent',border:'none'}:rev?{background:'rgba(155,89,240,0.18)',border:'2px solid #9b59f0',color:'#fff',boxShadow:'0 0 10px rgba(155,89,240,0.3)'}:{border:'2px solid rgba(155,89,240,0.35)',background:'rgba(155,89,240,0.07)'}) }}>
            {sp ? null : rev ? ch : <span style={{ color:'rgba(155,89,240,0.5)',fontSize:15,animation:'blinkQ 1.5s ease-in-out infinite' }}>?</span>}
          </div>
        );
      })}
      <style>{`@keyframes blinkQ{0%,100%{opacity:.4}50%{opacity:1}}`}</style>
    </div>
  );
}
