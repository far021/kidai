"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { SparkAvatar, LoadingDots } from "@kidai/ui";
import type { Sender } from "@kidai/db";

interface UIMessage {
  id: string;
  content: string;
  sender: Sender;
  flagged: boolean;
  flagReason: string | null;
  createdAt: string;
  isStreaming?: boolean;
}

interface ChatInterfaceProps {
  childName: string;
  initialMessages: UIMessage[];
}

export function ChatInterface({ childName, initialMessages }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<UIMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || isSubmitting) return;

    setInput("");
    setIsSubmitting(true);

    const userMsgId = crypto.randomUUID();
    const aiMsgId = crypto.randomUUID();
    const now = new Date().toISOString();

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        content,
        sender: "USER",
        flagged: false,
        flagReason: null,
        createdAt: now,
      },
      {
        id: aiMsgId,
        content: "",
        sender: "AI",
        flagged: false,
        flagReason: null,
        createdAt: now,
        isStreaming: true,
      },
    ]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content }),
      });

      if (!response.ok || !response.body) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  content: "Oops! Something went wrong. Please try again!",
                  isStreaming: false,
                }
              : m
          )
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Split on SSE message boundaries (\n\n)
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const raw = part.slice(6).trim();
          if (raw === "[DONE]") break;
          try {
            const parsed = JSON.parse(raw) as { token?: string };
            if (parsed.token) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? { ...m, content: m.content + parsed.token }
                    : m
                )
              );
            }
          } catch {
            // skip malformed SSE frame
          }
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? {
                ...m,
                content:
                  "I could not connect. Please check your internet and try again!",
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === aiMsgId ? { ...m, isStreaming: false } : m))
      );
      setIsSubmitting(false);
      inputRef.current?.focus();
    }
  }, [input, isSubmitting]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div className="flex h-screen flex-col bg-violet-50">
      {/* ── Header ── */}
      <header className="flex items-center gap-3 border-b border-violet-100 bg-white px-4 py-3 shadow-sm">
        <SparkAvatar size={40} />
        <div>
          <p className="text-xl font-bold text-violet-700">Spark</p>
          <p className="text-sm text-gray-500">Your tech learning buddy</p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-sm text-gray-400">Hi, {childName}! 👋</p>
        </div>
      </header>

      {/* ── Messages ── */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 && (
          <div className="mt-16 flex flex-col items-center gap-4 text-center">
            <SparkAvatar size={80} />
            <p className="text-2xl font-bold text-violet-700">Hello, {childName}!</p>
            <p className="max-w-xs text-lg text-gray-500">
              I am Spark, your AI learning buddy! Ask me anything about technology. 🚀
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        <div ref={bottomRef} />
      </main>

      {/* ── Input bar ── */}
      <footer className="border-t border-violet-100 bg-white px-4 py-4">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSubmitting}
            placeholder="Ask Spark anything about tech…"
            autoComplete="off"
            aria-label="Message to Spark"
            className="flex-1 rounded-3xl border-2 border-violet-200 bg-violet-50 px-5 py-3 text-lg focus:border-violet-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isSubmitting || !input.trim()}
            aria-label="Send message"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40"
          >
            <SendIcon />
          </button>
        </form>
      </footer>
    </div>
  );
}

function MessageBubble({ message }: { message: UIMessage }) {
  const isChild = message.sender === "USER";
  const isEmpty = message.content === "" && message.isStreaming;

  return (
    <div className={`mb-5 flex ${isChild ? "justify-end" : "justify-start"} gap-2`}>
      {!isChild && (
        <div className="mt-1 shrink-0">
          <SparkAvatar size={32} />
        </div>
      )}
      <div className={`max-w-[78%] ${isChild ? "items-end" : "items-start"} flex flex-col`}>
        <div
          className={`rounded-3xl px-5 py-3 text-lg leading-relaxed ${
            isChild
              ? "rounded-br-md bg-violet-600 text-white"
              : "rounded-bl-md bg-white text-gray-800 shadow-sm"
          }`}
        >
          {isEmpty ? (
            <LoadingDots />
          ) : (
            <span>
              {message.content}
              {message.isStreaming && (
                <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-current" />
              )}
            </span>
          )}
        </div>

        <div
          className={`mt-1 flex items-center gap-1.5 text-xs text-gray-400 ${
            isChild ? "justify-end" : "justify-start"
          }`}
        >
          <span>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      width={22}
      height={22}
    >
      <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
    </svg>
  );
}
