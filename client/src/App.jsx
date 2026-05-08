import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import HomePage from "./pages/HomePage";
import LobbyPage from "./pages/LobbyPage";
import DrawingPage from "./pages/DrawingPage";
import VotingPage from "./pages/VotingPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import TopicVotingPage from "./pages/TopicVotingPage";

const SOCKET_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";
const DEFAULT_AVATAR = "🐼";
const DEFAULT_SETTINGS = { gameMode: "blitz", maxRounds: 3, drawDuration: 60, promptCategory: "any", customTopic: null };

export default function App() {
  const socketRef = useRef(null);
  const [screen, setScreen] = useState("home");
  const [rooms, setRooms] = useState([]);
  const [myPlayer, setMyPlayer] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [players, setPlayers] = useState([]);
  const [drawingData, setDrawingData] = useState(null);
  const [votingData, setVotingData] = useState(null);
  const [leaderboardData, setLeaderboardData] = useState(null);
  const [topicVotingData, setTopicVotingData] = useState(null);
  const [topicState, setTopicState] = useState({ proposedTopics: [], topicVotes: {} });
  const [roomSettings, setRoomSettings] = useState(DEFAULT_SETTINGS);
  const [chatMessages, setChatMessages] = useState([]);
  const [playerName, setPlayerName] = useState("");
  const [playerAvatar, setPlayerAvatar] = useState(DEFAULT_AVATAR);
  const [playerToken, setPlayerToken] = useState("");
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const savedName = localStorage.getItem("drawvotePlayerName") || "";
    const savedAvatar = localStorage.getItem("drawvotePlayerAvatar") || DEFAULT_AVATAR;
    let token = localStorage.getItem("drawvotePlayerToken");
    if (!token) {
      token = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID() : `token-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("drawvotePlayerToken", token);
    }
    setPlayerName(savedName);
    setPlayerAvatar(savedAvatar);
    setPlayerToken(token);
  }, []);

  useEffect(() => {
    if (!playerToken) return;
    const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("roomList", setRooms);
    socket.on("joinedRoom", ({ roomId, player, room }) => {
      setRoomId(roomId);
      setRoomName(room.name);
      setMyPlayer(player);
      setPlayers(room.players);
      setRoomSettings(room.settings || DEFAULT_SETTINGS);
      setChatMessages(room.chat || []);
      setTopicState({ proposedTopics: room.proposedTopics || [], topicVotes: room.topicVotes || {} });
      setError(null);
      setScreen("lobby");
    });
    socket.on("playerList", setPlayers);
    socket.on("playerJoined", ({ name }) => showToast(`${name} joined`, "info"));
    socket.on("playerLeft", ({ name }) => showToast(`${name} left`, "warn"));
    socket.on("topicVotingPhase", (data) => {
      setTopicVotingData(data);
      setTopicState({ proposedTopics: [], topicVotes: {} });
      setScreen("topicVoting");
    });
    socket.on("topicsUpdated", (data) => {
      setTopicState(data);
    });
    socket.on("drawingPhase", (data) => {
      setDrawingData(data);
      setVotingData(null);
      setLeaderboardData(null);
      setTopicVotingData(null);
      setScreen("drawing");
    });
    socket.on("votingPhase", (data) => {
      setVotingData(data);
      setScreen("voting");
    });
    socket.on("leaderboard", (data) => {
      setLeaderboardData(data);
      setScreen("leaderboard");
    });
    socket.on("chatMessage", (message) => {
      setChatMessages((prev) => [...prev, message].slice(-100));
    });
    socket.on("error", (msg) => {
      setError(msg);
      showToast(msg, "error");
    });
    socket.on("connect_error", () => showToast("Unable to connect to server.", "error"));
    return () => socket.disconnect();
  }, [playerToken]);

  useEffect(() => { if (playerName) localStorage.setItem("drawvotePlayerName", playerName); }, [playerName]);
  useEffect(() => { if (playerAvatar) localStorage.setItem("drawvotePlayerAvatar", playerAvatar); }, [playerAvatar]);

  const socket = socketRef.current;
  const handlers = {
    createRoom: (name, password, settings) => {
      socket?.emit("createRoom", { roomName: name, password, settings, playerName: playerName || undefined, playerAvatar, token: playerToken });
    },
    joinRoom: (id, password) => {
      setError(null);
      socket?.emit("joinRoom", { roomId: id, password, playerName: playerName || undefined, playerAvatar, token: playerToken });
    },
    startGame: () => socket?.emit("startGame"),
    submitDrawing: (dataURL) => socket?.emit("submitDrawing", { dataURL }),
    submitVote: (targetId, score) => socket?.emit("submitVote", { targetId, score }),
    nextRound: () => socket?.emit("nextRound"),
    restartGame: () => socket?.emit("restartGame"),
    sendMessage: (text) => socket?.emit("chatMessage", { text }),
    proposeTopic: (topic) => socket?.emit("proposeTopic", { topic }),
    voteForTopic: (topic) => socket?.emit("voteForTopic", { topic }),
    copyLink: () => {
      if (!roomId) { showToast("No room to copy yet.", "warn"); return; }
      const link = `${window.location.origin}?room=${roomId}`;
      navigator.clipboard.writeText(link)
        .then(() => showToast("Invite link copied! 🔗", "info"))
        .catch(() => showToast("Unable to copy link.", "warn"));
    },
  };

  const isHost = myPlayer && players.find((p) => p.id === myPlayer.id)?.isHost;

  return (
    <div className="min-h-screen relative" style={{ background: "var(--bg)" }}>
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold anim-pop max-w-xs
          ${toast.type === "error" ? "bg-accent2 text-white" : toast.type === "warn" ? "bg-yellow-500/90 text-ink" : "bg-accent text-ink"}`}
          style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
          {toast.msg}
        </div>
      )}

      {screen === "home" && (
        <HomePage rooms={rooms} onCreateRoom={handlers.createRoom} onJoinRoom={handlers.joinRoom}
          error={error} playerName={playerName} playerAvatar={playerAvatar}
          onSetPlayerName={setPlayerName} onSetPlayerAvatar={setPlayerAvatar} />
      )}
      {screen === "lobby" && (
        <LobbyPage players={players} myPlayer={myPlayer} isHost={isHost}
          onStartGame={handlers.startGame} error={error} roomId={roomId}
          roomName={roomName} roomSettings={roomSettings}
          chatMessages={chatMessages} onSendMessage={handlers.sendMessage}
          onCopyLink={handlers.copyLink} />
      )}
      {screen === "topicVoting" && topicVotingData && (
        <TopicVotingPage data={topicVotingData} topicState={topicState}
          myPlayer={myPlayer} onProposeTopic={handlers.proposeTopic}
          onVoteForTopic={handlers.voteForTopic} players={players}
          chatMessages={chatMessages} onSendMessage={handlers.sendMessage} />
      )}
      {screen === "drawing" && drawingData && (
        <DrawingPage data={drawingData} onSubmit={handlers.submitDrawing}
          myPlayer={myPlayer} roomSettings={roomSettings}
          chatMessages={chatMessages} onSendMessage={handlers.sendMessage} />
      )}
      {screen === "voting" && votingData && (
        <VotingPage data={votingData} myPlayer={myPlayer} onVote={handlers.submitVote}
          roomSettings={roomSettings} chatMessages={chatMessages}
          onSendMessage={handlers.sendMessage} />
      )}
      {screen === "leaderboard" && leaderboardData && (
        <LeaderboardPage data={leaderboardData} isHost={isHost}
          onNextRound={handlers.nextRound} onRestartGame={handlers.restartGame}
          roomSettings={roomSettings} myPlayer={myPlayer} />
      )}
    </div>
  );
}
