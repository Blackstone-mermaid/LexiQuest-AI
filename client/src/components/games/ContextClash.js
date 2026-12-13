import React, { useState, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, ScoreRow, Btn } from '../Modal';

const FALLBACK = [
  { sentence:'He was a <b>bright</b> student.', word:'bright', correct:1, options:['Shining with light','Highly intelligent','Full of happiness','Very colorful'], funny:{ 0:'He glowed so intensely the teacher needed sunglasses.', 2:'He danced into class doing a little jig.', 3:'He showed up wearing a rainbow coat.' }, definition:'intelligent and quick to learn' },
  { sentence:'She gave a <b>sharp</b> reply.', word:'sharp', correct:0, options:['Quick and cutting','Visually pointed','Loud and harsh','Technically advanced'], funny:{ 1:'Her words were literally pointy and poked people.', 2:'She yelled so loud windows shattered.', 3:'She plugged herself into a computer.' }, definition:'quick and direct in response' },
  { sentence:'The president made a <b>grave</b> announcement.', word:'grave', correct:0, options:['Serious and solemn','Related to burial','Deeply musical','Visually dark'], funny:{ 1:'He announced this from a cemetery.', 2:'He announced it while playing a cello.', 3:'He turned off all the lights first.' }, definition:'serious and solemn in nature' },
];

export default function ContextClash({ open, onClose }) {
  const { addXP, addAnswer, addWin } = useStore();
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [current, setCurrent] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [selected, setSelected] = useState(null);
  const [funny, setFunny] = useState('');
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [showNext, setShowNext] = useState(false);

  async function startGame() { setStarted(true); setRound(0); setScore(0); setStreak(0); await loadRound(0); }

  async function loadRound(r) {
    if (r >= 5) { handleClose(score, true); return; }
    setAnswered(false); setSelected(null); setFunny(''); setFb({ msg:'',type:'' }); setShowNext(false);
    setLoading(true);
    try {
      const data = await callAI('Generate a Context Clash vocabulary question. A sentence with an ambiguous or polysemous highlighted word. Return JSON: {"sentence":"He was a <b>bright</b> student.","word":"bright","correct_index":1,"options":["Shining with light","Highly intelligent","Full of happiness","Very colorful"],"funny_sentences":{"0":"He glowed so intensely the teacher needed sunglasses.","2":"He danced into class doing a little jig."},"definition":"intelligent and quick to learn"}');
      if (data.sentence && data.options?.length === 4) { setCurrent(data); }
      else throw new Error('fallback');
    } catch { setCurrent(FALLBACK[r % FALLBACK.length]); }
    setLoading(false);
  }

  function pick(i) {
    if (answered || !current) return;
    setAnswered(true); setSelected(i); addAnswer(i === current.correct_index);
    if (i === current.correct_index) {
      const gain = 80 + streak * 10; const newScore = score + gain; setScore(newScore); setStreak(s => s + 1);
      addXP(gain); setFb({ msg: `✓ Correct! +${gain} XP (${streak + 1}x streak)`, type: 'ok' });
    } else {
      setStreak(0);
      const funnyText = current.funny_sentences?.[String(i)] || current.funny?.[i];
      if (funnyText) setFunny(`If that were true: "${funnyText}"`);
      setFb({ msg: `Wrong! The correct answer was: "${current.options[current.correct_index]}"`, type: 'err' });
    }
    setShowNext(true);
  }

  function nextRound() { const r = round + 1; setRound(r); loadRound(r); }

  function handleClose(finalScore, fin) {
    if (fin && finalScore > 0) addWin();
    setStarted(false); setRound(0); setScore(0); setStreak(0); setCurrent(null); setAnswered(false); setFunny(''); setFb({ msg:'',type:'' });
    onClose(finalScore || score, 'context');
  }

  const labels = ['A', 'B', 'C', 'D'];

  return (
    <Modal open={open} onClose={() => handleClose()} title="CONTEXT CLASH" sub="PICK THE CORRECT MEANING">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>A sentence highlights a word. Pick the correct meaning from 4 options. Pick wrong? The AI shows a hilarious alternate sentence using your wrong answer — making mistakes unforgettable!</p>
          <Btn onClick={startGame} variant="primary" full>▶ START CLASH</Btn>
        </div>
      ) : (
        <>
          <ScoreRow items={[{ val: score, key: 'SCORE' }, { val: `${round + 1}/5`, key: 'ROUND' }, { val: streak, key: 'STREAK' }]} />
          {loading ? <><AIThinking /><p style={{ textAlign:'center',fontSize:10,color:'#7a6a99',fontFamily:"'Share Tech Mono'" }}>LEXI AI GENERATING...</p></> : current && (
            <>
              <div style={{ textAlign:'center',padding:18,background:'rgba(249,115,22,0.07)',border:'1px solid rgba(249,115,22,0.2)',borderRadius:12,margin:'14px 0',fontFamily:"'Cinzel',serif",fontWeight:600,fontSize:15,lineHeight:1.8 }}
                dangerouslySetInnerHTML={{ __html: current.sentence?.replace(/<b>/g, '<span style="color:#f5c842;border-bottom:2px solid #f5c842">').replace(/<\/b>/g, '</span>') }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '16px 0' }}>
                {current.options?.map((opt, i) => {
                  const isCorrect = i === current.correct_index;
                  const isSelected = i === selected;
                  const bg = answered ? (isCorrect ? 'rgba(95,244,176,0.15)' : isSelected ? 'rgba(255,77,109,0.15)' : 'rgba(255,255,255,0.03)') : 'rgba(255,255,255,0.04)';
                  const border = answered ? (isCorrect ? '#5ff4b0' : isSelected ? '#ff4d6d' : 'rgba(160,100,255,0.22)') : 'rgba(160,100,255,0.22)';
                  return (
                    <div key={i} onClick={() => pick(i)} style={{ padding:'12px 16px',borderRadius:10,background:bg,border:`2px solid ${border}`,cursor:answered?'default':'pointer',display:'flex',alignItems:'center',gap:12,fontSize:13,fontWeight:600,transition:'all .2s',color:answered&&isCorrect?'#5ff4b0':answered&&isSelected?'#ff4d6d':'#e8deff' }}>
                      <div style={{ width:26,height:26,borderRadius:7,background:'rgba(255,255,255,0.08)',border:'1px solid rgba(160,100,255,0.22)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Cinzel',serif",fontSize:11,fontWeight:700,flexShrink:0 }}>{labels[i]}</div>
                      {opt}
                    </div>
                  );
                })}
              </div>
              {funny && <div style={{ background:'rgba(249,115,22,0.1)',border:'1px solid rgba(249,115,22,0.3)',borderRadius:10,padding:'12px 14px',fontSize:12,color:'#fb923c',fontStyle:'italic' }}>{funny}</div>}
            </>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
          {showNext && <Btn onClick={nextRound} variant="ghost" full style={{ marginTop: 10 }}>{round < 4 ? 'NEXT ROUND →' : 'FINISH'}</Btn>}
        </>
      )}
    </Modal>
  );
}
