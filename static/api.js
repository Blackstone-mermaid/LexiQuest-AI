/**
 * api.js — LexiQuest AI frontend API client
 * Replaces all Anthropic /api/ai proxy calls with FastAPI /games/play/{mode} routes.
 */
const API_BASE = window.LEXIQUEST_API_BASE || 'http://localhost:8000';

const Auth = {
  getToken: () => sessionStorage.getItem('lq_token'),
  setToken: (t) => sessionStorage.setItem('lq_token', t),
  getUser: () => { try { return JSON.parse(sessionStorage.getItem('lq_user') || 'null'); } catch { return null; } },
  setUser: (u) => sessionStorage.setItem('lq_user', JSON.stringify(u)),
  clear: () => { sessionStorage.removeItem('lq_token'); sessionStorage.removeItem('lq_user'); },
  headers: () => {
    const t = Auth.getToken();
    return t ? { 'Authorization': `Bearer ${t}`, 'Content-Type': 'application/json' }
             : { 'Content-Type': 'application/json' };
  },
};

async function apiRequest(method, path, body = null) {
  const opts = { method, headers: Auth.headers() };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API_BASE}${path}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

const AuthAPI = {
  signup: async ({ username, password, email, avatar }) => {
    const data = await apiRequest('POST', '/auth/signup', { username, password, email, avatar });
    Auth.setToken(data.access_token); Auth.setUser(data.user); return data.user;
  },
  login: async ({ username, password }) => {
    const data = await apiRequest('POST', '/auth/login', { username, password });
    Auth.setToken(data.access_token); Auth.setUser(data.user); return data.user;
  },
  guest: async () => {
    const data = await apiRequest('POST', '/auth/guest');
    Auth.setToken(data.access_token); Auth.setUser(data.user); return data.user;
  },
  me: () => apiRequest('GET', '/auth/me'),
  logout: () => { Auth.clear(); window.location.href = 'auth.html'; },
};

const UserAPI = {
  get: (id) => apiRequest('GET', `/users/${id}`),
  updateStats: (id, stats) => apiRequest('PUT', `/users/${id}/stats`, stats),
};

const GameAPI = {
  getChallenge: (mode) => apiRequest('GET', `/games/play/${mode}`),
  validate: (mode, payload) => apiRequest('POST', `/games/play/${mode}`, payload),
  guessChallenge: () => GameAPI.getChallenge('guess'),
  validateGuess: (word, answer) => GameAPI.validate('guess', { word, answer }),
  fillBlankChallenge: () => GameAPI.getChallenge('fillblank'),
  validateFillBlank: (answer, sentence, accepted) => GameAPI.validate('fillblank', { answer, sentence, accepted }),
  synonymChallenge: () => GameAPI.getChallenge('synonym'),
  validateSynonym: (word, answer) => GameAPI.validate('synonym', { word, answer }),
  antonymChallenge: () => GameAPI.getChallenge('antonym'),
  validateAntonym: (word, answer) => GameAPI.validate('antonym', { word, answer }),
  name5Challenge: () => GameAPI.getChallenge('name5'),
  validateName5: (theme, answer) => GameAPI.validate('name5', { theme, answer }),
  raceChallenge: () => GameAPI.getChallenge('race'),
  validateRace: (theme, answer) => GameAPI.validate('race', { theme, answer }),
  contextChallenge: () => GameAPI.getChallenge('context'),
  morphChallenge: () => GameAPI.getChallenge('morph'),
  validateMorph: (base_word, answer) => GameAPI.validate('morph', { base_word, answer }),
  grammarCheck: (text) => apiRequest('POST', '/games/grammar', { text }),
};

const SessionAPI = {
  create: (mode, isMultiplayer = false, roomCode = null, participants = []) =>
    apiRequest('POST', '/games/sessions', { mode, is_multiplayer: isMultiplayer, room_code: roomCode, participants }),
  update: (id, updates) => apiRequest('PUT', `/games/sessions/${id}`, updates),
};

const LeaderboardAPI = {
  get: (limit = 20) => apiRequest('GET', `/leaderboard?limit=${limit}`),
};

const VocabAPI = {
  get: (userId) => apiRequest('GET', `/vocab/${userId}`),
  add: (userId, word, definition = '') => apiRequest('POST', `/vocab/${userId}`, { word, definition }),
};

const Store = {
  addXP(amount) {
    const user = Auth.getUser(); if (!user) return;
    user.xp = (user.xp || 0) + amount;
    user.coins = (user.coins || 0) + Math.floor(amount / 5);
    user.level = Math.floor(user.xp / 1000) + 1;
    Auth.setUser(user);
    if (user.id) UserAPI.updateStats(user.id, { xp: user.xp, coins: user.coins, level: user.level }).catch(() => {});
    return user;
  },
  addWin() {
    const user = Auth.getUser(); if (!user) return;
    user.wins = (user.wins || 0) + 1; Auth.setUser(user);
    if (user.id) UserAPI.updateStats(user.id, { wins: user.wins }).catch(() => {});
  },
  addAnswer(correct) {
    const user = Auth.getUser(); if (!user) return;
    user.total_answers = (user.total_answers || 0) + 1;
    if (correct) user.correct_answers = (user.correct_answers || 0) + 1;
    Auth.setUser(user);
    if (user.id) UserAPI.updateStats(user.id, { total_answers: user.total_answers, correct_answers: user.correct_answers }).catch(() => {});
  },
};

window.LQ = { Auth, AuthAPI, UserAPI, GameAPI, SessionAPI, LeaderboardAPI, VocabAPI, Store };

(function() {
  const page = window.location.pathname.split('/').pop();
  if (page === 'dashboard.html' && !Auth.getUser()) {
    window.location.href = 'auth.html';
  }
})();
