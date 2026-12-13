const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:3000', methods: ['GET','POST'] }
});

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// Rate limit AI endpoint
const aiLimiter = rateLimit({ windowMs: 60*1000, max: 60, message: { error: 'Too many requests' } });

// ── AI PROXY ──
app.post('/api/ai', aiLimiter, async (req, res) => {
  const { prompt, system } = req.body;
  if (!prompt) return res.status(400).json({ error: 'prompt required' });
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: system || 'You are LexiQuest AI, a vocabulary game assistant. Respond ONLY with valid JSON, no markdown, no backticks, no preamble.',
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await response.json();
    const text = data.content?.find(b => b.type === 'text')?.text || '{}';
    try {
      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
      res.json(parsed);
    } catch {
      res.json({ raw: text });
    }
  } catch (err) {
    console.error('AI error:', err);
    res.status(500).json({ error: 'AI request failed' });
  }
});

// ── AUTH (in-memory, no DB needed for demo) ──
const users = new Map();

app.post('/api/auth/register', (req, res) => {
  const { username, email, password, avatar } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
  if (users.has(username.toLowerCase())) return res.status(409).json({ error: 'Username taken' });
  const user = {
    id: require('uuid').v4(), username, email, password,
    avatar: avatar || username[0].toUpperCase(),
    xp: 0, coins: 500, streak: 0, level: 1,
    wins: 0, words: 0, sessions: 0,
    correct_answers: 0, total_answers: 0,
    createdAt: Date.now()
  };
  users.set(username.toLowerCase(), user);
  const { password: _, ...safe } = user;
  res.json({ user: safe });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.get(username?.toLowerCase());
  if (!user || user.password !== password) return res.status(401).json({ error: 'Invalid credentials' });
  const { password: _, ...safe } = user;
  res.json({ user: safe });
});

app.put('/api/user/:id', (req, res) => {
  const updates = req.body;
  for (const [key, u] of users.entries()) {
    if (u.id === req.params.id) {
      users.set(key, { ...u, ...updates });
      const { password: _, ...safe } = users.get(key);
      return res.json({ user: safe });
    }
  }
  res.status(404).json({ error: 'User not found' });
});

// ── SOCKET.IO MULTIPLAYER ──
const rooms = new Map(); // roomCode -> { game, players[], started, scores{} }

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('create_room', ({ username, avatar, game }) => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const room = {
      code, game,
      host: socket.id,
      players: [{ id: socket.id, username, avatar, ready: true }],
      started: false,
      scores: { [socket.id]: 0 },
      word: null
    };
    rooms.set(code, room);
    socket.join(code);
    socket.emit('room_created', { code, room });
  });

  socket.on('join_room', ({ code, username, avatar }) => {
    const room = rooms.get(code);
    if (!room) return socket.emit('join_error', { message: 'Room not found' });
    if (room.started) return socket.emit('join_error', { message: 'Game already started' });
    if (room.players.length >= 8) return socket.emit('join_error', { message: 'Room full' });
    room.players.push({ id: socket.id, username, avatar, ready: false });
    room.scores[socket.id] = 0;
    socket.join(code);
    io.to(code).emit('room_updated', { room });
    socket.emit('room_joined', { room });
  });

  socket.on('player_ready', ({ code }) => {
    const room = rooms.get(code);
    if (!room) return;
    const p = room.players.find(p => p.id === socket.id);
    if (p) p.ready = true;
    io.to(code).emit('room_updated', { room });
  });

  socket.on('start_game', ({ code }) => {
    const room = rooms.get(code);
    if (!room || room.host !== socket.id) return;
    room.started = true;
    io.to(code).emit('game_started', { room });
  });

  socket.on('score_update', ({ code, score }) => {
    const room = rooms.get(code);
    if (!room) return;
    room.scores[socket.id] = score;
    io.to(code).emit('scores_updated', { scores: room.scores, players: room.players });
  });

  socket.on('game_over', ({ code, finalScore }) => {
    const room = rooms.get(code);
    if (!room) return;
    room.scores[socket.id] = finalScore;
    // Check if all done
    io.to(code).emit('scores_updated', { scores: room.scores, players: room.players });
  });

  socket.on('disconnect', () => {
    for (const [code, room] of rooms.entries()) {
      room.players = room.players.filter(p => p.id !== socket.id);
      if (room.players.length === 0) rooms.delete(code);
      else io.to(code).emit('room_updated', { room });
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`LexiQuest server running on :${PORT}`));

// Serve React build in production
const path = require('path');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../client/build/index.html')));
}
