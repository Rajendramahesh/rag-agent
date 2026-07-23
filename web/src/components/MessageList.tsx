import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import type { Message } from "./ChatUI";

interface Props {
  messages: Message[];
  isStreaming: boolean;
}

export default function MessageList({ messages, isStreaming }: Props) {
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
        .thinking-dots { display: flex; gap: 4px; padding: 4px 0; }
        .thinking-dots span {
          width: 8px; height: 8px; border-radius: 50%;
          background: #6366f1; opacity: 0.4;
          animation: dot-pulse 1.4s ease-in-out infinite;
        }
        .thinking-dots span:nth-child(2) { animation-delay: 0.2s; }
        .thinking-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes dot-pulse {
          0%, 80%, 100% { opacity: 0.4; transform: scale(1); }
          40% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
      {messages.map((msg, i) => (
        <div
          key={i}
          style={{
            alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
            background: msg.role === "user" ? "#1a1a2e" : "#ffffff",
            color: msg.role === "user" ? "#ffffff" : "#1e1e1e",
            padding: "10px 14px",
            borderRadius: 12,
            maxWidth: "80%",
            whiteSpace: msg.role === "user" ? "pre-wrap" : undefined,
            wordBreak: "break-word",
            lineHeight: 1.5,
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}
        >
          {msg.role === "assistant" && msg.text === "" && isStreaming ? (
            <div className="thinking-dots">
              <span /><span /><span />
            </div>
          ) : msg.role === "user" ? (
            msg.text
          ) : (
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
