import { useEffect, useRef, useState } from "react";

const DEFAULT_AVATARS = ["🐼", "🦊", "🐙", "🦁", "🐸", "🦋", "🐻", "🦄"];

export default function ChatPanel({ messages = [], onSendMessage, currentUser }) {
  const [text, setText] = useState("");
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setText("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="card p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted uppercase tracking-widest">Room Chat</p>
          <p className="text-sm text-paper/70">{messages.length} messages</p>
        </div>
        <div className="text-xs text-muted">{currentUser ? `You: ${currentUser}` : "Connected"}</div>
      </div>

      <div ref={listRef} className="max-h-64 overflow-y-auto space-y-3 rounded-3xl border border-white/10 bg-surface/80 p-3">
        {messages.length === 0 ? (
          <div className="text-center text-sm text-muted py-10">No messages yet. Say hello!</div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="flex gap-3 items-start">
              <div className="shrink-0 rounded-2xl bg-white/10 px-3 py-2 text-lg">{message.avatar || DEFAULT_AVATARS[message.senderName?.charCodeAt(0) % DEFAULT_AVATARS.length]}</div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <span>{message.senderName || "Guest"}</span>
                  <span className="text-muted text-xs">{new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <p className="text-sm text-paper break-words">{message.text}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex gap-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="flex-1 rounded-2xl border border-white/10 bg-surface px-4 py-3 text-sm text-paper placeholder:text-muted/50 focus:outline-none focus:border-accent"
        />
        <button onClick={handleSend} className="btn-primary px-4 py-3 text-sm">Send</button>
      </div>
    </div>
  );
}
