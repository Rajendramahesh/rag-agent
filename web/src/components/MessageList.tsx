import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import type { Message } from "./ChatUI";

interface Props {
  messages: Message[];
}

export default function MessageList({ messages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <style>{`
        .assistant-markdown p,
        .assistant-markdown ul,
        .assistant-markdown ol,
        .assistant-markdown h1,
        .assistant-markdown h2,
        .assistant-markdown h3,
        .assistant-markdown h4 { margin: 0.4em 0; }
        .assistant-markdown p:first-child,
        .assistant-markdown h1:first-child,
        .assistant-markdown h2:first-child,
        .assistant-markdown h3:first-child { margin-top: 0; }
        .assistant-markdown p:last-child,
        .assistant-markdown ul:last-child,
        .assistant-markdown ol:last-child { margin-bottom: 0; }
        .assistant-markdown ul, .assistant-markdown ol { padding-left: 1.5em; }
        .assistant-markdown code { background: rgba(0,0,0,0.07); padding: 0.15em 0.3em; border-radius: 3px; font-size: 0.9em; }
        .assistant-markdown pre { background: rgba(0,0,0,0.07); padding: 0.6em; border-radius: 6px; overflow-x: auto; }
        .assistant-markdown pre code { background: none; padding: 0; }
      `}</style>
      {messages.length === 0 && (
        <p style={{ color: "#888", textAlign: "center", marginTop: 64 }}>
          Ask a question about HR policies to get started.
        </p>
      )}
      {messages.map((msg, i) => (
        <div
          key={i}
          style={{
            alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
            background: msg.role === "user" ? "#0071e3" : "#f0f0f0",
            color: msg.role === "user" ? "#fff" : "#222",
            padding: "10px 14px",
            borderRadius: 12,
            maxWidth: "80%",
            whiteSpace: msg.role === "user" ? "pre-wrap" : undefined,
            wordBreak: "break-word",
            lineHeight: 1.5,
          }}
        >
          {msg.role === "user" ? msg.text : (
            <div className="assistant-markdown">
              <ReactMarkdown>{msg.text}</ReactMarkdown>
            </div>
          )}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
