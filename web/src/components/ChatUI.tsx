import { useState, useRef, useCallback } from "react";
import { streamMessage } from "../lib/api";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

export interface Message {
  role: "user" | "assistant";
  text: string;
}

const sessionId = crypto.randomUUID();

export default function ChatUI() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hello! I'm the HR Policy Copilot. I can answer questions about company policies \u2014 benefits, leave, conduct, onboarding, remote work, and more. What would you like to know?" }
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamingRef = useRef(false);

  const handleSend = useCallback(
    async (text: string) => {
      if (streamingRef.current) return;
      streamingRef.current = true;
      setIsStreaming(true);

      setMessages((prev) => [...prev, { role: "user", text }]);
      setMessages((prev) => [...prev, { role: "assistant", text: "" }]);

      try {
        for await (const chunk of streamMessage(text, sessionId)) {
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            updated[updated.length - 1] = { ...last, text: last.text + chunk };
            return updated;
          });
        }
      } catch (err) {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: "Sorry, something went wrong. Please try again.",
          };
          return updated;
        });
        console.error(err);
      } finally {
        streamingRef.current = false;
        setIsStreaming(false);
      }
    },
    []
  );

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <MessageList messages={messages} isStreaming={isStreaming} />
      <MessageInput onSend={handleSend} disabled={isStreaming} />
    </div>
  );
}
