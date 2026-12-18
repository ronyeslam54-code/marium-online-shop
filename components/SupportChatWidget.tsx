"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

interface ChatMsg {
  id: string;
  session_id: string;
  sender: "customer" | "bot" | "agent";
  message: string;
  created_at: string;
}

const SESSION_KEY = "mct_support_session_id";

export default function SupportChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [status, setStatus] = useState<"bot" | "waiting_agent" | "agent_active" | "closed">("bot");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let sid = window.localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = `MCT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      window.localStorage.setItem(SESSION_KEY, sid);
    }
    setSessionId(sid);
  }, []);

  async function refreshThread(sid: string) {
    try {
      const res = await fetch(`/api/support-chat?session_id=${encodeURIComponent(sid)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.session?.status) setStatus(data.session.status);
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch {}
  }

  useEffect(() => {
    if (!sessionId || !open) return;
    void refreshThread(sessionId);
    const t = window.setInterval(() => void refreshThread(sessionId), 2500);
    return () => window.clearInterval(t);
  }, [sessionId, open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (pathname?.startsWith("/admin")) return null;

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || !sessionId || sending) return;
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "customer_send",
          session_id: sessionId,
          customer_name: customerName.trim() || null,
          phone: phone.trim() || null,
          message: text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.session?.status) setStatus(data.session.status);
        if (Array.isArray(data.messages)) setMessages(data.messages);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleConnectAgent() {
    if (!sessionId || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect_agent",
          session_id: sessionId,
          customer_name: customerName.trim() || null,
          phone: phone.trim() || null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.session?.status) setStatus(data.session.status);
        if (Array.isArray(data.messages)) setMessages(data.messages);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[460px] w-[340px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[370px]">
          <div className="flex items-center justify-between bg-[#f97316] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-extrabold">MCT Support</p>
              <p className="text-[11px] text-amber-100">
                {status === "agent_active"
                  ? "● Live Agent Connected"
                  : status === "waiting_agent"
                    ? "⏳ Connecting Agent..."
                    : "Quick Help & Agent"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="নাম"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px]"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="মোবাইল নম্বর"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px]"
            />
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
            {messages.length === 0 && (
              <p className="rounded-xl bg-slate-100 p-3 text-slate-600">
                আসসালামু আলাইকুম! লোকেশন, COD ডেলিভারি চার্জ বা ওয়ারেন্টি সম্পর্কে জানতে পারেন; অন্য প্রশ্নে এজেন্ট কানেক্ট হবে।
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === "customer" ? "items-end" : "items-start"}`}
              >
                <span className="mb-0.5 text-[10px] text-slate-400">
                  {m.sender === "customer" ? "You" : m.sender === "agent" ? "Agent" : "Bot"}
                </span>
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 ${
                    m.sender === "customer"
                      ? "bg-[#f97316] text-white"
                      : m.sender === "agent"
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-950"
                        : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {m.message}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="flex gap-1.5 border-t border-slate-100 px-3 py-1.5">
            <button
              type="button"
              onClick={() => void handleConnectAgent()}
              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-[#ea580c]"
            >
              Agent Connect
            </button>
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="মেসেজ লিখুন..."
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-xl bg-[#f97316] px-3.5 py-2 text-xs font-extrabold text-white"
            >
              Send
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full bg-[#f97316] px-4 py-3 text-xs font-extrabold text-white shadow-lg"
        >
          <span>💬</span>
          <span>Chat</span>
        </button>
      )}
    </div>
  );
}
