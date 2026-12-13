import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { callAI } from '../../hooks/useAI';
import Modal, { AIThinking, FeedbackBox, ScoreRow, Btn } from '../Modal';

const FALLBACK = [
  { s: 'Despite many setbacks, she remained ______ and never gave up.', acc: ['resilient','determined','persistent','steadfast'], cat: 'Character' },
  { s: 'The concert hall was filled with her ______ singing voice.', acc: ['mellifluous','melodious','harmonious','euphonious'], cat: 'Aesthetics' },
  { s: 'His ______ behavior toward the manager irritated his colleagues.', acc: ['sycophantic','obsequious','fawning','servile'], cat: 'Behavior' },
  { s: 'The spring flowers are ______, blooming for only a few days.', acc: ['ephemeral','fleeting','transient','transitory'], cat: 'Time' },
  { s: 'The cave system was so ______ that explorers needed GPS to navigate.', acc: ['labyrinthine','complex','intricate','convoluted'], cat: 'Complexity' },
];

export default function FillBlank({ open, onClose }) {
  const { addXP, addAnswer, addWin } = useStore();
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [sentence, setSentence] = useState('');
  const [accepted, setAccepted] = useState([]);
  const [cat, setCat] = useState('');
  const [fb, setFb] = useState({ msg: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const inputRef = useRef(null);

  async function startGame() { setStarted(true); setRound(0); setScore(0); setFb({ msg:'',type:'' }); setShowNext(false); await loadRound(0); }

  async function loadRound(r) {
    if (r >= 5) { handleClose(score, true); return; }
    setFb({ msg:'',type:'' }); setShowNext(false);
    if (inputRef.current) inputRef.current.value = '';
    setLoading(true);
    try {
      const data = await callAI('Generate a fill-in-the-blank sentence using a challenging English vocabulary word. Return JSON: {"sentence":"Despite facing hardships, the warrior remained ______ in resolve.","word":"stalwart","accepted":["stalwart","resolute","steadfast","unyielding"],"category":"Character","definition":"loyal and hardworking"}');
      if (data.sentence && data.accepted?.length) {
        setAccepted(data.accepted.map(w => w.toLowerCase()));
        setSentence(data.sentence); setCat(data.category || 'Vocabulary');
      } else throw new Error('fallback');
    } catch {
      const src = FALLBACK[r % FALLBACK.length];
      setAccepted(src.acc); setSentence(src.s); setCat(src.cat);
    }
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  async function submit() {
    const val = inputRef.current?.value.trim().toLowerCase();
    if (!val) return;
    if (accepted.includes(val)) {
      setFb({ msg: `✓ Correct! "${val}" fits perfectly. +80 XP`, type: 'ok' });
      const newScore = score + 80; setScore(newScore); addXP(80); addAnswer(true); setShowNext(true); return;
    }
    setLoading(true);
    const data = await callAI(`Sentence: "${sentence}". Answer: "${val}". Known correct: ${JSON.stringify(accepted)}. Valid for the blank? Return JSON: {"valid":true,"explanation":"max 10 words"}`);
    setLoading(false); addAnswer(!!data.valid);
    if (data.valid) {
      setFb({ msg: `✓ Correct! ${data.explanation || ''} +80 XP`, type: 'ok' });
      const newScore = score + 80; setScore(newScore); addXP(80); setShowNext(true);
    } else setFb({ msg: `Not quite. ${data.explanation || 'Try a different word.'}`, type: 'err' });
  }

  function nextRound() { const r = round + 1; setRound(r); loadRound(r); }

  function handleClose(finalScore, finished) {
    if (finished && finalScore > 0) addWin();
    setStarted(false); setRound(0); setScore(0); setSentence(''); setFb({ msg:'',type:'' }); setShowNext(false);
    onClose(finalScore || score, 'fillblank');
  }

  const displaySentence = sentence.replace('______', '______');

  return (
    <Modal open={open} onClose={() => handleClose()} title="FILL THE BLANK" sub="COMPLETE THE SENTENCE WITH THE RIGHT WORD">
      {!started ? (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#7a6a99', fontSize: 13, lineHeight: 1.7, marginBottom: 24 }}>AI generates sentences with missing vocabulary words. Multiple correct answers accepted — AI validates any semantically valid response.</p>
          <Btn onClick={startGame} variant="primary" full>▶ START CHALLENGE</Btn>
        </div>
      ) : (
        <>
          <ScoreRow items={[{ val: score, key: 'SCORE' }, { val: `${round + 1}/5`, key: 'ROUND' }]} />
          {loading ? <><AIThinking /><p style={{ textAlign:'center',fontSize:10,color:'#7a6a99',fontFamily:"'Share Tech Mono'" }}>LEXI AI GENERATING...</p></> : (
            <>
              <div style={{ textAlign: 'center', padding: 20, background: 'rgba(155,89,240,0.07)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 12, margin: '14px 0', minHeight: 80, fontFamily: "'Cinzel',serif", fontWeight: 600, fontSize: 15, lineHeight: 1.8 }}>
                {sentence.split('______').map((part, i, arr) => (
                  <span key={i}>{part}{i < arr.length - 1 && <span style={{ color: '#f5c842', borderBottom: '2px solid #f5c842', padding: '0 10px', fontStyle: 'italic' }}>______</span>}</span>
                ))}
              </div>
              <p style={{ textAlign: 'center', fontSize: 10, color: '#7a6a99', fontFamily: "'Share Tech Mono'", marginBottom: 12 }}>Category: {cat}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input ref={inputRef} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Cinzel',serif", fontSize: 14, color: '#e8deff', outline: 'none', letterSpacing: '.08em' }} placeholder="Type the missing word..." onKeyDown={e => e.key === 'Enter' && !showNext && submit()} />
                {!showNext && <Btn onClick={submit} variant="primary">SUBMIT</Btn>}
              </div>
            </>
          )}
          <FeedbackBox msg={fb.msg} type={fb.type} />
          {showNext && (
            <Btn onClick={nextRound} variant="ghost" full style={{ marginTop: 10 }}>
              {round < 4 ? 'NEXT ROUND →' : 'FINISH'}
            </Btn>
          )}
        </>
      )}
    </Modal>
  );
}
