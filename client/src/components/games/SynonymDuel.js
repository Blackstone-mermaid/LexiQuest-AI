import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, ScoreRow, Btn } from '../Modal';
import { AnswerChip, TimerDisplay } from './GameBase';

const WORDS = ['Happy','Brave','Intelligent','Sad','Fast','Calm','Angry','Beautiful','Strong','Wise','Ancient','Silent','Vast','Gentle','Fierce'];

export default function SynonymDuel({ open, onClose }) {
  const { addXP, addAnswer, addWin, addToVault } = useStore();
  const [word, setWord] = useState('');
  const [found, setFound] = useState([]);
  const [time, setTime] = useState(60);
  const [xp, setXp] = useState(0);
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  async function startGame() {
    setStarted(true); setFound([]); setXp(0); setTime(60); setFb({ msg: '', type: '' }); setFinished(false);
    setLoading(true);
    const data = await callAI('Pick a common adjective for a synonym game. Return JSON: {"word":"Happy"}');
    const w = (data.word || WORDS[Math.floor(Math.random() * WORDS.length)]);
    setWord(w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
    timerRef.current = setInterval(() => {
      setTime(t => { if (t <= 1) { clearInterval(timerRef.current); endGame(); return 0; } return t - 1; });
    }, 1000);
  }

  function endGame() {
    setFinished(true);
    clearInterval(timerRef.current);
  }

  useEffect(() => {
    if (finished && found.length > 0) { addWin(); }
    if (finished) { setTimeout(() => handleClose(), 1500); }
  }, [finished]);

  useEffect(() => { return () => clearInterval(timerRef.current); }, []);

  async function submit() {
    const val = inputRef.current?.value.trim().toLowerCase();
    if (!val || finished) return;
    inputRef.current.value = '';
    if (found.find(f => f.word === val)) { setFb({ msg: 'Already found!', type: 'info' }); return; }
    setLoading(true);
    const data = await callAI(`Target: "${word}". Word: "${val}". Valid synonym? Return JSON: {"valid":true,"rarity":"common","reason":"max 8 words"}`);
    setLoading(false); addAnswer(!!data.valid);
    if (data.valid) {
      const gain = data.rarity === 'rare' ? 60 : data.rarity === 'uncommon' ? 40 : 20;
      setFound(p => [...p, { word: val, valid: true, xp: gain, rarity: data.rarity }]);
      setXp(p => p + gain); addXP(gain);
      addToVault(val, `Synonym of ${word}`);
      setFb({ msg: `Valid! ${data.reason || ''} +${gain} XP${data.rarity !== 'common' ? ` (${data.rarity?.toUpperCase()})` : ''}`, type: 'ok' });
    } else {
      setFound(p => [...p, { word: val, valid: false, reason: data.reason }]);
      setFb({ msg: `Not a synonym. ${data.reason || ''}`, type: 'err' });
    }
  }

  function handleClose() {
    clearInterval(timerRef.current);
    setStarted(false); setWord(''); setFound([]); setXp(0); setTime(60); setFb({ msg: '', type: '' }); setFinished(false);
    onClose(xp, 'synonym');
  }

  return (
    <Modal open={open} onClose={handleClose} title="SYNONYM DUEL" sub="FIND ALL SYNONYMS FOR THE TARGET WORD">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>Find as many synonyms as you can in 60 seconds. Rare synonyms earn bonus XP multipliers!</p>
          <Btn onClick={startGame} variant="primary" full>▶ START DUEL</Btn>
        </div>
      ) : (
        <>
          <div style={{ textAlign: 'center', fontFamily: "'Cinzel Decorative',serif", fontSize: 26, color: '#b97dff', margin: '10px 0', textShadow: '0 0 18px rgba(155,89,240,0.5)' }}>{word.toUpperCase()}</div>
          <TimerDisplay time={time} color={time <= 10 ? '#ff4d6d' : '#b97dff'} />
          <ScoreRow items={[{ val: found.filter(f => f.valid).length, key: 'FOUND' }, { val: xp, key: 'XP EARNED' }]} />
          <div style={{ maxHeight: 180, overflowY: 'auto', marginBottom: 8 }}>
            {found.map((f, i) => <AnswerChip key={i} word={f.word} valid={f.valid} extra={f.valid ? `+${f.xp} XP${f.rarity !== 'common' ? ` ★` : ''}` : f.reason} />)}
          </div>
          {loading ? <AIThinking /> : (
            <div style={{ display: 'flex', gap: 8 }}>
              <input ref={inputRef} disabled={finished} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Cinzel',serif", fontSize: 14, color: '#e8deff', outline: 'none', letterSpacing: '.08em' }} placeholder="Enter a synonym..." onKeyDown={e => e.key === 'Enter' && submit()} />
              <Btn onClick={submit} variant="primary">DUEL</Btn>
            </div>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
        </>
      )}
    </Modal>
  );
}
