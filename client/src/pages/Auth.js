import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import BgEffects from '../components/BgEffects';

const AVATARS = ['🦊','🦉','🐼','🐧','🐲'];

export default function Auth() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const setUser = useStore(s => s.setUser);
  const user = useStore(s => s.user);
  const [tab, setTab] = useState(params.get('tab') === 'signup' ? 'signup' : 'login');
  const [form, setForm] = useState({ username: '', password: '', email: '', avatar: '🦊' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (user) navigate('/dashboard'); }, [user, navigate]);

  const F = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const firstLetter = form.username ? form.username[0].toUpperCase() : '?';

  async function handleLogin() {
    if (!form.username || !form.password) { setError('Please fill all fields.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: form.username, password: form.password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      setUser(data.user);
      navigate('/dashboard');
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  async function handleSignup() {
    if (!form.username || !form.password || !form.email) { setError('Please fill all fields.'); return; }
    if (form.username.length < 2) { setError('Username must be at least 2 characters.'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: form.username, password: form.password, email: form.email, avatar: form.avatar }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setUser(data.user);
      navigate('/dashboard');
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  function handleGuest() {
    setUser({ id: 'guest-' + Date.now(), username: 'GuestHero', avatar: '🦉', xp: 0, coins: 100, streak: 0, level: 1, wins: 0, words: 0, sessions: 0, total_answers: 0, correct_answers: 0, guest: true });
    navigate('/dashboard');
  }

  const inputStyle = { width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10, padding: '12px 16px', fontFamily: "'Raleway',sans-serif", fontSize: 14, color: '#e8deff', outline: 'none', marginTop: 6 };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: 20 }}>
      <BgEffects />
      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 460 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <span style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 22, color: '#b97dff', letterSpacing: '.1em' }}>Lexi<span style={{ color: '#f5c842' }}>Quest</span></span>
          <p style={{ fontSize: 11, color: '#7a6a99', fontFamily: "'Share Tech Mono',monospace", marginTop: 4, letterSpacing: '.1em' }}>VOCABULARY RPG — AI POWERED</p>
        </div>

        <div style={{ background: 'rgba(20,14,38,0.95)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 22, padding: 36, position: 'relative', backdropFilter: 'blur(30px)', boxShadow: '0 0 60px rgba(155,89,240,0.15)' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,#9b59f0,#f5c842,#9b59f0,transparent)', borderRadius: '22px 22px 0 0' }} />

          {/* TABS */}
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 12, padding: 4, marginBottom: 28 }}>
            {['login', 'signup'].map(t => (
              <button key={t} onClick={() => { setTab(t); setError(''); }} style={{ flex: 1, padding: 9, borderRadius: 9, fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, letterSpacing: '.1em', cursor: 'pointer', border: 'none', transition: 'all .2s', background: tab === t ? 'linear-gradient(135deg,#5b21b6,#9b59f0)' : 'transparent', color: tab === t ? 'white' : '#7a6a99', boxShadow: tab === t ? '0 0 18px rgba(155,89,240,0.5)' : 'none' }}>
                {t === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
              </button>
            ))}
          </div>

          {error && <div style={{ background: 'rgba(255,77,109,0.1)', border: '1px solid rgba(255,77,109,0.3)', color: '#ff4d6d', padding: '10px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, marginBottom: 16, textAlign: 'center' }}>{error}</div>}

          {tab === 'login' ? (
            <div>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#7a6a99', letterSpacing: '.15em', display: 'block' }}>HERO NAME</label>
                <input style={inputStyle} placeholder="Enter your hero name" value={form.username} onChange={e => F('username', e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#7a6a99', letterSpacing: '.15em', display: 'block' }}>PASSWORD</label>
                <input style={inputStyle} type="password" placeholder="Enter your password" value={form.password} onChange={e => F('password', e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()} />
              </div>
              <button onClick={handleLogin} disabled={loading} style={{ width: '100%', background: 'linear-gradient(135deg,#5b21b6,#9b59f0)', border: '1px solid rgba(185,125,255,0.4)', color: 'white', padding: 13, borderRadius: 12, fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, letterSpacing: '.15em', cursor: 'pointer', marginBottom: 10 }}>{loading ? 'ENTERING...' : '▶ ENTER THE REALM'}</button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0', color: '#7a6a99', fontSize: 10, fontFamily: "'Cinzel',serif", letterSpacing: '.1em' }}>
                <div style={{ flex: 1, height: 1, background: 'rgba(160,100,255,0.22)' }} />OR<div style={{ flex: 1, height: 1, background: 'rgba(160,100,255,0.22)' }} />
              </div>
              <button onClick={handleGuest} style={{ width: '100%', background: 'linear-gradient(135deg,#92400e,#c8952a)', border: '1px solid rgba(255,200,50,0.35)', color: 'white', padding: 13, borderRadius: 12, fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, letterSpacing: '.15em', cursor: 'pointer' }}>◆ PLAY AS GUEST</button>
              <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12, color: '#7a6a99' }}>No account? <span onClick={() => setTab('signup')} style={{ color: '#b97dff', cursor: 'pointer', fontWeight: 600 }}>Create one free</span></p>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#7a6a99', letterSpacing: '.15em', display: 'block' }}>HERO NAME</label>
                <input style={inputStyle} placeholder="Choose your hero name" value={form.username} onChange={e => F('username', e.target.value)} />
                {form.username && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, padding: '10px 14px', background: 'rgba(155,89,240,0.07)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: 'linear-gradient(135deg,#1a0e35,#9b59f0)', border: '1px solid rgba(185,125,255,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Cinzel Decorative',serif", fontSize: 14, fontWeight: 900, color: 'white', flexShrink: 0 }}>{firstLetter}</div>
                    <div>
                      <div style={{ fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, color: '#b97dff' }}>{form.username}</div>
                      <div style={{ fontSize: 10, color: '#7a6a99', fontFamily: "'Share Tech Mono',monospace" }}>WORD EXPLORER · LV.1</div>
                    </div>
                  </div>
                )}
              </div>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#7a6a99', letterSpacing: '.15em', display: 'block' }}>CHOOSE AVATAR</label>
                <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                  {AVATARS.map(av => (
                    <div key={av} onClick={() => F('avatar', av)} style={{ width: 52, height: 52, borderRadius: 14, border: `2px solid ${form.avatar === av ? '#f5c842' : 'rgba(160,100,255,0.22)'}`, background: form.avatar === av ? 'rgba(245,200,66,0.1)' : 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, cursor: 'pointer', transition: 'all .2s', boxShadow: form.avatar === av ? '0 0 14px rgba(245,200,66,0.3)' : 'none' }}>{av}</div>
                  ))}
                </div>
              </div>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#7a6a99', letterSpacing: '.15em', display: 'block' }}>EMAIL</label>
                <input style={inputStyle} type="email" placeholder="your@email.com" value={form.email} onChange={e => F('email', e.target.value)} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: '#7a6a99', letterSpacing: '.15em', display: 'block' }}>PASSWORD</label>
                <input style={inputStyle} type="password" placeholder="Min 6 characters" value={form.password} onChange={e => F('password', e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSignup()} />
              </div>
              <button onClick={handleSignup} disabled={loading} style={{ width: '100%', background: 'linear-gradient(135deg,#5b21b6,#9b59f0)', border: '1px solid rgba(185,125,255,0.4)', color: 'white', padding: 13, borderRadius: 12, fontFamily: "'Cinzel',serif", fontSize: 12, fontWeight: 700, letterSpacing: '.15em', cursor: 'pointer' }}>{loading ? 'CREATING...' : '◆ BEGIN MY QUEST'}</button>
              <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12, color: '#7a6a99' }}>Have an account? <span onClick={() => setTab('login')} style={{ color: '#b97dff', cursor: 'pointer', fontWeight: 600 }}>Sign in</span></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
