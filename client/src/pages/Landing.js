import React from 'react';
import { useNavigate } from 'react-router-dom';
import BgEffects from '../components/BgEffects';

const GAMES = [
  { icon: '🔍', name: 'Guess The Word', tag: 'WORD RECALL', tagColor: '#b97dff', desc: 'AI Hangman with semantic intelligence. Get clues, hints, and decode the hidden word.', example: '"Describes quick recovery from difficulty" → R E S I L I E N T', xp: '+150 XP/round' },
  { icon: '▦', name: 'Name 5 Words', tag: 'THEME MASTERY', tagColor: '#22d3ee', desc: 'AI picks a theme. Name 5 related words before the countdown ends.', example: 'Theme: OCEAN → Tide, Coral, Current, Abyss, Nautical', xp: '+50 XP per word' },
  { icon: '≡', name: 'Fill The Blank', tag: 'CONTEXT', tagColor: '#f5c842', desc: 'AI sentences with missing words. Multiple correct answers accepted.', example: '"Despite setbacks, she remained ______." → resilient / steadfast', xp: '+80 XP per answer' },
  { icon: '⇌', name: 'Synonym Duel', tag: 'SYNONYMS', tagColor: '#5ff4b0', desc: 'Find as many synonyms as you can. Rare words earn bonus XP multipliers.', example: 'HAPPY → Joyful (+20) / Elated (+40) / Beatific (+60 RARE!)', xp: '+20–60 XP (rarity)' },
  { icon: '↔', name: 'Antonym Duel', tag: 'ANTONYMS', tagColor: '#ff8fa3', desc: 'Find the opposites. Same rarity scoring — rare antonyms earn triple XP.', example: 'EXPAND → Contract / Shrink / Diminish / Condense', xp: '+20–60 XP (rarity)' },
  { icon: '»', name: 'Word Race', tag: 'SPEED', tagColor: '#b97dff', desc: 'Rapid word association with live combo multipliers up to 8x.', example: 'FIRE → Flame → Blaze → Inferno... Combo: 6x!', xp: 'Up to 8x combo' },
  { icon: '◉', name: 'Context Clash', tag: 'NEW — CONTEXT', tagColor: '#fb923c', desc: 'Pick the right word meaning. Wrong picks get a funny alternate sentence that makes mistakes memorable.', example: '"He was a bright student." → Shining / Intelligent ✓ / Cheerful', xp: '+100 XP' },
  { icon: '✏', name: 'Word Morph', tag: 'NEW — MORPHOLOGY', tagColor: '#f5c842', desc: 'Transform a base word into all its forms using prefixes and suffixes.', example: 'ACT → actor → action → active → activity → activate', xp: '+40 XP per form' },
];

