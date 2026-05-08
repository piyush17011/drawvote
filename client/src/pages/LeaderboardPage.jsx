import { useState } from "react";

const MEDALS = ["🥇","🥈","🥉"];

export default function LeaderboardPage({ data, isHost, onNextRound, onRestartGame, myPlayer }) {
  const { leaderboard, round, maxRounds, isFinal, prompt } = data;
  const [viewDrawings, setViewDrawings] = useState(false);

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <div className="min-h-screen px-4 py-8" style={{ background: "var(--bg)" }}>
      <div className="mx-auto max-w-2xl space-y-6">

        {/* Header */}
        <div className="text-center anim-fade-up">
          {isFinal ? (
            <>
              <div className="text-6xl mb-2">🏆</div>
              <h1 className="font-display text-6xl tracking-wide" style={{ color: "var(--accent)" }}>
                GAME OVER
              </h1>
              <p className="mt-2" style={{ color: "var(--muted)" }}>
                Final standings after {maxRounds} round{maxRounds !== 1 ? "s" : ""}
              </p>
            </>
          ) : (
            <>
              <div className="text-5xl mb-2">📊</div>
              <h1 className="font-display text-5xl" style={{ color: "var(--paper)" }}>LEADERBOARD</h1>
              <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                Round {round} of {maxRounds} · {prompt}
              </p>
            </>
          )}
        </div>

        {/* Podium */}
        {leaderboard.length >= 2 && (
          <div className="flex items-end justify-center gap-3 px-4 anim-fade-up stagger-1">
            {/* 2nd place */}
            {top3[1] && (
              <div className="flex flex-col items-center flex-1">
                <span className="text-3xl mb-1">{top3[1].avatar || "🎨"}</span>
                <span className="text-xs font-bold truncate max-w-full text-center mb-1"
                  style={{ color: "var(--muted)" }}>{top3[1].name}</span>
                <div className="w-full rounded-t-xl flex flex-col items-center justify-center py-3"
                  style={{ height: "80px", background: "rgba(160,174,192,0.2)", border: "1px solid rgba(160,174,192,0.3)" }}>
                  <span className="text-xl">🥈</span>
                  <span className="font-display text-xl" style={{ color: "var(--paper)" }}>{top3[1].score}</span>
                </div>
              </div>
            )}
            {/* 1st place */}
            {top3[0] && (
              <div className="flex flex-col items-center flex-1">
                <span className="text-3xl mb-1">{top3[0].avatar || "🎨"}</span>
                <span className="text-xs font-bold truncate max-w-full text-center mb-1"
                  style={{ color: "var(--accent)" }}>{top3[0].name}</span>
                <div className="w-full rounded-t-xl flex flex-col items-center justify-center py-3"
                  style={{ height: "110px", background: "rgba(232,255,71,0.12)", border: "1px solid rgba(232,255,71,0.4)" }}>
                  <span className="text-2xl">🥇</span>
                  <span className="font-display text-3xl" style={{ color: "var(--accent)" }}>{top3[0].score}</span>
                </div>
              </div>
            )}
            {/* 3rd place */}
            {top3[2] && (
              <div className="flex flex-col items-center flex-1">
                <span className="text-3xl mb-1">{top3[2].avatar || "🎨"}</span>
                <span className="text-xs font-bold truncate max-w-full text-center mb-1"
                  style={{ color: "var(--muted)" }}>{top3[2].name}</span>
                <div className="w-full rounded-t-xl flex flex-col items-center justify-center py-3"
                  style={{ height: "60px", background: "rgba(205,127,50,0.15)", border: "1px solid rgba(205,127,50,0.3)" }}>
                  <span className="text-xl">🥉</span>
                  <span className="font-display text-xl" style={{ color: "#cd7f32" }}>{top3[2].score}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Full rankings */}
        <div className="card p-4 space-y-2 anim-fade-up stagger-2">
          {leaderboard.map((p, i) => (
            <div key={p.id}
              className="flex items-center gap-3 p-3 rounded-xl transition-all"
              style={{
                background: p.id === myPlayer?.id ? "rgba(232,255,71,0.06)" : "var(--surface)",
                border: `1px solid ${p.id === myPlayer?.id ? "rgba(232,255,71,0.25)" : "var(--border)"}`,
                animation: `fadeUp 0.3s ease forwards ${i * 0.05 + 0.2}s`,
                opacity: 0,
              }}>
              <span className="font-display text-xl w-8 text-center shrink-0"
                style={{ color: i < 3 ? ["var(--accent)","var(--muted)","#cd7f32"][i] : "var(--muted)" }}>
                {i < 3 ? MEDALS[i] : `${i + 1}`}
              </span>
              <span className="text-2xl shrink-0">{p.avatar || "🎨"}</span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate" style={{ color: "var(--paper)" }}>
                  {p.name}
                  {p.id === myPlayer?.id && <span className="ml-1 text-xs" style={{ color: "var(--muted)" }}>(you)</span>}
                </p>
              </div>
              <span className="font-display text-2xl shrink-0"
                style={{ color: i === 0 ? "var(--accent)" : "var(--paper)" }}>
                {p.score}
              </span>
              <span className="text-xs shrink-0" style={{ color: "var(--muted)" }}>pts</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="space-y-3 anim-fade-up stagger-3">
          {isHost ? (
            <div className="flex flex-col sm:flex-row gap-3">
              {!isFinal && (
                <button onClick={onNextRound} className="btn-primary flex-1 py-3.5 font-bold text-base">
                  Next Round 🎨
                </button>
              )}
              <button onClick={onRestartGame}
                className={`flex-1 py-3.5 font-bold text-base ${isFinal ? "btn-primary" : "btn-ghost"}`}>
                {isFinal ? "🔄 Play Again" : "↺ Restart"}
              </button>
            </div>
          ) : (
            <div className="card p-4 text-center text-sm" style={{ color: "var(--muted)" }}>
              {isFinal ? "Game over! Ask the host for a rematch." : "Waiting for host to start next round..."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
