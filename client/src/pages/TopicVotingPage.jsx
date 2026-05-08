import { useEffect, useRef, useState } from "react";
import ChatPanel from "../components/ChatPanel";

export default function TopicVotingPage({ data, topicState, myPlayer, onProposeTopic, onVoteForTopic, players, chatMessages, onSendMessage }) {
  const [myProposal, setMyProposal] = useState("");
  const [myVote, setMyVote] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [chatCollapsed, setChatCollapsed] = useState(true);
  const inputRef = useRef(null);

  useEffect(() => {
    setTimeLeft(30);
    const interval = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [data]);

  const handlePropose = () => {
    const t = myProposal.trim();
    if (!t) return;
    onProposeTopic(t);
    setMyProposal("");
  };

  const handleVote = (topic) => {
    setMyVote(topic);
    onVoteForTopic(topic);
  };

  const { proposedTopics = [], topicVotes = {} } = topicState;
  const voteCounts = {};
  proposedTopics.forEach((t) => { voteCounts[t] = 0; });
  Object.values(topicVotes).forEach((t) => { if (voteCounts[t] !== undefined) voteCounts[t]++; });
  const totalVotes = Object.keys(topicVotes).length;
  const totalPlayers = players.length;
  const timerPct = (timeLeft / 30) * 100;
  const timerColor = timeLeft > 10 ? "var(--accent3)" : timeLeft > 5 ? "var(--accent)" : "var(--accent2)";

  return (
    <div className="min-h-screen px-4 py-6" style={{ background: "var(--bg)" }}>
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Header */}
        <div className="card p-5 anim-fade-up">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="label">Round {data.round} of {data.maxRounds}</p>
              <h2 className="font-display text-4xl mt-1" style={{ color: "var(--paper)" }}>PICK A TOPIC</h2>
              <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>Propose and vote — highest votes wins</p>
            </div>
            <div className="text-right">
              <p className="label">Time Left</p>
              <p className="font-display text-5xl" style={{ color: timerColor }}>{timeLeft}</p>
            </div>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface)" }}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${timerPct}%`, background: timerColor }} />
          </div>
          <p className="text-xs mt-2 text-right" style={{ color: "var(--muted)" }}>
            {totalVotes} / {totalPlayers} voted
          </p>
        </div>

        {/* Propose input */}
        <div className="card p-5 anim-fade-up stagger-1">
          <p className="label mb-3">Propose a topic</p>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={myProposal}
              onChange={(e) => setMyProposal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handlePropose()}
              placeholder="e.g. A samurai cat at sunset..."
              className="input-base flex-1"
              maxLength={100}
            />
            <button onClick={handlePropose} className="btn-primary shrink-0">Propose</button>
          </div>
        </div>

        {/* Topics list */}
        {proposedTopics.length > 0 && (
          <div className="card p-5 anim-fade-up stagger-2">
            <p className="label mb-3">Vote for a topic</p>
            <div className="space-y-2">
              {proposedTopics.map((topic) => {
                const count = voteCounts[topic] || 0;
                const isVoted = myVote === topic;
                const barPct = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
                return (
                  <button
                    key={topic}
                    onClick={() => !myVote && handleVote(topic)}
                    disabled={!!myVote}
                    className="w-full text-left p-4 rounded-xl transition-all duration-200"
                    style={{
                      background: isVoted ? "rgba(232,255,71,0.1)" : "var(--surface)",
                      border: `1.5px solid ${isVoted ? "var(--accent)" : "var(--border)"}`,
                      cursor: myVote ? "default" : "pointer",
                    }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm" style={{ color: isVoted ? "var(--accent)" : "var(--paper)" }}>
                        {isVoted && "✓ "}{topic}
                      </span>
                      <span className="text-xs font-bold" style={{ color: "var(--muted)" }}>
                        {count} vote{count !== 1 ? "s" : ""}
                      </span>
                    </div>
                    {myVote && (
                      <div className="h-1 rounded-full overflow-hidden" style={{ background: "var(--card)" }}>
                        <div className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${barPct}%`, background: isVoted ? "var(--accent)" : "var(--muted)" }} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {proposedTopics.length === 0 && (
          <div className="card p-8 text-center anim-fade-up stagger-2">
            <div className="text-4xl mb-2">💭</div>
            <p style={{ color: "var(--muted)" }}>No topics proposed yet. Be the first!</p>
          </div>
        )}

        <ChatPanel messages={chatMessages} onSendMessage={onSendMessage}
          currentUser={myPlayer?.name} collapsed={chatCollapsed}
          onToggle={() => setChatCollapsed((v) => !v)} />
      </div>
    </div>
  );
}