const STEPS = [
  { n: '1', t: 'Create Profile', d: 'Choose a hero name and avatar. Your identity in the LexiQuest world.' },
  { n: '2', t: 'AI Placement', d: 'A short AI challenge determines your starting vocabulary level and rank.' },
  { n: '3', t: 'Enter the Arena', d: 'Dashboard shows level, XP, streak, daily challenges, and vocabulary.' },
  { n: '4', t: 'Battle & Level Up', d: 'Complete challenges, earn XP, unlock achievements, climb leaderboards.' },
  { n: '5', t: 'Challenge Friends', d: 'Create a multiplayer room and compete in real-time word battles.' },
  { n: '6', t: 'Become Legend', d: 'Reach Vocabulary Legend status and earn the rarest achievements.' },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <BgEffects />
      <div style={{ position: 'relative', zIndex: 2 }}>

        {/* NAV */}
        <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '14px 40px', display: 'flex', alignItems: 'center', gap: 20, background: 'rgba(8,5,18,0.85)', borderBottom: '1px solid rgba(160,100,255,0.22)', backdropFilter: 'blur(20px)' }}>
          <span style={{ fontFamily: "'Cinzel Decorative',serif", fontWeight: 900, fontSize: 18, color: '#b97dff', letterSpacing: '.1em' }}>Lexi<span style={{ color: '#f5c842' }}>Quest</span></span>
          <div style={{ display: 'flex', gap: 24, marginLeft: 'auto', alignItems: 'center' }}>
            {['#games', '#how', '#multiplayer'].map((href, i) => (
              <a key={href} href={href} style={{ fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 600, color: '#7a6a99', textDecoration: 'none', letterSpacing: '.12em' }}>{['Games', 'How It Works', 'Multiplayer'][i]}</a>
            ))}
            <button onClick={() => navigate('/auth')} style={{ background: 'linear-gradient(135deg,#5b21b6,#9b59f0)', border: '1px solid rgba(185,125,255,0.4)', color: 'white', padding: '7px 18px', borderRadius: 8, fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, cursor: 'pointer', letterSpacing: '.1em' }}>Sign In</button>
            <button onClick={() => navigate('/auth?tab=signup')} style={{ background: 'linear-gradient(135deg,#92400e,#c8952a)', border: '1px solid rgba(255,200,50,0.35)', color: 'white', padding: '7px 18px', borderRadius: 8, fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, cursor: 'pointer', letterSpacing: '.1em' }}>Play Free</button>
          </div>
        </nav>

        {/* HERO */}
        <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '100px 24px 60px' }}>
          <div style={{ maxWidth: 800 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(245,200,66,0.1)', border: '1px solid rgba(255,200,50,0.35)', borderRadius: 20, padding: '5px 16px', fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, color: '#f5c842', letterSpacing: '.12em', marginBottom: 24 }}>
              ★ AI-POWERED VOCABULARY RPG
            </div>
            <h1 style={{ fontFamily: "'Cinzel Decorative',serif", fontWeight: 900, fontSize: 'clamp(36px,6vw,68px)', lineHeight: 1.1, marginBottom: 8, background: 'linear-gradient(135deg,#fff 30%,#b97dff 70%,#f5c842)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>LEXIQUEST AI</h1>
            <p style={{ fontFamily: "'Cinzel',serif", fontWeight: 600, fontSize: 'clamp(15px,2.5vw,22px)', color: '#f5c842', letterSpacing: '.15em', marginBottom: 20 }}>Master Words. Conquer Challenges. Level Up.</p>
            <p style={{ fontSize: 15, color: '#7a6a99', lineHeight: 1.7, maxWidth: 560, margin: '0 auto 36px' }}>Turn vocabulary learning into an epic adventure. Battle AI-generated word challenges, earn XP, unlock achievements, and compete with players worldwide.</p>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/auth?tab=signup')} style={{ background: 'linear-gradient(135deg,#5b21b6,#9b59f0)', border: '1px solid rgba(185,125,255,0.4)', color: 'white', padding: '14px 32px', borderRadius: 12, fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, cursor: 'pointer', letterSpacing: '.15em' }}>▶ Begin Your Quest</button>
              <button onClick={() => document.querySelector('#games') && document.querySelector('#games').scrollIntoView({behavior:'smooth'})} style={{ background: 'linear-gradient(135deg,#92400e,#c8952a)', border: '1px solid rgba(255,200,50,0.35)', color: 'white', padding: '14px 32px', borderRadius: 12, fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, cursor: 'pointer', letterSpacing: '.15em' }}>◆ Explore Games</button>
            </div>
            <div style={{ display: 'flex', gap: 40, justifyContent: 'center', marginTop: 48, flexWrap: 'wrap' }}>
              {[['50K+','PLAYERS'],['8','GAME MODES'],['100K+','WORDS LEARNED'],['AI','POWERED']].map(([v,k]) => (
                <div key={k} style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 28, fontWeight: 900, color: '#b97dff' }}>{v}</div>
                  <div style={{ fontSize: 10, color: '#7a6a99', fontWeight: 700, letterSpacing: '.15em', fontFamily: "'Share Tech Mono',monospace" }}>{k}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* GAMES */}
        <section id="games" style={{ padding: '80px 24px', borderTop: '1px solid rgba(160,100,255,0.15)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <div style={{ display: 'inline-block', fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#b97dff', letterSpacing: '.25em', background: 'rgba(155,89,240,0.1)', border: '1px solid rgba(160,100,255,0.22)', padding: '4px 14px', borderRadius: 20, marginBottom: 14 }}>◆ SKILL TREE</div>
              <h2 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 'clamp(22px,3.5vw,36px)', fontWeight: 900, background: 'linear-gradient(135deg,#fff,#b97dff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 12 }}>8 Unique Game Modes</h2>
              <p style={{ fontSize: 14, color: '#7a6a99', maxWidth: 560, margin: '0 auto', lineHeight: 1.7 }}>Each mode targets a different vocabulary skill — from word recall to contextual understanding to morphology.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 18 }}>
              {GAMES.map(g => (
                <div key={g.name} style={{ background: 'rgba(20,14,38,0.92)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 18, padding: 26, transition: 'all .25s', cursor: 'default' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#9b59f0'; e.currentTarget.style.boxShadow = '0 0 18px rgba(155,89,240,0.4)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(160,100,255,0.22)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>{g.icon}</div>
                  <div style={{ display: 'inline-block', fontSize: 9, fontWeight: 700, fontFamily: "'Cinzel',serif", letterSpacing: '.12em', padding: '3px 10px', borderRadius: 10, background: `${g.tagColor}22`, border: `1px solid ${g.tagColor}55`, color: g.tagColor, marginBottom: 10 }}>{g.tag}</div>
                  <h3 style={{ fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: 14, color: '#fff', marginBottom: 8 }}>{g.name}</h3>
                  <p style={{ fontSize: 12, color: '#7a6a99', lineHeight: 1.6, marginBottom: 14 }}>{g.desc}</p>
                  <div style={{ background: 'rgba(155,89,240,0.07)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: 12, fontSize: 11, fontFamily: "'Share Tech Mono',monospace", color: '#7a6a99', lineHeight: 1.6, marginBottom: 12 }}>{g.example}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#f5c842', fontFamily: "'Share Tech Mono',monospace" }}>⚡ {g.xp}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" style={{ padding: '80px 24px', background: 'rgba(155,89,240,0.03)', borderTop: '1px solid rgba(160,100,255,0.15)', borderBottom: '1px solid rgba(160,100,255,0.15)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <div style={{ display: 'inline-block', fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#b97dff', letterSpacing: '.25em', background: 'rgba(155,89,240,0.1)', border: '1px solid rgba(160,100,255,0.22)', padding: '4px 14px', borderRadius: 20, marginBottom: 14 }}>◆ YOUR JOURNEY</div>
              <h2 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 'clamp(22px,3.5vw,36px)', fontWeight: 900, background: 'linear-gradient(135deg,#fff,#b97dff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>How LexiQuest Works</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 18 }}>
              {STEPS.map(step => (
                <div key={step.n} style={{ background: 'rgba(20,14,38,0.92)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 16, padding: 24, textAlign: 'center' }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', margin: '0 auto 16px', background: 'linear-gradient(135deg,#5b21b6,#9b59f0)', border: '2px solid rgba(185,125,255,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Cinzel Decorative',serif", fontWeight: 900, fontSize: 18, color: 'white', boxShadow: '0 0 18px rgba(155,89,240,0.5)' }}>{step.n}</div>
                  <h3 style={{ fontFamily: "'Cinzel',serif", fontWeight: 700, fontSize: 13, marginBottom: 8, color: 'white' }}>{step.t}</h3>
                  <p style={{ fontSize: 12, color: '#7a6a99', lineHeight: 1.6 }}>{step.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MULTIPLAYER */}
        <section id="multiplayer" style={{ padding: '80px 24px' }}>
          <div style={{ maxWidth: 900, margin: '0 auto' }}>
            <div style={{ background: 'rgba(20,14,38,0.92)', border: '1px solid rgba(255,200,50,0.35)', borderRadius: 22, padding: '48px 40px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 50% at 50% 0%,rgba(245,200,66,0.07),transparent)', pointerEvents: 'none' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'inline-block', fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#b97dff', letterSpacing: '.25em', background: 'rgba(155,89,240,0.1)', border: '1px solid rgba(160,100,255,0.22)', padding: '4px 14px', borderRadius: 20, marginBottom: 14 }}>◆ MULTIPLAYER</div>
                <h2 style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 'clamp(20px,3vw,32px)', fontWeight: 900, color: '#f5c842', marginBottom: 10 }}>Challenge Real Players</h2>
                <p style={{ fontSize: 14, color: '#7a6a99', maxWidth: 500, margin: '0 auto 28px', lineHeight: 1.7 }}>Create a room, share the 6-digit code, and compete head-to-head in real-time vocabulary battles powered by Socket.IO.</p>
                <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 28 }}>
                  {['Head-to-Head Duel','Room Battles (2–8 players)','Live Score Tracking','Same Game, Same Time'].map(m => (
                    <div key={m} style={{ padding: '7px 16px', borderRadius: 10, fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, letterSpacing: '.08em', background: 'rgba(245,200,66,0.08)', border: '1px solid rgba(255,200,50,0.35)', color: '#f5c842' }}>◆ {m}</div>
                  ))}
                </div>
                <button onClick={() => navigate('/auth?tab=signup')} style={{ background: 'linear-gradient(135deg,#92400e,#c8952a)', border: '1px solid rgba(255,200,50,0.35)', color: 'white', padding: '14px 32px', borderRadius: 12, fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, cursor: 'pointer', letterSpacing: '.15em' }}>◆ Start Competing</button>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer style={{ borderTop: '1px solid rgba(160,100,255,0.22)', padding: '28px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <span style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 16, color: '#b97dff' }}>LexiQuest <span style={{ color: '#f5c842' }}>AI</span></span>
          <span style={{ fontSize: 10, color: '#7a6a99', fontFamily: "'Share Tech Mono',monospace" }}>© 2025 LexiQuest AI — Vocabulary RPG</span>
        </footer>
      </div>
    </div>
  );
}
