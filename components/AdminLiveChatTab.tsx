"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

interface ChatSession {
  session_id: string;
  customer_name?: string | null;
  phone?: string | null;
  status: "bot" | "waiting_agent" | "agent_active" | "closed";
  unread_for_admin: number;
  last_message?: string | null;
  last_message_at: string;
}

interface ChatMsg {
  id: string;
  session_id: string;
  sender: "customer" | "bot" | "agent";
  message: string;
  created_at: string;
}

export default function AdminLiveChatTab() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef("");
  selectedRef.current = selectedId;

  async function loadSessions() {
    try {
      const res = await fetch("/api/support-chat", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const list: ChatSession[] = Array.isArray(data.sessions) ? data.sessions : [];
      setSessions(list);
      if (!selectedRef.current && list.length > 0) {
        setSelectedId(list[0].session_id);
      }
    } catch {}
  }

  async function loadMessages(sid: string) {
    if (!sid) return;
    try {
      const res = await fetch(`/api/support-chat?session_id=${encodeURIComponent(sid)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch {}
  }

  useEffect(() => {
    void loadSessions();
    const t = window.setInterval(() => {
      void loadSessions();
      if (selectedRef.current) void loadMessages(selectedRef.current);
    }, 2500);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (selectedId) void loadMessages(selectedId);
  }, [selectedId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !selectedId || sending) return;
    setReply("");
    setSending(true);
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "agent_reply",
          session_id: selectedId,
          message: text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) setMessages(data.messages);
        void loadSessions();
      }
    } finally {
      setSending(false);
    }
  }

  async function setStatus(status: "bot" | "closed") {
    if (!selectedId) return;
    await fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_status", session_id: selectedId, status }),
    });
    void loadSessions();
  }

  const active = sessions.find((s) => s.session_id === selectedId);

  return (
    <div className="grid min-h-[520px] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
      <div className="border-b border-slate-200 lg:col-span-4 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs font-extrabold">
          <span>Customer Chats ({sessions.length})</span>
          <button
            type="button"
            onClick={() => void loadSessions()}
            className="rounded-md border border-slate-200 px-2 py-0.5 text-[10px]"
          >
            Sync
          </button>
        </div>
        <div className="max-h-[520px] divide-y divide-slate-100 overflow-y-auto">
          {sessions.map((s) => (
            <button
              key={s.session_id}
              type="button"
              onClick={() => setSelectedId(s.session_id)}
              className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left text-xs ${
                selectedId === s.session_id ? "bg-amber-50" : "hover:bg-slate-50"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900">{s.customer_name || s.session_id}</p>
                <p className="text-[11px] text-slate-500">{s.phone || "No phone"}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-600">{s.last_message || ""}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    s.status === "waiting_agent"
                      ? "bg-rose-100 text-rose-700"
                      : s.status === "agent_active"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {s.status === "waiting_agent" ? "Needs Reply" : s.status}
                </span>
                {s.unread_for_admin > 0 && (
                  <span className="rounded-full bg-[#f97316] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {s.unread_for_admin}
                  </span>
                )}
              </div>
            </button>
          ))}
          {sessions.length === 0 && (
            <p className="p-5 text-center text-xs text-slate-400">এখনো কোনো চ্যাট নেই।</p>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:col-span-8">
        {active ? (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-extrabold">{active.customer_name || active.session_id}</p>
                <p className="text-[11px] text-slate-500">{active.phone || "No phone"}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void setStatus("bot")}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-[11px] font-bold"
                >
                  Return to Bot
                </button>
                <button
                  type="button"
                  onClick={() => void setStatus("closed")}
                  className="rounded-lg bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === "agent" ? "items-end" : "items-start"}`}
                >
                  <span className="mb-0.5 text-[10px] text-slate-400">{m.sender}</span>
                  <div
                    className={`max-w-[78%] whitespace-pre-line rounded-2xl px-3.5 py-2 ${
                      m.sender === "agent"
                        ? "bg-[#f97316] text-white"
                        : m.sender === "customer"
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleReply} className="flex gap-2 border-t border-slate-200 p-3">
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Live বা delayed রিপ্লাই লিখুন..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={sending}
                className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-extrabold text-white"
              >
                Reply
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-xs text-slate-400">
            বাম পাশ থেকে একটি চ্যাট সেশন সিলেক্ট করুন।
          </div>
        )}
      </div>
    </div>
  );
}
