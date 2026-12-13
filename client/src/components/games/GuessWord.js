import React, { useState, useRef } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, ScoreRow, Btn } from '../Modal';
import { AnswerChip, WordBoxes } from './GameBase';

const FALLBACK = [
  { word:'RESILIENT', clue:'Able to recover quickly from difficulties', hints:['9 letters','Think of rubber bands','Opposite of fragile'], category:'Character', definition:'Able to withstand or recover quickly from difficulties' },
  { word:'EPHEMERAL', clue:'Lasting for a very short time', hints:['9 letters','Like morning dew','Opposite of permanent'], category:'Time', definition:'Lasting for a very short time; transitory' },
  { word:'MELLIFLUOUS', clue:'Sweet or musical, pleasant to hear', hints:['11 letters','Relates to sound','Think of honey'], category:'Sound', definition:'Sweet or musical; pleasant to hear' },
];

export default function GuessWord({ open, onClose }) {
  const { addXP, addAnswer, addWin, addToVault } = useStore();
  const [word, setWord] = useState('');
  const [revealed, setRevealed] = useState([]);
  const [clue, setClue] = useState('');
  const [hints, setHints] = useState([]);
  const [usedHints, setUsedHints] = useState([]);
  const [lives, setLives] = useState(5);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const inputRef = useRef(null);

  async function startGame() {
    setStarted(true); setLoading(true); setFb({ msg: '', type: '' });
    setUsedHints([]); setLives(5);
    const data = await callAI(`Generate a vocabulary guess-the-word challenge with an 8-12 letter English word. Return JSON: {"word":"RESILIENT","clue":"Able to recover quickly from difficulties","hints":["9 letters","Think of rubber bands","Opposite of fragile"],"category":"Character Traits","definition":"able to withstand difficulties"}`);
    const fallback = FALLBACK[(round - 1) % FALLBACK.length];
    const w = (data.word || fallback.word).toUpperCase();
    const h = data.hints || fallback.hints;
    setWord(w); setHints(h);
    setRevealed(w.split('').map(c => c === ' '));
    setClue(`"${data.clue || fallback.clue}" — Category: ${data.category || fallback.category}`);
    if (data.word) addToVault(data.word, data.definition || data.clue || 'vocabulary word');
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  function revealHint(i) {
    if (usedHints.includes(i)) return;
    setUsedHints(p => [...p, i]);
    const unrevealed = word.split('').map((c, idx) => idx).filter(idx => !revealed[idx] && word[idx] !== ' ');
    if (unrevealed.length > 0) {
      const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      setRevealed(p => { const n = [...p]; n[idx] = true; return n; });
    }
  }

  async function submitGuess() {
    const val = inputRef.current?.value.trim().toUpperCase();
    if (!val || !word) return;
    inputRef.current.value = '';
    setFb({ msg: '', type: '' });

    if (val.length === 1) {
      let found = false;
      const newRev = [...revealed];
      word.split('').forEach((ch, i) => { if (ch === val && !newRev[i]) { newRev[i] = true; found = true; } });
      setRevealed(newRev); addAnswer(found);
      if (found) { setFb({ msg: 'Letter found!', type: 'ok' }); }
      else {
        const newLives = lives - 1; setLives(newLives);
        setFb({ msg: `"${val}" not in word. ${newLives} lives remaining.`, type: 'err' });
        if (newLives <= 0) { endRound(false, newRev); return; }
      }
      if (word.split('').every((ch, i) => ch === ' ' || newRev[i])) endRound(true, newRev);
      return;
    }

    if (val === word) { setRevealed(word.split('').map(() => true)); endRound(true, word.split('').map(() => true)); return; }

    setLoading(true);
    const data = await callAI(`Hidden word: "${word}". Player guessed: "${val}". Semantically close? Return JSON: {"close":true,"hint":"max 8 words"}`);
    setLoading(false); addAnswer(!!data.close);
    if (data.close) setFb({ msg: `Very close! ${data.hint || 'Think more carefully.'}`, type: 'info' });
    else {
      const newLives = lives - 1; setLives(newLives);
      setFb({ msg: `Not quite. ${data.hint || 'Try again.'} (${newLives} lives)`, type: 'err' });
      if (newLives <= 0) endRound(false, revealed);
    }
  }

  function endRound(won, finalRev) {
    setRevealed(finalRev || word.split('').map(() => true));
    if (won) {
      const xp = 100 + lives * 20; setScore(p => p + xp); addXP(xp); addWin();
      setFb({ msg: `Correct! "${word}" +${xp} XP`, type: 'ok' });
      setTimeout(() => { if (round < 3) { setRound(r => r + 1); startGame(); } else handleClose(score + xp); }, 2000);
    } else {
      setFb({ msg: `Game Over! The word was "${word}"`, type: 'err' });
      setTimeout(() => handleClose(score), 2200);
    }
  }

  function handleClose(finalScore) {
    setStarted(false); setWord(''); setRound(1); setScore(0); setFb({ msg: '', type: '' });
    onClose(finalScore || 0, 'guess');
  }

  return (
    <Modal open={open} onClose={() => handleClose(score)} title="GUESS THE WORD" sub="DECODE THE HIDDEN WORD">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>AI generates a hidden word. Use letter guesses, hints, or type the full word. AI validates near-synonyms too.</p>
          <Btn onClick={startGame} variant="primary" full>▶ START ROUND 1</Btn>
        </div>
      ) : (
        <>
          <ScoreRow items={[{ val: score, key: 'SCORE' }, { val: lives, key: 'LIVES' }, { val: `${round}/3`, key: 'ROUND' }]} />
          {loading ? <><AIThinking /><p style={{ textAlign: 'center', fontSize: 10, color: '#7a6a99', fontFamily: "'Share Tech Mono'" }}>LEXI AI PROCESSING...</p></> : (
            <>
              <div style={{ textAlign: 'center', fontSize: 12, color: '#7a6a99', fontFamily: "'Share Tech Mono'", padding: 10, background: 'rgba(155,89,240,0.07)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 8, marginBottom: 4, minHeight: 40 }}>{clue}</div>
              <WordBoxes word={word} revealed={revealed} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
                {hints.map((h, i) => (
                  <button key={i} onClick={() => revealHint(i)} style={{ padding: '6px 14px', borderRadius: 8, fontSize: 11, fontFamily: "'Cinzel',serif", background: usedHints.includes(i) ? 'rgba(245,200,66,0.1)' : 'rgba(255,255,255,0.04)', border: `1px solid ${usedHints.includes(i) ? 'rgba(255,200,50,0.35)' : 'rgba(160,100,255,0.22)'}`, color: usedHints.includes(i) ? '#f5c842' : '#7a6a99', cursor: 'pointer' }}>
                    {usedHints.includes(i) ? h : `Hint ${i + 1}`}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input ref={inputRef} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Cinzel',serif", fontSize: 14, color: '#e8deff', outline: 'none', letterSpacing: '.08em' }} placeholder="Type a letter or full word..." onKeyDown={e => e.key === 'Enter' && submitGuess()} />
                <Btn onClick={submitGuess} variant="primary">GUESS</Btn>
              </div>
            </>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
        </>
      )}
    </Modal>
  );
}
