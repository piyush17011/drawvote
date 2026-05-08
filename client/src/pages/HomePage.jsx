import { useMemo, useState } from "react";

const AVATARS = ["🐼","🦊","🐙","🦁","🐸","🦋","🐻","🦄","🦝","🐯","🐲","🦜","🐧","🦅","🦚"];
const CATEGORIES = [
  { id: "any", label: "🎲 Anything" },
  { id: "fantasy", label: "🧙 Fantasy" },
  { id: "food", label: "🍕 Food" },
  { id: "animals", label: "🦁 Animals" },
  { id: "weird", label: "🌀 Weird" },
  { id: "portraits", label: "🎭 Portraits" },
  { id: "nature", label: "🌿 Nature" },
  { id: "vote", label: "🗳️ Let players vote" },
];

function formatDuration(s) {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

export default function HomePage({ rooms, onCreateRoom, onJoinRoom, error, playerName, playerAvatar, onSetPlayerName, onSetPlayerAvatar }) {
  const [tab, setTab] = useState("join");
  const [createName, setCreateName] = useState("");
  const [createPass, setCreatePass] = useState("");
  const [joinPass, setJoinPass] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showPassModal, setShowPassModal] = useState(false);
  const [gameMode, setGameMode] = useState("blitz");
  const [settings, setSettings] = useState({ maxRounds: 3, drawDuration: 60, promptCategory: "any", customTopic: "" });

  const durationOptions = [15,30,45,60,90,120,180,300,600,900,1800,3600];

  const handleCreate = () => {
    if (!createName.trim()) return;
    onCreateRoom(createName.trim(), createPass.trim() || null, {
      gameMode,
      maxRounds: gameMode === "blitz" ? 1 : settings.maxRounds,
      drawDuration: settings.drawDuration,
      promptCategory: settings.promptCategory,
      customTopic: settings.customTopic?.trim() || null,
    });
  };

  const handleJoinClick = (room) => {
    if (room.hasPassword) { setSelectedRoom(room); setJoinPass(""); setShowPassModal(true); }
    else onJoinRoom(room.id, null);
  };

  const activeRooms = useMemo(() => rooms.filter((r) => r.state === "lobby"), [rooms]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Hero */}
      <div className="relative overflow-hidden px-4 pt-10 pb-8 text-center">
        {/* Background grid */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 0%, black 40%, transparent 100%)",
        }} />
        <div className="relative z-10 anim-fade-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-4"
            style={{ background: "rgba(232,255,71,0.12)", color: "var(--accent)", border: "1px solid rgba(232,255,71,0.25)" }}>
            ✦ Elite Drawing Arena
          </div>
          <h1 className="font-display text-7xl md:text-8xl tracking-tight leading-none mb-2"
            style={{ color: "var(--paper)", letterSpacing: "0.02em" }}>
            DRAW<span style={{ color: "var(--accent)" }}>VOTE</span>
          </h1>
          <p style={{ color: "var(--muted)", fontSize: "1rem" }}>Draw together. Vote together. Compete.</p>
        </div>
      </div>

      <div className="flex-1 px-4 pb-10 mx-auto w-full max-w-5xl">
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">

          {/* Left column */}
          <div className="space-y-4">
            {/* Profile */}
            <div className="card p-5 anim-fade-up stagger-1">
              <p className="label mb-3">Your Profile</p>
              <div className="flex flex-col sm:flex-row gap-4">
                <input
                  value={playerName}
                  onChange={(e) => onSetPlayerName(e.target.value)}
                  placeholder="Enter your name..."
                  className="input-base flex-1"
                />
                <div className="flex flex-wrap gap-2">
                  {AVATARS.map((av) => (
                    <button key={av} onClick={() => onSetPlayerAvatar(av)}
                      className="text-xl w-10 h-10 rounded-xl transition-all duration-150"
                      style={{
                        background: playerAvatar === av ? "rgba(232,255,71,0.2)" : "var(--surface)",
                        border: `1.5px solid ${playerAvatar === av ? "var(--accent)" : "var(--border)"}`,
                        transform: playerAvatar === av ? "scale(1.12)" : "scale(1)",
                      }}>
                      {av}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tab: create / join */}
            <div className="card p-5 anim-fade-up stagger-2">
              <div className="flex gap-1 mb-5 p-1 rounded-xl" style={{ background: "var(--surface)" }}>
                {["join","create"].map((t) => (
                  <button key={t} onClick={() => setTab(t)}
                    className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-150"
                    style={{
                      background: tab === t ? "var(--card)" : "transparent",
                      color: tab === t ? "var(--paper)" : "var(--muted)",
                      border: tab === t ? "1px solid var(--border-bright)" : "1px solid transparent",
                    }}>
                    {t === "join" ? "🎮 Join Room" : "✨ Create Room"}
                  </button>
                ))}
              </div>

              {error && (
                <div className="mb-4 px-4 py-3 rounded-xl text-sm font-medium"
                  style={{ background: "rgba(255,77,109,0.12)", border: "1px solid rgba(255,77,109,0.3)", color: "#ff8fa3" }}>
                  ⚠ {error}
                </div>
              )}

              {tab === "create" ? (
                <div className="space-y-4">
                  <div>
                    <p className="label mb-2">Room Name</p>
                    <input value={createName} onChange={(e) => setCreateName(e.target.value)}
                      placeholder="My Art Battle Room" className="input-base"
                      onKeyDown={(e) => e.key === "Enter" && handleCreate()} />
                  </div>
                  <div>
                    <p className="label mb-2">Password (optional)</p>
                    <input value={createPass} onChange={(e) => setCreatePass(e.target.value)}
                      type="password" placeholder="Leave blank for public" className="input-base" />
                  </div>

                  {/* Game mode */}
                  <div>
                    <p className="label mb-2">Game Mode</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { id: "blitz", icon: "⚡", title: "Blitz", desc: "1 round, pick your time & topic" },
                        { id: "championship", icon: "🏆", title: "Championship", desc: "Multi-round, total score wins" },
                      ].map((mode) => (
                        <button key={mode.id} onClick={() => setGameMode(mode.id)}
                          className="p-4 rounded-xl text-left transition-all duration-150"
                          style={{
                            background: gameMode === mode.id ? "rgba(232,255,71,0.1)" : "var(--surface)",
                            border: `1.5px solid ${gameMode === mode.id ? "var(--accent)" : "var(--border)"}`,
                          }}>
                          <div className="text-2xl mb-1">{mode.icon}</div>
                          <div className="font-bold text-sm" style={{ color: "var(--paper)" }}>{mode.title}</div>
                          <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{mode.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rounds (championship only) */}
                  {gameMode === "championship" && (
                    <div>
                      <p className="label mb-2">Number of Rounds</p>
                      <div className="flex gap-2 flex-wrap">
                        {[2,3,4,5,7,10].map((r) => (
                          <button key={r} onClick={() => setSettings((p) => ({ ...p, maxRounds: r }))}
                            className="px-4 py-2 rounded-lg text-sm font-bold transition-all"
                            style={{
                              background: settings.maxRounds === r ? "var(--accent)" : "var(--surface)",
                              color: settings.maxRounds === r ? "var(--ink)" : "var(--muted)",
                              border: `1px solid ${settings.maxRounds === r ? "var(--accent)" : "var(--border)"}`,
                            }}>
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Draw time */}
                  <div>
                    <p className="label mb-2">Draw Time — <span style={{ color: "var(--accent)" }}>{formatDuration(settings.drawDuration)}</span></p>
                    <input type="range" min="15" max="3600" step="15"
                      value={settings.drawDuration}
                      onChange={(e) => setSettings((p) => ({ ...p, drawDuration: Number(e.target.value) }))}
                      className="w-full accent-yellow-300"
                      style={{ accentColor: "var(--accent)" }}
                    />
                    <div className="flex justify-between text-xs mt-1" style={{ color: "var(--muted)" }}>
                      <span>15s</span><span>5m</span><span>15m</span><span>30m</span><span>1hr</span>
                    </div>
                  </div>

                  {/* Topic */}
                  <div>
                    <p className="label mb-2">Topic / Prompt Category</p>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {CATEGORIES.map((c) => (
                        <button key={c.id} onClick={() => setSettings((p) => ({ ...p, promptCategory: c.id, customTopic: "" }))}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-left transition-all"
                          style={{
                            background: settings.promptCategory === c.id ? "rgba(232,255,71,0.1)" : "var(--surface)",
                            border: `1px solid ${settings.promptCategory === c.id ? "var(--accent)" : "var(--border)"}`,
                            color: settings.promptCategory === c.id ? "var(--accent)" : "var(--muted)",
                          }}>
                          {c.label}
                        </button>
                      ))}
                    </div>
                    <div>
                      <p className="label mb-2">Custom Topic (overrides category)</p>
                      <input value={settings.customTopic} onChange={(e) => setSettings((p) => ({ ...p, customTopic: e.target.value }))}
                        placeholder="e.g. A sunset over Tokyo..." className="input-base" />
                    </div>
                  </div>

                  <button onClick={handleCreate} className="btn-primary w-full py-3 text-base font-bold">
                    Create Room →
                  </button>
                </div>
              ) : (
                <div>
                  {activeRooms.length === 0 ? (
                    <div className="text-center py-12" style={{ color: "var(--muted)" }}>
                      <div className="text-5xl mb-3">🎨</div>
                      <p className="font-semibold">No rooms yet</p>
                      <p className="text-sm mt-1">Create one and invite friends!</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                      {activeRooms.map((room) => (
                        <div key={room.id} className="flex items-center justify-between gap-3 p-4 rounded-xl transition-all"
                          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                          <div className="min-w-0">
                            <p className="font-semibold truncate" style={{ color: "var(--paper)" }}>{room.name}</p>
                            <div className="flex gap-2 mt-1 flex-wrap">
                              <span className="text-xs" style={{ color: "var(--muted)" }}>
                                👥 {room.playerCount} player{room.playerCount !== 1 ? "s" : ""}
                              </span>
                              {room.hasPassword && <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "var(--card)", color: "var(--muted)" }}>🔒</span>}
                              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "var(--card)", color: "var(--muted)" }}>
                                {room.settings?.gameMode === "blitz" ? "⚡ Blitz" : "🏆 Champ"}
                              </span>
                            </div>
                          </div>
                          <button onClick={() => handleJoinClick(room)} className="btn-primary shrink-0" style={{ padding: "0.45rem 1rem", fontSize: "0.82rem" }}>
                            Join
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4 anim-fade-up stagger-3">
            {/* Profile preview */}
            <div className="card p-5">
              <p className="label mb-3">Ready as</p>
              <div className="flex items-center gap-3">
                <div className="text-4xl">{playerAvatar}</div>
                <div>
                  <p className="font-bold" style={{ color: "var(--paper)" }}>{playerName || "Guest Player"}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>Stored in your browser</p>
                </div>
              </div>
            </div>

            {/* How to play */}
            <div className="card p-5">
              <p className="label mb-3">How it works</p>
              <div className="space-y-3">
                {[
                  { icon: "⚡", title: "Blitz", body: "One round. Everyone draws the same prompt. Vote for the best." },
                  { icon: "🏆", title: "Championship", body: "Multiple rounds. Cumulative scores. Crown the greatest artist." },
                  { icon: "🗳️", title: "Topic Voting", body: "Players propose & vote on the topic before the timer starts." },
                  { icon: "🎨", title: "Pro Canvas", body: "Full brush toolkit — pencils, pens, markers, blur, shapes & more." },
                  { icon: "💾", title: "Gallery Save", body: "Save your best drawings locally with one tap." },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <span className="text-xl shrink-0">{item.icon}</span>
                    <div>
                      <p className="text-sm font-bold" style={{ color: "var(--paper)" }}>{item.title}</p>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password modal */}
      {showPassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
          onClick={() => setShowPassModal(false)}>
          <div className="card w-full max-w-sm p-6 anim-pop" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-1" style={{ color: "var(--paper)" }}>🔒 Password Required</h3>
            <p className="text-sm mb-4" style={{ color: "var(--muted)" }}>Enter password for <strong style={{ color: "var(--paper)" }}>{selectedRoom?.name}</strong></p>
            <input value={joinPass} onChange={(e) => setJoinPass(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (onJoinRoom(selectedRoom.id, joinPass), setShowPassModal(false))}
              type="password" placeholder="Room password" autoFocus className="input-base mb-4" />
            <div className="flex gap-3">
              <button onClick={() => setShowPassModal(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => { onJoinRoom(selectedRoom.id, joinPass); setShowPassModal(false); }} className="btn-primary flex-1">Join →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
