import { useState } from "react";
import ChatPanel from "../components/ChatPanel";

export default function VotingPage({ data, myPlayer, onVote, roomSettings, chatMessages, onSendMessage }) {
  const [votes, setVotes] = useState({});
  const [submitted, setSubmitted] = useState({});
  const [viewing, setViewing] = useState(null);
  const [chatCollapsed, setChatCollapsed] = useState(true);

  const { drawings = [], round, maxRounds, prompt } = data;

  const handleVote = (ownerId, score) => {
    setVotes((v) => ({ ...v, [ownerId]: score }));
  };

  const handleSubmit = (ownerId) => {
    if (submitted[ownerId] || votes[ownerId] == null) return;
    onVote(ownerId, votes[ownerId]);
    setSubmitted((s) => ({ ...s, [ownerId]: true }));
  };

  const isMe = (id) => id === myPlayer?.id;
  const myDrawings = drawings.filter((d) => isMe(d.ownerId));
  const othersDrawings = drawings.filter((d) => !isMe(d.ownerId));
  const allVoted = othersDrawings.every((d) => submitted[d.ownerId]);

  return (
    <div className="min-h-screen px-4 py-6" style={{ background: "var(--bg)" }}>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="card p-5 anim-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="label">Round {round} of {maxRounds}</p>
                <span className="label">· Voting Phase</span>
              </div>
              <h2 className="font-display text-4xl mt-1" style={{ color: "var(--paper)" }}>
                CAST YOUR VOTES
              </h2>
              <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
                Prompt: <span style={{ color: "var(--paper)" }}>{prompt}</span>
              </p>
            </div>
            {allVoted && (
              <div className="px-4 py-2 rounded-xl text-sm font-bold"
                style={{ background: "rgba(77,255,180,0.12)", border: "1px solid rgba(77,255,180,0.3)", color: "var(--accent3)" }}>
                ✓ All votes submitted!
              </div>
            )}
          </div>
        </div>

        {/* My drawing */}
        {myDrawings.length > 0 && (
          <div className="anim-fade-up stagger-1">
            <p className="label mb-2">Your Drawing</p>
            <div className="card p-3">
              <img src={myDrawings[0].dataURL} alt="your drawing"
                className="w-full rounded-lg object-contain max-h-40"
                style={{ background: "#fff" }} />
              <p className="text-xs mt-2 text-center" style={{ color: "var(--muted)" }}>
                Others are voting on this now
              </p>
            </div>
          </div>
        )}

        {/* Others' drawings */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {othersDrawings.map((d, i) => {
            const score = votes[d.ownerId];
            const isSubmitted = submitted[d.ownerId];
            return (
              <div key={d.ownerId} className="card overflow-hidden anim-fade-up"
                style={{ animationDelay: `${i * 0.06}s`, opacity: 0 }}>
                {/* Drawing */}
                <div className="relative group cursor-zoom-in" onClick={() => setViewing(d)}>
                  <img src={d.dataURL} alt={`${d.ownerName}'s drawing`}
                    className="w-full object-contain"
                    style={{ maxHeight: "220px", background: "#fff" }} />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: "rgba(8,11,18,0.5)" }}>
                    <span className="text-sm font-bold" style={{ color: "var(--paper)" }}>🔍 View Full</span>
                  </div>
                  {isSubmitted && (
                    <div className="absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold"
                      style={{ background: "var(--accent)", color: "var(--ink)" }}>
                      ✓ {score}/10
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">{d.ownerAvatar || "🎨"}</span>
                    <p className="font-bold text-sm" style={{ color: "var(--paper)" }}>{d.ownerName}</p>
                  </div>

                  {!isSubmitted ? (
                    <>
                      <p className="label mb-2">Your Score</p>
                      {/* Score buttons */}
                      <div className="grid grid-cols-5 gap-1 mb-3">
                        {[1,2,3,4,5,6,7,8,9,10].map((s) => (
                          <button key={s} onClick={() => handleVote(d.ownerId, s)}
                            className="py-1.5 rounded-lg text-sm font-bold transition-all"
                            style={{
                              background: score === s ? "var(--accent)" : "var(--surface)",
                              color: score === s ? "var(--ink)" : "var(--muted)",
                              border: `1px solid ${score === s ? "var(--accent)" : "var(--border)"}`,
                              transform: score === s ? "scale(1.08)" : "scale(1)",
                            }}>
                            {s}
                          </button>
                        ))}
                      </div>
                      {/* Score bar */}
                      {score != null && (
                        <div className="mb-3 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface)" }}>
                          <div className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${score * 10}%`,
                              background: score >= 8 ? "var(--accent3)" : score >= 5 ? "var(--accent)" : "var(--accent2)",
                            }} />
                        </div>
                      )}
                      <button onClick={() => handleSubmit(d.ownerId)}
                        disabled={score == null}
                        className="btn-primary w-full"
                        style={{ opacity: score == null ? 0.4 : 1, padding: "0.5rem" }}>
                        {score == null ? "Select a score" : `Submit ${score}/10`}
                      </button>
                    </>
                  ) : (
                    <div className="text-center py-3">
                      <div className="text-3xl font-display" style={{ color: "var(--accent)" }}>{score}/10</div>
                      <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>Vote submitted ✓</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {othersDrawings.length === 0 && (
          <div className="card p-10 text-center">
            <div className="text-5xl mb-3">⏳</div>
            <p style={{ color: "var(--muted)" }}>No other drawings to vote on.</p>
          </div>
        )}

        <ChatPanel messages={chatMessages} onSendMessage={onSendMessage}
          currentUser={myPlayer?.name} collapsed={chatCollapsed}
          onToggle={() => setChatCollapsed((v) => !v)} />
      </div>

      {/* Fullscreen lightbox */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.9)", backdropFilter: "blur(6px)" }}
          onClick={() => setViewing(null)}>
          <div className="max-w-4xl w-full anim-pop" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{viewing.ownerAvatar}</span>
                <span className="font-bold" style={{ color: "var(--paper)" }}>{viewing.ownerName}</span>
              </div>
              <button onClick={() => setViewing(null)} className="btn-ghost" style={{ padding: "0.4rem 0.8rem" }}>✕ Close</button>
            </div>
            <img src={viewing.dataURL} alt="Full drawing"
              className="w-full rounded-2xl"
              style={{ maxHeight: "75vh", objectFit: "contain", background: "#fff" }} />
          </div>
        </div>
      )}
    </div>
  );
}
