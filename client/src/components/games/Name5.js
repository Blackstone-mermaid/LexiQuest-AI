import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, Btn } from '../Modal';
import { AnswerChip, TimerDisplay } from './GameBase';

export default function Name5({ open, onClose }) {
  const { addXP, addAnswer, addWin, addToVault } = useStore();
  const [theme, setTheme] = useState('');
  const [entries, setEntries] = useState([]);
  const [time, setTime] = useState(45);
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  async function startGame() {
    setStarted(true); setEntries([]); setTime(45); setFb({ msg: '', type: '' }); setFinished(false);
    setLoading(true);
    const data = await callAI('Pick a concrete theme for a vocabulary game. Return JSON: {"theme":"SPACE"}');
    setTheme((data.theme || 'NATURE').toUpperCase());
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
    timerRef.current = setInterval(() => {
      setTime(t => { if (t <= 1) { clearInterval(timerRef.current); setFinished(true); return 0; } return t - 1; });
    }, 1000);
  }

  useEffect(() => { if (finished) { const valid = entries.filter(e => e.valid).length; if (valid >= 3) addWin(); setTimeout(() => handleClose(), 1200); } }, [finished]);
  useEffect(() => { return () => clearInterval(timerRef.current); }, []);

  async function submit() {
    const val = inputRef.current?.value.trim();
    if (!val || finished || entries.length >= 5) return;
    if (entries.find(e => e.word.toLowerCase() === val.toLowerCase())) { inputRef.current.value = ''; setFb({ msg: 'Already submitted!', type: 'info' }); return; }
    inputRef.current.value = '';
    const tempEntry = { word: val, valid: null };
    setEntries(p => [...p, tempEntry]);
    setLoading(true);
    const data = await callAI(`Theme: "${theme}". Word: "${val}". Is it meaningfully related to the theme? Return JSON: {"valid":true,"reason":"max 6 words"}`);
    setLoading(false);
    addAnswer(!!data.valid);
    setEntries(p => p.map(e => e.word === val && e.valid === null ? { ...e, valid: !!data.valid, reason: data.reason } : e));
    if (data.valid) { addXP(30); addToVault(val, `Related to theme: ${theme}`); setFb({ msg: `+30 XP — ${data.reason || 'Valid!'}`, type: 'ok' }); }
    else setFb({ msg: data.reason || 'Not related to theme.', type: 'err' });
    if (entries.length + 1 >= 5) { clearInterval(timerRef.current); setFinished(true); }
  }

  function handleClose() {
    clearInterval(timerRef.current);
    const score = entries.filter(e => e.valid).length * 50;
    setStarted(false); setTheme(''); setEntries([]); setTime(45); setFb({ msg:'',type:'' }); setFinished(false);
    onClose(score, 'name5');
  }

  return (
    <Modal open={open} onClose={handleClose} title="NAME 5 WORDS" sub="TYPE 5 WORDS RELATED TO THE THEME">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>AI picks a theme. Name 5 related words before the 45-second countdown ends. AI validates semantic relevance, not just exact matches.</p>
          <Btn onClick={startGame} variant="primary" full>▶ START CHALLENGE</Btn>
        </div>
      ) : (
        <>
          <div style={{ textAlign: 'center', fontFamily: "'Cinzel Decorative',serif", fontSize: 22, color: '#f5c842', margin: '10px 0', textShadow: '0 0 18px rgba(245,200,66,0.5)' }}>{theme}</div>
          <TimerDisplay time={time} color={time <= 10 ? '#ff4d6d' : '#f5c842'} />
          <div style={{ marginBottom: 8 }}>
            {entries.map((e, i) => (
              <div key={i}>
                {e.valid === null ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 9, border: '1px solid rgba(160,100,255,0.22)', background: 'rgba(255,255,255,0.03)', fontFamily: "'Share Tech Mono',monospace", fontSize: 13, marginBottom: 6 }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', border: '1px solid rgba(160,100,255,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>?</div>
                    {e.word}
                  </div>
                ) : <AnswerChip key={i} word={e.word} valid={e.valid} extra={e.valid ? '+30 XP' : e.reason} />}
              </div>
            ))}
          </div>
          <div style={{ color: '#7a6a99', fontSize: 11, fontFamily: "'Share Tech Mono'", textAlign: 'center', marginBottom: 8 }}>{entries.length}/5 words submitted</div>
          {loading ? <AIThinking /> : entries.length < 5 && !finished && (
            <div style={{ display: 'flex', gap: 8 }}>
              <input ref={inputRef} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Cinzel',serif", fontSize: 14, color: '#e8deff', outline: 'none', letterSpacing: '.08em' }} placeholder="Enter a word..." onKeyDown={e => e.key === 'Enter' && submit()} />
              <Btn onClick={submit} variant="primary">ADD</Btn>
            </div>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
        </>
      )}
    </Modal>
  );
}
