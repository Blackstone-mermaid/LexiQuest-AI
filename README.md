# LexiQuest AI — Vocabulary RPG

A full-stack AI-powered vocabulary learning game built with **React**, **Express**, and **Socket.IO**.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Zustand, Framer Motion |
| Backend | Node.js, Express 4 |
| Real-time | Socket.IO |
| AI | Anthropic Claude API (claude-sonnet-4) |
| Styling | Pure CSS-in-JS (no external UI framework) |
| State | Zustand with localStorage persistence |

---

## Project Structure

```
lexiquest-app/
├── client/                  # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── games/       # All 8 game components
│       │   │   ├── GuessWord.js
│       │   │   ├── SynonymDuel.js
│       │   │   ├── AntonymDuel.js
│       │   │   ├── Name5.js
│       │   │   ├── FillBlank.js
│       │   │   ├── WordRace.js
│       │   │   ├── ContextClash.js
│       │   │   └── WordMorph.js
│       │   ├── BgEffects.js
│       │   ├── Confetti.js
│       │   ├── Modal.js
│       │   ├── Multiplayer.js
│       │   └── ResultModal.js
│       ├── hooks/
│       │   ├── useAI.js     # Anthropic API proxy hook
│       │   └── useSocket.js # Socket.IO hook
│       ├── pages/
│       │   ├── Landing.js   # Marketing landing page
│       │   ├── Auth.js      # Login / Sign Up
│       │   └── Dashboard.js # Main game hub
│       ├── store/
│       │   └── useStore.js  # Zustand global state
│       └── utils/
│           └── theme.js
├── server/
│   └── index.js             # Express + Socket.IO server
├── .env.example
└── package.json
```

---

## Quick Start

### 1. Clone & Install

```bash
# Install all dependencies
npm run install:all
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env and add your Anthropic API key:
# ANTHROPIC_API_KEY=sk-ant-...
```

Get your API key from: https://console.anthropic.com

### 3. Run in Development

```bash
npm run dev
```

This starts:
- **Express server** on http://localhost:5000
- **React dev server** on http://localhost:3000

Open http://localhost:3000

### 4. Run in Production

```bash
npm run build   # Build React app
npm start       # Serve everything from Express on :5000
```

Open http://localhost:5000

---

## Features

### 8 AI-Powered Game Modes

| Game | Description |
|------|-------------|
| **Guess The Word** | AI Hangman with semantic validation |
| **Name 5 Words** | Theme-based timed challenge |
| **Fill The Blank** | Contextual sentence completion |
| **Synonym Duel** | Find synonyms with rarity bonuses |
| **Antonym Duel** | Find opposites against the clock |
| **Word Race** | Rapid association with 8x combo |
| **Context Clash** | MCQ with funny wrong-answer feedback |
| **Word Morph** | Build morphological word families |

### Multiplayer (Socket.IO)
- Create rooms with 6-digit codes
- Up to 8 players per room
- Real-time score updates during gameplay
- Host controls game start

### User System
- Register / Login (in-memory, no DB required)
- Guest play option
- XP, Coins, Streaks, Level progression
- Achievements system
- Vocabulary Vault (auto-populated as you play)

### Design
- Solo Leveling RPG aesthetic
- Dark purple/gold color scheme
- Animated particle canvas background
- Confetti on XP rewards
- Cinzel Decorative typography

---

## Environment Variables

```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
PORT=5000
NODE_ENV=development
```

---

## Notes

- User data is stored **in-memory** on the server. Restarting the server clears users. For persistence, swap `Map` in `server/index.js` for a database.
- All AI calls are proxied through the Express server — **the API key is never exposed to the browser**.
- The Socket.IO multiplayer uses simulated opponents only when joining your own room. In production, players on different devices connect to the same Socket.IO server naturally.
