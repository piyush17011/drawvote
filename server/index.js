const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  maxHttpBufferSize: 10e6,
});

const PROMPT_CATEGORIES = {
  any: [
    "A dragon riding a bicycle", "Pizza on the moon", "A dog wearing a top hat",
    "Spaghetti tornado", "A robot doing yoga", "Flying spaghetti monster",
    "A cat playing piano", "Underwater disco", "A banana superhero",
    "Clouds made of cotton candy", "A penguin surfing", "A haunted vending machine",
    "Time-traveling sloth", "A cactus in a raincoat", "Mermaid traffic jam",
    "A wizard doing laundry", "Dinosaur on a skateboard", "Alien eating sushi",
    "A snail driving a race car", "Robot chef cooking pasta",
  ],
  fantasy: [
    "A dragon riding a bicycle", "A robot doing yoga", "Flying spaghetti monster",
    "A banana superhero", "Time-traveling sloth", "Mermaid traffic jam",
    "Wizard casting a spell", "Dragon hatching from an egg", "Fairy tale castle",
    "Knight vs. giant mushroom", "Elf playing guitar",
  ],
  food: [
    "Pizza on the moon", "Spaghetti tornado", "Clouds made of cotton candy",
    "A haunted vending machine", "Sushi samurai", "Giant donut city",
    "Taco volcano", "Ramen swimming pool", "Waffle mountain",
  ],
  animals: [
    "A dog wearing a top hat", "A cat playing piano", "A penguin surfing",
    "A cactus in a raincoat", "Bear on a pogo stick", "Owl as a detective",
    "Elephant ballet dancer", "Crab playing chess", "Fox astronaut",
  ],
  weird: [
    "Underwater disco", "A haunted vending machine", "Time-traveling sloth",
    "Mermaid traffic jam", "Flying spaghetti monster", "Recursive mirror nightmare",
    "Sentient furniture rebellion", "Cloud eating a skyscraper", "Chair riding a human",
  ],
  portraits: [
    "A wise old wizard portrait", "A medieval knight", "A Victorian scientist",
    "A futuristic explorer", "A village blacksmith", "A royal court jester",
    "A pirate captain", "A samurai warrior", "An elven archer",
  ],
  nature: [
    "Cherry blossom storm", "Volcano at sunset", "Frozen waterfall",
    "Desert oasis", "Deep ocean trench", "Northern lights",
    "Ancient jungle temple", "Arctic ice cave", "Lightning storm over sea",
  ],
};

const DEFAULT_SETTINGS = {
  gameMode: "blitz",
  maxRounds: 3,
  drawDuration: 60,
  promptCategory: "any",
  customTopic: null,
};

const rooms = {};
const players = {};

function generateName() {
  const adj = ["Cool", "Funky", "Lazy", "Speedy", "Goofy", "Cosmic", "Epic", "Sneaky", "Crispy", "Vivid"];
  const noun = ["Panda", "Noodle", "Wizard", "Pickle", "Waffle", "Gecko", "Mango", "Koala", "Sketch", "Brush"];
  return `${adj[Math.floor(Math.random() * adj.length)]}${noun[Math.floor(Math.random() * noun.length)]}${Math.floor(Math.random() * 99 + 1)}`;
}
function generateAvatar() {
  const avatars = ["🐼", "🦊", "🐙", "🦁", "🐸", "🦋", "🐻", "🦄", "🐧", "🐻‍❄️", "🐲", "🦜", "🐯", "🦊", "🦝"];
  return avatars[Math.floor(Math.random() * avatars.length)];
}
function generateRoomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}
function generateToken() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `token-${Math.random().toString(36).substring(2, 12)}`;
}
function clamp(value, min, max) { return Math.min(Math.max(value, min), max); }

