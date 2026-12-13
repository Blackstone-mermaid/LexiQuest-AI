import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, ScoreRow, Btn } from '../Modal';
import { TimerDisplay } from './GameBase';

const BASES = ['Act','Create','Form','Break','Move','Build','Trust','Know','Love','Work','Play','Think','Change','Lead','Grow'];

export default function WordMorph({ open, onClose }) {
  const { addXP, addAnswer, addWin, addToVault } = useStore();
  const [base, setBase] = useState('');
  const [found, setFound] = useState([]);
  const [time, setTime] = useState(90);
  const [xp, setXp] = useState(0);
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [active, setActive] = useState(false);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  async function startGame() {
    setStarted(true); setFound([]); setXp(0); setTime(90); setFb({ msg:'',type:'' }); setActive(false);
    setLoading(true);
    const data = await callAI('Pick a common English base word with rich morphological family (many forms). Return JSON: {"base":"Act"}');
    const b = data.base || BASES[Math.floor(Math.random() * BASES.length)];
    setBase(b.charAt(0).toUpperCase() + b.slice(1).toLowerCase());
    setLoading(false); setActive(true);
    setTimeout(() => inputRef.current?.focus(), 100);
    timerRef.current = setInterval(() => {
      setTime(t => { if (t <= 1) { clearInterval(timerRef.current); setActive(false); return 0; } return t - 1; });
    }, 1000);
  }

  useEffect(() => { if (!active && started && time === 0) { if (found.length >= 3) addWin(); setTimeout(() => handleClose(), 1200); } }, [active, time]);
  useEffect(() => { return () => clearInterval(timerRef.current); }, []);

  async function submit() {
    const val = inputRef.current?.value.trim().toLowerCase();
    if (!val || !active) return;
    inputRef.current.value = '';
    if (found.find(f => f.word === val)) { setFb({ msg: 'Already found!', type: 'info' }); return; }
    setLoading(true);
    const data = await callAI(`Base word: "${base}". Submitted: "${val}". Is "${val}" a valid morphological form of "${base}" (using prefix/suffix/word family)? Return JSON: {"valid":true,"form_type":"suffix","explanation":"max 8 words"}`);
    setLoading(false); addAnswer(!!data.valid);
    if (data.valid) {
      setFound(p => [...p, { word: val, formType: data.form_type }]);
      setXp(p => p + 40); addXP(40);
      addToVault(val, `Morphological form of ${base}`);
      setFb({ msg: `✓ Valid form! ${data.explanation || ''} +40 XP`, type: 'ok' });
    } else {
      setFb({ msg: `Not a word form of "${base}". ${data.explanation || ''}`, type: 'err' });
    }
  }

  function handleClose() {
    clearInterval(timerRef.current);
    setStarted(false); setBase(''); setFound([]); setXp(0); setActive(false);
    onClose(xp, 'morph');
  }

  return (
    <Modal open={open} onClose={handleClose} title="WORD MORPH" sub="TRANSFORM THE BASE WORD">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>Start with a base word and find all its morphological forms using prefixes and suffixes. Example: ACT → actor, action, active, activity, activate, inactive...</p>
          <Btn onClick={startGame} variant="primary" full>▶ START MORPHING</Btn>
        </div>
      ) : (
        <>
          <div style={{ textAlign:'center',fontFamily:"'Cinzel Decorative',serif",fontSize:28,color:'#f5c842',margin:'10px 0',textShadow:'0 0 18px rgba(245,200,66,0.5)' }}>{base.toUpperCase()}</div>
          <TimerDisplay time={time} color={time <= 15 ? '#ff4d6d' : '#f5c842'} />
          <p style={{ textAlign:'center',fontSize:11,color:'#7a6a99',fontFamily:"'Share Tech Mono'",marginBottom:10 }}>Find word forms using prefixes & suffixes (actor, action, active...)</p>
          <ScoreRow items={[{ val: found.length, key: 'FORMS FOUND' }, { val: xp, key: 'XP EARNED' }]} />
          <div style={{ display:'flex',flexWrap:'wrap',gap:8,margin:'14px 0',minHeight:40 }}>
            {found.map((f, i) => (
              <div key={i} style={{ padding:'8px 14px',borderRadius:8,fontFamily:"'Share Tech Mono',monospace",fontSize:13,background:'rgba(245,200,66,0.08)',border:'1px solid rgba(255,200,50,0.35)',color:'#f5c842' }}>
                {f.word}<span style={{ fontSize:9,marginLeft:4,color:'#c8952a' }}>{f.formType}</span>
              </div>
            ))}
          </div>
          {loading ? <AIThinking /> : (
            <div style={{ display:'flex',gap:8 }}>
              <input ref={inputRef} disabled={!active} style={{ flex:1,background:'rgba(255,255,255,0.04)',border:'1px solid rgba(160,100,255,0.22)',borderRadius:10,padding:'12px 16px',fontFamily:"'Cinzel',serif",fontSize:14,color:'#e8deff',outline:'none',letterSpacing:'.08em' }} placeholder="Enter a word form..." onKeyDown={e => e.key === 'Enter' && submit()} />
              <Btn onClick={submit} variant="gold">MORPH</Btn>
            </div>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
        </>
      )}
    </Modal>
  );
}
