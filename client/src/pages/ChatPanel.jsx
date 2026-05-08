import { useEffect, useRef, useState } from "react";

export default function ChatPanel({ messages = [], onSendMessage, currentUser, collapsed, onToggle }) {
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

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div className="card flex flex-col overflow-hidden" style={{ height: collapsed ? "48px" : "320px", transition: "height 0.25s ease" }}>
      {/* Header */}
      <button
        onClick={onToggle}
        className="flex items-center justify-between px-4 py-3 w-full shrink-0"
        style={{ borderBottom: collapsed ? "none" : "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold" style={{ color: "var(--paper)" }}>💬 Chat</span>
          {messages.length > 0 && (
            <span className="text-xs px-1.5 py-0.5 rounded-full font-mono"
              style={{ background: "var(--accent)", color: "var(--ink)" }}>
              {messages.length}
            </span>
          )}
        </div>
        <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>{collapsed ? "▲" : "▼"}</span>
      </button>

      {!collapsed && (
        <>
          {/* Messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
            {messages.length === 0 ? (
              <div className="text-center py-8" style={{ color: "var(--muted)", fontSize: "0.8rem" }}>
                No messages yet. Say hi! 👋
              </div>
            ) : (
              messages.map((msg) => {
                const isSystem = msg.senderId === "system";
                const isMe = msg.senderName === currentUser;
                return (
                  <div key={msg.id} className={`flex gap-2 items-start ${isMe ? "flex-row-reverse" : ""}`}>
                    {!isSystem && (
                      <div className="text-lg shrink-0 leading-none mt-0.5">{msg.avatar || "🎨"}</div>
                    )}
                    <div className={`min-w-0 max-w-[80%] ${isSystem ? "w-full" : ""}`}>
                      {!isSystem && !isMe && (
                        <p className="text-xs font-semibold mb-0.5" style={{ color: "var(--muted)" }}>
                          {msg.senderName}
                        </p>
                      )}
                      <div className={`px-3 py-1.5 rounded-xl text-sm break-words leading-snug
                        ${isSystem ? "text-center italic w-full rounded-lg py-1" : isMe ? "rounded-tr-sm" : "rounded-tl-sm"}`}
                        style={{
                          background: isSystem ? "transparent" : isMe ? "var(--accent)" : "var(--surface)",
                          color: isSystem ? "var(--muted)" : isMe ? "var(--ink)" : "var(--paper)",
                          border: isSystem ? "none" : "1px solid var(--border)",
                          fontSize: isSystem ? "0.72rem" : "0.82rem",
                        }}>
                        {msg.text}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Input */}
          <div className="px-3 pb-3 pt-2 flex gap-2 shrink-0" style={{ borderTop: "1px solid var(--border)" }}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Say something..."
              maxLength={200}
              className="input-base flex-1"
              style={{ padding: "0.5rem 0.75rem", fontSize: "0.8rem" }}
            />
            <button onClick={handleSend} className="btn-primary" style={{ padding: "0.5rem 0.85rem", fontSize: "0.8rem" }}>
              ↑
            </button>
          </div>
        </>
      )}
    </div>
  );
}