function getPublicRooms() {
  return Object.values(rooms).map((r) => ({
    id: r.id, name: r.name,
    playerCount: Object.keys(r.players).length,
    hasPassword: !!r.password,
    state: r.state, settings: r.settings,
  }));
}
function getRoomPlayers(room) {
  return Object.values(room.players).map((p) => ({
    id: p.id, name: p.name, avatar: p.avatar,
    score: p.score, isHost: p.isHost,
  }));
}
function serializeRoom(room) {
  return {
    id: room.id, name: room.name, password: !!room.password,
    state: room.state, round: room.round,
    settings: room.settings, players: getRoomPlayers(room),
    chat: room.chat.slice(-50),
    topicVotes: room.topicVotes || {},
    proposedTopics: room.proposedTopics || [],
  };
}
function randomPrompt(category) {
  const safeCategory = category && PROMPT_CATEGORIES[category] ? category : "any";
  const list = PROMPT_CATEGORIES[safeCategory] || PROMPT_CATEGORIES.any;
  return list[Math.floor(Math.random() * list.length)];
}

io.on("connection", (socket) => {
  socket.emit("roomList", getPublicRooms());

  socket.on("createRoom", ({ roomName, password, settings, playerName, playerAvatar, token }) => {
    const roomId = generateRoomId();
    const sanitizedName = roomName?.trim() || `Room ${roomId}`;
    const maxDuration = 3600;
    const safeSettings = {
      gameMode: ["blitz", "championship"].includes(settings?.gameMode) ? settings.gameMode : "blitz",
      maxRounds: settings?.gameMode === "blitz" ? 1 : clamp(Number(settings?.maxRounds) || 3, 1, 10),
      drawDuration: clamp(Number(settings?.drawDuration) || 60, 15, maxDuration),
      promptCategory: settings?.promptCategory && PROMPT_CATEGORIES[settings.promptCategory]
        ? settings.promptCategory : "any",
      customTopic: settings?.customTopic?.trim() || null,
    };

    rooms[roomId] = {
      id: roomId, name: sanitizedName,
      password: password || null,
      state: "lobby", settings: safeSettings,
      players: {}, drawings: {}, votes: {},
      currentPrompt: null, round: 0,
      timerRef: null, chat: [],
      topicVotes: {}, proposedTopics: [],
      topicVoteTimer: null,
    };

    const player = {
      id: socket.id,
      name: playerName?.trim() || generateName(),
      avatar: playerAvatar || generateAvatar(),
      score: 0, isHost: true,
      token: token || generateToken(),
    };
    rooms[roomId].players[socket.id] = player;
    players[socket.id] = { ...player, roomId };
    socket.join(roomId);
    socket.emit("joinedRoom", { roomId, player, room: serializeRoom(rooms[roomId]) });
    io.to(roomId).emit("playerList", getRoomPlayers(rooms[roomId]));
    io.emit("roomList", getPublicRooms());
  });

  socket.on("joinRoom", ({ roomId, password, playerName, playerAvatar, token }) => {
    const room = rooms[roomId];
    if (!room) return socket.emit("error", "Room not found");
    if (room.password && room.password !== password) return socket.emit("error", "Wrong password");
    if (room.state !== "lobby") return socket.emit("error", "Game already in progress");

    const player = {
      id: socket.id,
      name: playerName?.trim() || generateName(),
      avatar: playerAvatar || generateAvatar(),
      score: 0, isHost: false,
      token: token || generateToken(),
    };
    room.players[socket.id] = player;
    players[socket.id] = { ...player, roomId };
    socket.join(roomId);
    socket.emit("joinedRoom", { roomId, player, room: serializeRoom(room) });
    io.to(roomId).emit("playerList", getRoomPlayers(room));
    io.to(roomId).emit("playerJoined", { name: player.name });
    io.emit("roomList", getPublicRooms());
  });

  socket.on("startGame", () => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room) return;
    if (!room.players[socket.id]?.isHost) return socket.emit("error", "Only host can start");
    if (Object.keys(room.players).length < 2) return socket.emit("error", "Need at least 2 players");
    startTopicVotingOrDraw(room);
  });

  socket.on("proposeTopic", ({ topic }) => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room || room.state !== "topicVoting") return;
    const clean = String(topic || "").trim().slice(0, 100);
    if (!clean) return;
    if (!room.proposedTopics.includes(clean)) {
      room.proposedTopics.push(clean);
    }
    io.to(room.id).emit("topicsUpdated", { proposedTopics: room.proposedTopics, topicVotes: room.topicVotes });
  });

  socket.on("voteForTopic", ({ topic }) => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room || room.state !== "topicVoting") return;
    if (!room.proposedTopics.includes(topic)) return;
    room.topicVotes[socket.id] = topic;
    io.to(room.id).emit("topicsUpdated", { proposedTopics: room.proposedTopics, topicVotes: room.topicVotes });

    const totalPlayers = Object.keys(room.players).length;
    const totalVoted = Object.keys(room.topicVotes).length;
    if (totalVoted >= totalPlayers) {
      clearTimeout(room.topicVoteTimer);
      finalizeTopicVote(room);
    }
  });

  socket.on("submitDrawing", ({ dataURL }) => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room || room.state !== "drawing") return;
    room.drawings[socket.id] = dataURL;
    if (Object.keys(room.drawings).length >= Object.keys(room.players).length) {
      clearTimeout(room.timerRef);
      startVotingPhase(room);
    }
  });

  socket.on("submitVote", ({ targetId, score }) => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room || room.state !== "voting") return;
    if (targetId === socket.id) return;
    if (!room.votes[targetId]) room.votes[targetId] = [];
    if (room.votes[targetId].find((v) => v.voterId === socket.id)) return;
    const normalizedScore = clamp(Number(score) || 0, 0, 10);
    room.votes[targetId].push({ voterId: socket.id, score: normalizedScore });
    const totalExpected = countExpectedVotes(room);
    const totalCast = Object.values(room.votes).reduce((s, v) => s + v.length, 0);
    if (totalCast >= totalExpected) finalizeScores(room);
  });

  socket.on("nextRound", () => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room) return;
    if (!room.players[socket.id]?.isHost) return socket.emit("error", "Only host can move to the next round");
    if (room.round >= room.settings.maxRounds) return socket.emit("error", "Game has reached max rounds.");
    room.drawings = {};
    room.votes = {};
    room.proposedTopics = [];
    room.topicVotes = {};
    startTopicVotingOrDraw(room);
  });

  socket.on("restartGame", () => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room) return;
    if (!room.players[socket.id]?.isHost) return socket.emit("error", "Only host can restart");
    Object.values(room.players).forEach((p) => { p.score = 0; });
    room.round = 0; room.state = "lobby";
    room.drawings = {}; room.votes = {};
    room.currentPrompt = null;
    room.proposedTopics = []; room.topicVotes = {};
    room.chat = room.chat.slice(-50);
    io.to(room.id).emit("playerList", getRoomPlayers(room));
    io.emit("roomList", getPublicRooms());
    startTopicVotingOrDraw(room);
  });

  socket.on("saveToGallery", ({ dataURL, prompt, playerName }) => {
    socket.emit("gallerySaved", { ok: true });
  });

  socket.on("chatMessage", ({ text }) => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (!room) return;
    const content = String(text || "").trim().slice(0, 200);
    if (!content) return;
    const message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: socket.id,
      senderName: room.players[socket.id]?.name || "Unknown",
      avatar: room.players[socket.id]?.avatar || "💬",
      text: content, timestamp: Date.now(),
    };
    room.chat.push(message);
    if (room.chat.length > 100) room.chat.shift();
    io.to(room.id).emit("chatMessage", message);
  });

  socket.on("disconnect", () => {
    const info = players[socket.id];
    if (!info) return;
    const room = rooms[info.roomId];
    if (room) {
      const wasHost = room.players[socket.id]?.isHost;
      const name = room.players[socket.id]?.name;
      delete room.players[socket.id];
      if (Object.keys(room.players).length === 0) {
        clearTimeout(room.timerRef);
        clearTimeout(room.topicVoteTimer);
        delete rooms[info.roomId];
      } else {
        if (wasHost) {
          const newHost = Object.values(room.players)[0];
          newHost.isHost = true;
        }
        room.chat.push({
          id: `sys-${Date.now()}`, senderId: "system",
          senderName: "System", avatar: "⚙️",
          text: `${name || "A player"} left the room.`, timestamp: Date.now(),
        });
        room.chat = room.chat.slice(-100);
        io.to(info.roomId).emit("playerList", getRoomPlayers(room));
        io.to(info.roomId).emit("playerLeft", { name });
      }
    }
    delete players[socket.id];
    io.emit("roomList", getPublicRooms());
  });
});

