import ChatUI from "./components/ChatUI";

export default function App() {
  return (
    <div style={{ maxWidth: 768, margin: "0 auto", height: "100dvh", display: "flex", flexDirection: "column" }}>
      <h1 style={{ padding: "16px 16px 0", margin: 0, fontSize: "1.25rem" }}>HR Policy Copilot</h1>
      <ChatUI />
    </div>
  );
}
