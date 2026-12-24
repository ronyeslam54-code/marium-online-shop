"use client";

import React, { FormEvent, useEffect, useRef, useState } from "react";

type ChatSession = {
  session_id: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  last_message?: string | null;
  status?: string | null;
  updated_at?: string | null;
};

type ChatMsg = {
  id?: string | number;
  conversation_id?: string;
  sender: string;
  text: string;
  created_at?: string;
};

export default function AdminLiveChatTab() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const selectedRef = useRef("");
  selectedRef.current = selectedId;
  const fetchingRef = useRef(false);

  async function fetchSessions(keepSelection = true) {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await fetch("/api/support-chat", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load chats");
        return;
      }
      const list: ChatSession[] = Array.isArray(data.sessions) ? data.sessions : [];
      setSessions(list);
      setErrorMsg("");

      if (list.length > 0) {
        const current = selectedRef.current;
        const exists = list.some((s) => s.session_id === current);
        if (!keepSelection || !current || !exists) {
          setSelectedId(list[0].session_id);
        }
      }
    } finally {
      fetchingRef.current = false;
    }
  }

  async function loadMessages(sid: string, showSpinner = false) {
    if (!sid) return;
    if (showSpinner) setLoadingMsgs(true);
    try {
      const res = await fetch(
        `/api/support-chat?session_id=${encodeURIComponent(sid)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages)) {
        if (selectedRef.current === sid) {
          setMessages(data.messages);
        }
      }
    } finally {
      if (showSpinner) setLoadingMsgs(false);
    }
  }

  useEffect(() => {
    void fetchSessions(false);
    const t = window.setInterval(() => {
      void fetchSessions(true);
      if (selectedRef.current) {
        void loadMessages(selectedRef.current, false);
      }
    }, 3000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (selectedId) {
      void loadMessages(selectedId, true);
    } else {
      setMessages([]);
    }
  }, [selectedId]);

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !selectedId || sending) return;

    setSending(true);
    setErrorMsg("");
    const optimistic: ChatMsg = {
      id: `local-${Date.now()}`,
      conversation_id: selectedId,
      sender: "agent",
      text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setReply("");

    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "agent_reply",
          session_id: selectedId,
          text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Reply failed");
        setReply(text);
        return;
      }
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
      await fetchSessions(true);
    } catch {
      setErrorMsg("Network error while sending reply");
      setReply(text);
    } finally {
      setSending(false);
    }
  }

  async function setStatus(status: string) {
    if (!selectedId) return;
    await fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_status",
        session_id: selectedId,
        status,
      }),
    });
    await fetchSessions(true);
  }

  const active = sessions.find((s) => s.session_id === selectedId) || null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Customer Chats ({sessions.length})
          </h3>
          <button
            type="button"
            onClick={() => void fetchSessions(true)}
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sync
          </button>
        </div>

        <div className="space-y-2 max-h-[520px] overflow-y-auto">
          {sessions.map((s) => (
            <button
              key={s.session_id}
              type="button"
              onClick={() => setSelectedId(s.session_id)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                selectedId === s.session_id
                  ? "border-amber-400 bg-amber-50"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold text-slate-900">
                  {s.customer_name || "Visitor"}
                </p>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  {s.status === "waiting_agent" ? "Needs Reply" : s.status || "open"}
                </span>
              </div>
              <p className="text-xs text-slate-500">{s.customer_phone || "No phone"}</p>
              <p className="mt-1 truncate text-xs text-slate-700">{s.last_message || ""}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-[540px] flex-col rounded-xl border border-slate-200 bg-white md:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <div>
            <p className="text-sm font-extrabold text-slate-900">
              {active?.customer_name || "Visitor"}
            </p>
            <p className="text-xs text-slate-500">
              {active?.customer_phone || "No phone"} {selectedId ? `• ${selectedId}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void setStatus("bot")}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Return to Bot
            </button>
            <button
              type="button"
              onClick={() => void setStatus("closed")}
              className="rounded-md bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-200"
            >
              Close
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {loadingMsgs && messages.length === 0 ? (
            <p className="text-xs text-slate-400">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-xs text-slate-400">No messages in this chat yet.</p>
          ) : (
            messages.map((m, idx) => {
              const isAgent = m.sender === "agent";
              return (
                <div
                  key={String(m.id ?? idx)}
                  className={`flex flex-col ${isAgent ? "items-end" : "items-start"}`}
                >
                  <span className="mb-0.5 text-[11px] text-slate-400">{m.sender}</span>
                  <div
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                      isAgent
                        ? "bg-orange-500 text-white"
                        : "bg-slate-900 text-white"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {errorMsg ? (
          <p className="px-4 pb-1 text-xs font-semibold text-rose-600">{errorMsg}</p>
        ) : null}

        <form onSubmit={handleReply} className="flex gap-2 border-t border-slate-200 p-3">
          <input
            type="text"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Live বা delayed রিপ্লাই লিখুন..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
          />
          <button
            type="submit"
            disabled={sending || !selectedId}
            className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            {sending ? "Sending..." : "Reply"}
          </button>
        </form>
      </div>
    </div>
  );
}
