import ChatUI from "./components/ChatUI";

export default function App() {
  return (
    <div style={{ maxWidth: 768, margin: "0 auto", height: "100dvh", display: "flex", flexDirection: "column", background: "#fafafa" }}>
      <h1 style={{ padding: "14px 16px", margin: 0, fontSize: "1.25rem", background: "#1a1a2e", color: "#ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }}>HR Policy Copilot</h1>
      <ChatUI />
    </div>
  );
}
