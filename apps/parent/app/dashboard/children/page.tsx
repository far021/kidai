"use client";

import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";

interface Child {
  id: string;
  name: string;
  dailyMessageLimit: number;
}

interface NewChildResult {
  childId: string;
  name: string;
  pin: string;
}

export default function ChildrenPage() {
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);

  // Add-child form state
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [addPin, setAddPin] = useState("");
  const [addLimit, setAddLimit] = useState(50);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [newChildCredentials, setNewChildCredentials] = useState<NewChildResult | null>(null);

  // Inline-edit state: childId → field being edited
  const [editingLimit, setEditingLimit] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editLimitValue, setEditLimitValue] = useState(50);
  const [editNameValue, setEditNameValue] = useState("");

  useEffect(() => {
    void fetchChildren();
  }, []);

  async function fetchChildren() {
    setLoading(true);
    const res = await fetch("/api/children");
    const data = (await res.json()) as { children: Child[] };
    setChildren(data.children);
    setLoading(false);
  }

  async function handleAddChild(e: FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAddSubmitting(true);
    const res = await fetch("/api/auth/create-child", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: addName, pin: addPin, dailyMessageLimit: addLimit }),
    });
    const data = (await res.json()) as { error?: string } & Partial<NewChildResult>;
    setAddSubmitting(false);
    if (!res.ok) {
      setAddError(data.error ?? "Failed to create child account");
      return;
    }
    setNewChildCredentials({ childId: data.childId!, name: data.name!, pin: data.pin! });
    setAddName("");
    setAddPin("");
    setAddLimit(50);
    setShowAdd(false);
    await fetchChildren();
  }

  async function saveLimit(childId: string, value: number) {
    await fetch(`/api/children/${childId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailyMessageLimit: value }),
    });
    setEditingLimit(null);
    await fetchChildren();
  }

  async function saveName(childId: string, value: string) {
    await fetch(`/api/children/${childId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: value }),
    });
    setEditingName(null);
    await fetchChildren();
  }

  async function resetPin(childId: string) {
    const pin = prompt("Enter a new 4-8 digit PIN for this child:");
    if (!pin) return;
    if (!/^\d{4,8}$/.test(pin)) {
      alert("PIN must be 4-8 digits.");
      return;
    }
    const res = await fetch(`/api/children/${childId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPin: pin }),
    });
    if (res.ok) {
      alert(`PIN updated! New PIN: ${pin}\nShare this with ${children.find((c) => c.id === childId)?.name ?? "your child"}.`);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-sm text-violet-600 hover:underline">
              ← Dashboard
            </Link>
            <span className="text-gray-300">|</span>
            <h1 className="text-lg font-semibold text-gray-900">Manage Children</h1>
          </div>
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
          >
            + Add child
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        {/* New child credentials alert */}
        {newChildCredentials && (
          <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-5">
            <p className="mb-2 font-semibold text-green-800">
              ✓ Child account created for {newChildCredentials.name}!
            </p>
            <p className="text-sm text-green-700">
              Share these login details with your child. The PIN will not be shown again.
            </p>
            <div className="mt-3 rounded-xl bg-white p-4 font-mono text-sm">
              <div>Name: <strong>{newChildCredentials.name}</strong></div>
              <div>PIN: <strong>{newChildCredentials.pin}</strong></div>
            </div>
            <button
              onClick={() => setNewChildCredentials(null)}
              className="mt-3 text-sm text-green-600 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Add child form */}
        {showAdd && (
          <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-semibold text-gray-900">Add a child account</h2>
            {addError && (
              <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{addError}</p>
            )}
            <form onSubmit={(e) => { void handleAddChild(e); }} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Child's name
                </label>
                <input
                  type="text"
                  value={addName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setAddName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  PIN <span className="font-normal text-gray-400">(4–8 digits)</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{4,8}"
                  value={addPin}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setAddPin(e.target.value)}
                  required
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Daily message limit
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={addLimit}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setAddLimit(parseInt(e.target.value, 10))}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {addSubmitting ? "Creating…" : "Create account"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Children list */}
        {loading ? (
          <p className="text-center text-gray-400">Loading…</p>
        ) : children.length === 0 ? (
          <p className="text-center text-gray-400">No children added yet.</p>
        ) : (
          <div className="space-y-3">
            {children.map((child) => (
              <div
                key={child.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                {/* Name row */}
                <div className="mb-3 flex items-center gap-3">
                  {editingName === child.id ? (
                    <>
                      <input
                        autoFocus
                        value={editNameValue}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setEditNameValue(e.target.value)}
                        className="rounded-lg border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                      <button
                        onClick={() => { void saveName(child.id, editNameValue); }}
                        className="text-sm text-violet-600 hover:underline"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingName(null)}
                        className="text-sm text-gray-400 hover:underline"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-gray-900">{child.name}</span>
                      <button
                        onClick={() => { setEditingName(child.id); setEditNameValue(child.name); }}
                        className="text-xs text-gray-400 hover:text-violet-600"
                      >
                        Rename
                      </button>
                    </>
                  )}
                </div>

                {/* Daily limit row */}
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Daily limit:</span>
                  {editingLimit === child.id ? (
                    <>
                      <input
                        autoFocus
                        type="number"
                        min={1}
                        max={500}
                        value={editLimitValue}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          setEditLimitValue(parseInt(e.target.value, 10))
                        }
                        className="w-20 rounded-lg border border-gray-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                      <button
                        onClick={() => { void saveLimit(child.id, editLimitValue); }}
                        className="text-violet-600 hover:underline"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingLimit(null)}
                        className="text-gray-400 hover:underline"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="font-medium">{child.dailyMessageLimit} messages/day</span>
                      <button
                        onClick={() => {
                          setEditingLimit(child.id);
                          setEditLimitValue(child.dailyMessageLimit);
                        }}
                        className="text-xs text-gray-400 hover:text-violet-600"
                      >
                        Edit
                      </button>
                    </>
                  )}
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => { void resetPin(child.id); }}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                  >
                    Reset PIN
                  </button>
                  <Link
                    href={`/dashboard?child=${child.id}`}
                    className="rounded-lg border border-violet-200 px-3 py-1.5 text-sm text-violet-600 hover:bg-violet-50"
                  >
                    View chats
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
