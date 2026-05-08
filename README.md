# 🎨 DrawVote — Real-time Multiplayer Drawing & Voting Game

A minimal, no-auth multiplayer game where players draw prompts, vote on each other's drawings, and compete on a live leaderboard.

## Project Structure

```
drawvote/
├── server/          # Node.js + Express + Socket.io
│   ├── index.js
│   └── package.json
└── client/          # React + Vite + Tailwind CSS
    ├── src/
    │   ├── App.jsx
    │   ├── main.jsx
    │   ├── index.css
    │   ├── hooks/
    │   │   └── useSocket.js
    │   └── pages/
    │       ├── HomePage.jsx
    │       ├── LobbyPage.jsx
    │       ├── DrawingPage.jsx
    │       ├── VotingPage.jsx
    │       └── LeaderboardPage.jsx
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── package.json
```

## Quick Start

### 1. Start the Server

```bash
cd server
npm install
npm run dev        # uses nodemon for auto-reload
# or: npm start   # plain node
```

Server runs on **http://localhost:3001**

### 2. Start the Client

```bash
cd client
npm install
npm run dev
```

Client runs on **http://localhost:5173**

### 3. Play

- Open **http://localhost:5173** in multiple browser tabs/windows
- One player creates a room
- Others join from the room list
- Host clicks **Start Game** (needs ≥ 2 players)

---

## Game Flow

```
Home Page → Create/Join Room → Lobby → Drawing (60s) → Voting → Leaderboard → Repeat
```

1. **Home** — Browse active rooms, create or join with optional password
2. **Lobby** — See who's in the room; host starts the game
3. **Drawing** — All players draw the same prompt (60s timer); canvas tools: colors, brush size, eraser
4. **Voting** — Rate each drawing 1–10; self-voting disabled; auto-tallies when all votes in
5. **Leaderboard** — Scores + podium; host starts next round

---

## Socket Events

| Event | Direction | Payload |
|---|---|---|
| `createRoom` | client → server | `{ roomName, password }` |
| `joinRoom` | client → server | `{ roomId, password }` |
| `roomList` | server → client | `Room[]` |
| `joinedRoom` | server → client | `{ roomId, player, room }` |
| `playerList` | server → broadcast | `Player[]` |
| `startGame` | client → server | — |
| `drawingPhase` | server → broadcast | `{ prompt, duration, round }` |
| `submitDrawing` | client → server | `{ dataURL }` |
| `votingPhase` | server → broadcast | `{ drawings[] }` |
| `submitVote` | client → server | `{ targetId, score }` |
| `leaderboard` | server → broadcast | `{ leaderboard[], round }` |
| `nextRound` | client → server | — |

---

## Environment Variables (Optional)

### Client (`client/.env`)

```
VITE_SERVER_URL=http://localhost:3001
```

For production, set this to your deployed server URL.

### Server

```
PORT=3001   # default
```

---

## Deployment Tips

- **Server**: Deploy to Railway, Render, or Fly.io. Make sure WebSocket support is enabled.
- **Client**: Deploy to Vercel or Netlify. Set `VITE_SERVER_URL` to your server URL.
- **Socket.io** falls back to long-polling if WebSockets aren't available.

---

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express + Socket.io
- **Storage**: In-memory only (no database)
- **Fonts**: Syne (display) + DM Sans (body) via Google Fonts
