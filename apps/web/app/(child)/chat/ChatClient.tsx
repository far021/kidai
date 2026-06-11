"use client";
import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function ChatClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || streaming) return;

    setInput("");
    setError("");
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content };
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, userMsg, { id: assistantId, role: "assistant", content: "" }]);
    setStreaming(true);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });

    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({})) as { error?: string };
      setError(data.error ?? "Something went wrong. Please try again.");
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      setStreaming(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        const line = part.replace(/^data: /, "");
        if (!line) continue;
        try {
          const parsed = JSON.parse(line) as { token?: string; done?: boolean };
          if (parsed.token) {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + parsed.token! } : m))
            );
          }
          if (parsed.done) setStreaming(false);
        } catch { /* malformed chunk */ }
      }
    }
    setStreaming(false);
  }

  return (
    <div className="flex h-screen flex-col bg-gradient-to-b from-spark-50 to-white">
      {/* Header */}
      <header className="flex items-center gap-3 border-b bg-white px-4 py-3 shadow-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-spark-100 text-2xl">🤖</div>
        <div>
          <p className="font-bold text-spark-700">Spark</p>
          <p className="text-xs text-gray-400">Your AI learning friend</p>
        </div>
        <a
          href="/learn"
          className="ml-auto rounded-lg bg-spark-100 px-3 py-1.5 text-sm font-medium text-spark-700 hover:bg-spark-200"
        >
          📚 Lessons
        </a>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center mt-16">
            <div className="text-6xl">🤖</div>
            <p className="mt-4 text-xl font-bold text-spark-600">Hi! I am Spark!</p>
            <p className="mt-1 text-gray-500">Ask me anything about technology and AI!</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {["What is AI?", "How do robots work?", "What is coding?", "How does the internet work?"].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="rounded-full bg-spark-100 px-4 py-2 text-sm text-spark-700 hover:bg-spark-200 transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
            {msg.role === "assistant" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-spark-100 text-lg">🤖</div>
            )}
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-spark-500 text-white rounded-tr-sm"
                  : "bg-gray-100 text-gray-800 rounded-tl-sm"
              }`}
            >
              {msg.content || (
                msg.role === "assistant" && streaming ? (
                  <span className="inline-flex gap-1">
                    <span className="animate-bounce">●</span>
                    <span className="animate-bounce [animation-delay:0.15s]">●</span>
                    <span className="animate-bounce [animation-delay:0.3s]">●</span>
                  </span>
                ) : null
              )}
            </div>
          </div>
        ))}

        {error && <p className="text-center text-sm text-red-500">{error}</p>}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t bg-white px-4 py-3">
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Spark something…"
            disabled={streaming}
            className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-spark-500 focus:outline-none focus:ring-1 focus:ring-spark-500 disabled:bg-gray-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || streaming}
            className="rounded-xl bg-spark-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-spark-600 disabled:opacity-50 transition"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
