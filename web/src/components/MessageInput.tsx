import { useState, type KeyboardEvent } from "react";

interface Props {
  onSend: (text: string) => void;
  disabled: boolean;
}

export default function MessageInput({ onSend, disabled }: Props) {
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div style={{ padding: 16, borderTop: "1px solid #e0e0e0", display: "flex", gap: 8 }}>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask about HR policies..."
        disabled={disabled}
        rows={2}
        style={{
          flex: 1,
          resize: "none",
          padding: "10px 12px",
          borderRadius: 8,
          border: "1px solid #ccc",
          fontFamily: "inherit",
          fontSize: "0.95rem",
        }}
      />
      <button
        onClick={submit}
        disabled={disabled || !value.trim()}
        style={{
          padding: "0 20px",
          borderRadius: 8,
          border: "none",
          background: disabled || !value.trim() ? "#ccc" : "#0071e3",
          color: "#fff",
          cursor: disabled ? "not-allowed" : "pointer",
          fontWeight: 600,
        }}
      >
        Send
      </button>
    </div>
  );
}