function startTopicVotingOrDraw(room) {
  if (room.settings.customTopic) {
    room.currentPrompt = room.settings.customTopic;
    startDrawingPhase(room);
  } else if (room.settings.promptCategory === "vote") {
    startTopicVotingPhase(room);
  } else {
    startDrawingPhase(room);
  }
}

function startTopicVotingPhase(room) {
  room.state = "topicVoting";
  room.proposedTopics = [];
  room.topicVotes = {};
  io.to(room.id).emit("topicVotingPhase", {
    duration: 30,
    round: room.round + 1,
    maxRounds: room.settings.maxRounds,
  });
  room.topicVoteTimer = setTimeout(() => {
    finalizeTopicVote(room);
  }, 32000);
}

function finalizeTopicVote(room) {
  if (room.proposedTopics.length === 0) {
    room.currentPrompt = randomPrompt("any");
  } else {
    const voteCounts = {};
    room.proposedTopics.forEach((t) => { voteCounts[t] = 0; });
    Object.values(room.topicVotes).forEach((topic) => {
      if (voteCounts[topic] !== undefined) voteCounts[topic]++;
    });
    const winner = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])[0];
    room.currentPrompt = winner ? winner[0] : randomPrompt("any");
  }
  startDrawingPhase(room);
}

function startDrawingPhase(room) {
  room.state = "drawing";
  room.drawings = {};
  room.votes = {};
  room.round += 1;
  if (!room.currentPrompt) {
    room.currentPrompt = randomPrompt(room.settings.promptCategory);
  }
  io.to(room.id).emit("drawingPhase", {
    prompt: room.currentPrompt,
    duration: room.settings.drawDuration,
    round: room.round,
    maxRounds: room.settings.maxRounds,
    promptCategory: room.settings.promptCategory,
    gameMode: room.settings.gameMode,
  });
  io.emit("roomList", getPublicRooms());
  clearTimeout(room.timerRef);
  room.timerRef = setTimeout(() => {
    startVotingPhase(room);
  }, room.settings.drawDuration * 1000 + 1500);
}

