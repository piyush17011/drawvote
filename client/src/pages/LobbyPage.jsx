import { useState } from "react";
import ChatPanel from "../components/ChatPanel";

function formatDuration(s) {
  if (!s) return "—";
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

export default function LobbyPage({ players, myPlayer, isHost, onStartGame, error, roomId, roomName, roomSettings, chatMessages, onSendMessage, onCopyLink }) {
  const [chatCollapsed, setChatCollapsed] = useState(false);

  return (
    <div className="min-h-screen px-4 py-6" style={{ background: "var(--bg)" }}>
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Header */}
        <div className="card p-5 anim-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="label">Lobby</p>
              <h1 className="font-display text-5xl mt-1 tracking-wide" style={{ color: "var(--paper)" }}>
                {roomName || "DrawVote Room"}
              </h1>
              <p className="text-sm mt-1 font-mono" style={{ color: "var(--muted)" }}>
                ID: <span style={{ color: "var(--accent)" }}>{roomId}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={onCopyLink} className="btn-ghost">🔗 Invite Link</button>
              {isHost && (
                <button onClick={onStartGame} className="btn-primary glow-pulse">
                  🎮 Start Game
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl text-sm font-medium"
            style={{ background: "rgba(255,77,109,0.12)", border: "1px solid rgba(255,77,109,0.3)", color: "#ff8fa3" }}>
            ⚠ {error}
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          {/* Players */}
          <div className="card p-5 anim-fade-up stagger-1">
            <p className="label mb-4">Players — {players.length} joined</p>
            <div className="space-y-2">
              {players.map((player, i) => (
                <div key={player.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl"
                  style={{
                    background: player.id === myPlayer?.id ? "rgba(232,255,71,0.06)" : "var(--surface)",
                    border: `1px solid ${player.id === myPlayer?.id ? "rgba(232,255,71,0.25)" : "var(--border)"}`,
                    animation: `fadeUp 0.3s ease forwards ${i * 0.05}s`,
                    opacity: 0,
                  }}>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{player.avatar || "🎨"}</span>
                    <div>
                      <p className="font-semibold text-sm" style={{ color: "var(--paper)" }}>
                        {player.name}
                        {player.id === myPlayer?.id && <span className="ml-2 text-xs" style={{ color: "var(--muted)" }}>(you)</span>}
                      </p>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>{player.score ?? 0} pts</p>
                    </div>
                  </div>
                  {player.isHost && (
                    <span className="text-xs px-2 py-1 rounded-full font-bold"
                      style={{ background: "rgba(232,255,71,0.15)", color: "var(--accent)" }}>
                      HOST
                    </span>
                  )}
                </div>
              ))}
              {players.length < 2 && (
                <div className="text-center py-4 text-sm" style={{ color: "var(--muted)" }}>
                  Waiting for at least one more player...
                </div>
              )}
            </div>
          </div>

          {/* Settings */}
          <div className="space-y-4">
            <div className="card p-5 anim-fade-up stagger-2">
              <p className="label mb-4">Game Settings</p>
              <div className="space-y-3">
                {[
                  { label: "Mode", value: roomSettings?.gameMode === "blitz" ? "⚡ Blitz" : "🏆 Championship" },
                  { label: "Rounds", value: roomSettings?.gameMode === "blitz" ? "1" : `${roomSettings?.maxRounds ?? 3}` },
                  { label: "Draw Time", value: formatDuration(roomSettings?.drawDuration) },
                  { label: "Topic", value: roomSettings?.customTopic || roomSettings?.promptCategory || "any" },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between items-center py-2.5 px-3 rounded-lg"
                    style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{item.label}</span>
                    <span className="text-sm font-semibold" style={{ color: "var(--paper)" }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <ChatPanel
              messages={chatMessages}
              onSendMessage={onSendMessage}
              currentUser={myPlayer?.name}
              collapsed={chatCollapsed}
              onToggle={() => setChatCollapsed((v) => !v)}
            />
          </div>
        </div>

        {!isHost && (
          <div className="text-center py-3 text-sm" style={{ color: "var(--muted)" }}>
            Waiting for host to start the game...
          </div>
        )}
      </div>
    </div>
  );
}
