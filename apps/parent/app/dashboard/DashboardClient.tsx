"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type ChangeEvent,
} from "react";
import { io, type Socket } from "socket.io-client";
import Link from "next/link";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Child {
  id: string;
  name: string;
  dailyMessageLimit: number;
}

interface UIMessage {
  id: string;
  childId: string;
  content: string;
  sender: "USER" | "AI";
  flagged: boolean;
  flagReason: string | null;
  createdAt: string;
}

interface MessagesResponse {
  messages: UIMessage[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  childName: string;
}

interface Filters {
  flaggedOnly: boolean;
  from: string;
  to: string;
}

interface DashboardClientProps {
  familyId: string;
  parentName: string;
  initialChildren: Child[];
}

// ── Main component ────────────────────────────────────────────────────────────

export function DashboardClient({
  familyId,
  parentName,
  initialChildren,
}: DashboardClientProps) {
  const [children, setChildren] = useState<Child[]>(initialChildren);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(
    initialChildren[0]?.id ?? null
  );
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [filters, setFilters] = useState<Filters>({ flaggedOnly: false, from: "", to: "" });
  const [liveChildren, setLiveChildren] = useState<Set<string>>(new Set());
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const liveTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // ── Socket.io ───────────────────────────────────────────────────────────────

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3000";
    const socket = io(socketUrl, { withCredentials: true });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join-family", familyId);
    });

    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("new-message", (msg: UIMessage) => {
      // Mark child as live for 5 minutes
      setLiveChildren((prev) => new Set([...prev, msg.childId]));
      const existing = liveTimers.current.get(msg.childId);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        setLiveChildren((prev) => {
          const next = new Set(prev);
          next.delete(msg.childId);
          return next;
        });
        liveTimers.current.delete(msg.childId);
      }, 5 * 60 * 1000);
      liveTimers.current.set(msg.childId, timer);

      // Append to visible messages only if viewing this child with no filters
      setSelectedChildId((currentId) => {
        if (currentId === msg.childId) {
          setFilters((currentFilters) => {
            if (!currentFilters.flaggedOnly && !currentFilters.from && !currentFilters.to) {
              setMessages((prev) => [...prev, msg]);
              setTotal((t) => t + 1);
            }
            return currentFilters;
          });
        }
        return currentId;
      });
    });

    return () => {
      socket.emit("leave-family", familyId);
      socket.disconnect();
      liveTimers.current.forEach(clearTimeout);
    };
  }, [familyId]);

  // ── Message fetching ────────────────────────────────────────────────────────

  const fetchMessages = useCallback(
    async (childId: string, pageNum: number, f: Filters, append = false) => {
      setLoadingMessages(true);
      try {
        const params = new URLSearchParams({ childId, page: String(pageNum) });
        if (f.flaggedOnly) params.set("flaggedOnly", "true");
        if (f.from) params.set("from", new Date(f.from).toISOString());
        if (f.to) params.set("to", new Date(f.to).toISOString());

        const res = await fetch(`/api/messages?${params}`);
        if (!res.ok) return;
        const data = (await res.json()) as MessagesResponse;

        setMessages((prev) => (append ? [...prev, ...data.messages] : data.messages));
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(pageNum);
      } finally {
        setLoadingMessages(false);
      }
    },
    []
  );

  // Re-fetch when child or filters change
  useEffect(() => {
    if (!selectedChildId) return;
    void fetchMessages(selectedChildId, 1, filters);
  }, [selectedChildId, filters, fetchMessages]);

  function handleChildSelect(id: string) {
    setSelectedChildId(id);
    setPage(1);
  }

  function handleFilterChange(patch: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...patch }));
  }

  function handleLoadMore() {
    if (!selectedChildId || !hasMore) return;
    void fetchMessages(selectedChildId, page + 1, filters, true);
  }

  const selectedChild = children.find((c) => c.id === selectedChildId);

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* ── Top nav ── */}
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
        <span className="text-lg font-bold text-violet-700">KidAI</span>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/children"
            className="text-sm text-gray-500 hover:text-violet-600"
          >
            Manage children
          </Link>
          <span className="text-sm text-gray-500">Hi, {parentName}</span>
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Sidebar ── */}
        <aside className="flex w-64 flex-col border-r border-gray-200 bg-white">
          <div className="px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Children
            </p>
          </div>
          <nav className="flex-1 overflow-y-auto px-2">
            {children.length === 0 && (
              <p className="px-2 py-4 text-sm text-gray-400">No children yet.</p>
            )}
            {children.map((child) => (
              <button
                key={child.id}
                onClick={() => handleChildSelect(child.id)}
                className={`mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                  selectedChildId === child.id
                    ? "bg-violet-50 text-violet-700"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="font-medium">{child.name}</span>
                {liveChildren.has(child.id) && <LiveBadge />}
              </button>
            ))}
          </nav>
          <div className="border-t border-gray-100 p-4">
            <Link
              href="/dashboard/children"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              <span>+</span> Add child
            </Link>
          </div>
        </aside>

        {/* ── Main area ── */}
        <main className="flex flex-1 flex-col overflow-hidden">
          {selectedChild ? (
            <>
              {/* Header bar */}
              <div className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {selectedChild.name}
                  </h2>
                  {liveChildren.has(selectedChild.id) && <LiveBadge large />}
                </div>
                <div className="flex items-center gap-2">
                  {socketConnected && (
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                      Connected
                    </span>
                  )}
                  <span className="text-sm text-gray-400">{total} messages</span>
                </div>
              </div>

              {/* Filter bar */}
              <FilterBar filters={filters} onChange={handleFilterChange} />

              {/* Messages list */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
                {loadingMessages && messages.length === 0 && (
                  <div className="flex items-center justify-center py-16 text-gray-400">
                    Loading…
                  </div>
                )}
                {!loadingMessages && messages.length === 0 && (
                  <div className="flex items-center justify-center py-16 text-gray-400">
                    No messages found.
                  </div>
                )}
                {messages.map((msg) => (
                  <MessageRow key={msg.id} message={msg} />
                ))}
                {hasMore && (
                  <div className="mt-4 flex justify-center">
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMessages}
                      className="rounded-xl border border-gray-200 px-5 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {loadingMessages ? "Loading…" : "Load more"}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-gray-400">
              Select a child to view their conversations.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function LiveBadge({ large = false }: { large?: boolean }) {
  return (
    <span
      className={`flex items-center gap-1 rounded-full bg-green-100 font-semibold text-green-700 ${
        large ? "px-2.5 py-0.5 text-sm" : "px-1.5 py-0.5 text-xs"
      }`}
    >
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
      LIVE
    </span>
  );
}

function FilterBar({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 bg-gray-50 px-6 py-3">
      <div className="flex items-center gap-1.5">
        <label htmlFor="filter-from" className="text-sm text-gray-500">
          From
        </label>
        <input
          id="filter-from"
          type="date"
          value={filters.from}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange({ from: e.target.value })}
          className="rounded-lg border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
      </div>
      <div className="flex items-center gap-1.5">
        <label htmlFor="filter-to" className="text-sm text-gray-500">
          To
        </label>
        <input
          id="filter-to"
          type="date"
          value={filters.to}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange({ to: e.target.value })}
          className="rounded-lg border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
        <input
          type="checkbox"
          checked={filters.flaggedOnly}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onChange({ flaggedOnly: e.target.checked })
          }
          className="rounded accent-violet-600"
        />
        Flagged only
      </label>
      {(filters.flaggedOnly || filters.from || filters.to) && (
        <button
          onClick={() => onChange({ flaggedOnly: false, from: "", to: "" })}
          className="text-sm text-violet-600 hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

function MessageRow({ message }: { message: UIMessage }) {
  const isChild = message.sender === "USER";
  return (
    <div
      className={`mb-3 flex gap-3 ${isChild ? "flex-row" : "flex-row-reverse"}`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          isChild ? "bg-violet-100 text-violet-700" : "bg-gray-100 text-gray-500"
        }`}
      >
        {isChild ? "K" : "AI"}
      </div>
      <div className="flex max-w-[70%] flex-col gap-1">
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isChild
              ? "rounded-tl-sm bg-violet-50 text-gray-800"
              : "rounded-tr-sm bg-white text-gray-700 shadow-sm"
          } ${message.flagged ? "ring-2 ring-red-400" : ""}`}
        >
          {message.content}
        </div>
        <div className={`flex items-center gap-2 ${isChild ? "" : "flex-row-reverse"}`}>
          <span className="text-xs text-gray-400">
            {new Date(message.createdAt).toLocaleString([], {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {message.flagged && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              ⚑ {message.flagReason ?? "Flagged"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