function startVotingPhase(room) {
  room.state = "voting";
  const drawingsList = Object.entries(room.drawings).map(([ownerId, dataURL]) => ({
    ownerId,
    ownerName: room.players[ownerId]?.name || "Unknown",
    ownerAvatar: room.players[ownerId]?.avatar || "🎨",
    dataURL,
  }));
  if (drawingsList.length === 0) {
    if (room.round >= room.settings.maxRounds) return finalizeScores(room);
    return setTimeout(() => startTopicVotingOrDraw(room), 2500);
  }
  io.to(room.id).emit("votingPhase", {
    drawings: drawingsList,
    round: room.round,
    maxRounds: room.settings.maxRounds,
    prompt: room.currentPrompt,
  });
  io.emit("roomList", getPublicRooms());
}

function countExpectedVotes(room) {
  return Object.entries(room.drawings).reduce((sum, [ownerId]) => {
    return sum + Object.values(room.players).filter((p) => p.id !== ownerId).length;
  }, 0);
}

function finalizeScores(room) {
  room.state = room.round >= room.settings.maxRounds ? "gameOver" : "leaderboard";
  Object.entries(room.votes).forEach(([ownerId, voteList]) => {
    const total = voteList.reduce((s, v) => s + v.score, 0);
    if (room.players[ownerId]) room.players[ownerId].score += total;
  });
  const leaderboard = Object.values(room.players)
    .map((p) => ({ id: p.id, name: p.name, score: p.score, isHost: p.isHost, avatar: p.avatar }))
    .sort((a, b) => b.score - a.score);
  io.to(room.id).emit("leaderboard", {
    leaderboard, round: room.round,
    maxRounds: room.settings.maxRounds,
    isFinal: room.state === "gameOver",
    prompt: room.currentPrompt,
  });
  io.emit("roomList", getPublicRooms());
}

app.get("/health", (_, res) => res.json({ status: "ok" }));
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`DrawVote server running on port ${PORT}`));