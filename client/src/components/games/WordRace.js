import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, ScoreRow, Btn } from '../Modal';
import { AnswerChip, TimerDisplay } from './GameBase';

const PROMPTS = ['Ocean','Forest','City','Music','War','Journey','Fire','Mind','Dream','Time','Winter','Technology','Space','Food','Art'];

export default function WordRace({ open, onClose }) {
  const { addXP, addAnswer, addWin, addToVault } = useStore();
  const [prompt, setPrompt] = useState('');
  const [found, setFound] = useState([]);
  const [time, setTime] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [xp, setXp] = useState(0);
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [active, setActive] = useState(false);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  async function startGame() {
    setStarted(true); setFound([]); setScore(0); setCombo(1); setXp(0); setTime(60); setFb({ msg:'',type:'' }); setActive(false);
    setLoading(true);
    const data = await callAI('Pick a single concrete word as word association theme. Return JSON: {"prompt":"Ocean"}');
    setPrompt((data.prompt || PROMPTS[Math.floor(Math.random() * PROMPTS.length)]).toUpperCase());
    setLoading(false); setActive(true);
    setTimeout(() => inputRef.current?.focus(), 100);
    timerRef.current = setInterval(() => {
      setTime(t => { if (t <= 1) { clearInterval(timerRef.current); setActive(false); return 0; } return t - 1; });
    }, 1000);
  }

  useEffect(() => { if (!active && started && time === 0) { if (score >= 5) addWin(); setTimeout(() => handleClose(), 1200); } }, [active, time]);
  useEffect(() => { return () => clearInterval(timerRef.current); }, []);

  async function submit() {
    const val = inputRef.current?.value.trim().toLowerCase();
    if (!val || !active) return;
    inputRef.current.value = '';
    if (found.find(f => f.word === val)) { setFb({ msg: 'Already used!', type: 'info' }); return; }
    setLoading(true);
    const data = await callAI(`Theme: "${prompt}". Word: "${val}". Is it associated with the theme? Return JSON: {"valid":true}`);
    setLoading(false); addAnswer(!!data.valid);
    if (data.valid) {
      const newCombo = Math.min(combo + 1, 8);
      const gain = 10 * newCombo;
      setFound(p => [...p, { word: val, valid: true, xp: gain, combo: newCombo }]);
      setScore(p => p + 1); setCombo(newCombo); setXp(p => p + gain);
      addXP(gain); addToVault(val, `Associated with ${prompt}`);
      setFb({ msg: `+${gain} XP${newCombo >= 5 ? ` 🔥 ${newCombo}x COMBO!` : ''}`, type: 'ok' });
    } else {
      setCombo(1);
      setFound(p => [...p, { word: val, valid: false }]);
      setFb({ msg: 'Not related! Combo reset.', type: 'err' });
    }
  }

  function handleClose() {
    clearInterval(timerRef.current);
    setStarted(false); setPrompt(''); setFound([]); setScore(0); setCombo(1); setXp(0); setActive(false);
    onClose(xp, 'race');
  }

  return (
    <Modal open={open} onClose={handleClose} title="WORD ASSOCIATION RACE" sub="TYPE RELATED WORDS AS FAST AS YOU CAN">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>AI picks a prompt. Type as many associated words as possible in 60 seconds. Build consecutive correct answers to multiply your XP up to 8x!</p>
          <Btn onClick={startGame} variant="primary" full>▶ START RACE</Btn>
        </div>
      ) : (
        <>
          <div style={{ textAlign: 'center', fontFamily: "'Cinzel Decorative',serif", fontSize: 24, color: '#f5c842', margin: '10px 0', textShadow: '0 0 18px rgba(245,200,66,0.5)' }}>{prompt}</div>
          <TimerDisplay time={time} color={time <= 10 ? '#ff4d6d' : '#f5c842'} />
          <ScoreRow items={[{ val: score, key: 'WORDS' }, { val: `${combo}x`, key: 'COMBO' }, { val: xp, key: 'XP' }]} />
          <div style={{ maxHeight: 140, overflowY: 'auto', marginBottom: 8 }}>
            {[...found].reverse().map((f, i) => <AnswerChip key={i} word={f.word} valid={f.valid} extra={f.valid ? `+${f.xp}` : null} />)}
          </div>
          {loading ? <AIThinking /> : (
            <div style={{ display: 'flex', gap: 8 }}>
              <input ref={inputRef} disabled={!active} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Cinzel',serif", fontSize: 14, color: '#e8deff', outline: 'none', letterSpacing: '.08em' }} placeholder="Type and press Enter fast!" onKeyDown={e => e.key === 'Enter' && submit()} />
              <Btn onClick={submit} variant="gold">GO</Btn>
            </div>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
        </>
      )}
    </Modal>
  );
}
