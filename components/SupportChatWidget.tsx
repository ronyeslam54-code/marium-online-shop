"use client";

import React, { FormEvent, useEffect, useState } from "react";

type WidgetMsg = {
  id?: string | number;
  sender: string;
  text: string;
  created_at?: string;
};

const STORAGE_KEY = "mct_support_session_id";

function getOrCreateSessionId() {
  if (typeof window === "undefined") return "";
  let sid = window.localStorage.getItem(STORAGE_KEY) || "";
  if (!sid) {
    sid = `CHAT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    window.localStorage.setItem(STORAGE_KEY, sid);
  }
  return sid;
}

export default function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<WidgetMsg[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "আসসালামু আলাইকুম! লোকেশন, COD ডেলিভারি চার্জ বা ওয়ারেন্টি সম্পর্কে জানতে পারেন; অন্য প্রশ্নে এজেন্ট কানেক্ট হবে।",
    },
  ]);

  useEffect(() => {
    const sid = getOrCreateSessionId();
    setSessionId(sid);
  }, []);

  useEffect(() => {
    if (!sessionId) return;

    async function pull() {
      const res = await fetch(
        `/api/support-chat?session_id=${encodeURIComponent(sessionId)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages) && data.messages.length > 0) {
        setMessages(data.messages);
      }
    }

    void pull();
    const t = window.setInterval(() => {
      void pull();
    }, 3000);
    return () => window.clearInterval(t);
  }, [sessionId]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || !sessionId || sending) return;

    setSending(true);
    const optimistic: WidgetMsg = {
      id: `local-${Date.now()}`,
      sender: "customer",
      text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setInput("");

    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "customer_message",
          session_id: sessionId,
          customer_name: name.trim() || "Visitor",
          customer_phone: phone.trim(),
          sender: "customer",
          text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages) && data.messages.length > 0) {
        setMessages(data.messages);
      }
    } finally {
      setSending(false);
    }
  }

    if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Live Chat"
        className="fixed bottom-4 right-4 z-50 transition-transform duration-200 hover:scale-105 active:scale-95 focus:outline-none"
      >
        <img
          src="/live-chat-badge.png"
          alt="Live Chat"
          className="h-24 w-24 object-contain drop-shadow-xl"
        />
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex w-[360px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between bg-orange-500 px-4 py-3 text-white">
        <div>
          <p className="text-sm font-extrabold">MCT Support</p>
          <p className="text-[11px] opacity-90">Live Agent Sync</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md px-2 py-1 text-sm font-bold hover:bg-white/20"
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="আপনার নাম"
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-orange-500"
        />
        <input
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="মোবাইল নম্বর"
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-orange-500"
        />
      </div>

      <div className="flex h-[320px] flex-col gap-2 overflow-y-auto p-3">
        {messages.map((m, idx) => {
          const isCustomer = m.sender === "customer";
          return (
            <div
              key={String(m.id ?? idx)}
              className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                isCustomer
                  ? "self-end bg-slate-900 text-white"
                  : "self-start bg-slate-100 text-slate-800"
              }`}
            >
              {m.text}
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="মেসেজ লিখুন..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-orange-500"
        />
        <button
          type="submit"
          disabled={sending}
          className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {sending ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}

