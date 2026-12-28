"use client";

import React, { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { playChatBeep, showChatNotification } from "@/lib/chatNotify";

type WidgetMsg = {
  id?: string | number;
  sender: string;
  text: string;
  created_at?: string;
};

type BubblePos = {
  x: number;
  y: number;
  side: "left" | "right";
};

const SESSION_KEY = "mct_support_session_id";
const PROFILE_KEY = "mct_support_customer_profile";
const POS_KEY = "mct_support_bubble_pos";
const AVATAR_SRC = "/live-chat-badge.png";
const BUBBLE_SIZE = 96;
const EDGE_MARGIN = 16;

const QUICK_REPLIES = [
  { label: "সাপোর্ট প্রশ্ন", icon: "cart" },
  { label: "সাপোর্ট প্রশ্ন", icon: "truck" },
  { label: "সাপোর্ট প্রশ্ন", icon: "shield" },
  { label: "সাপোর্ট প্রশ্ন", icon: "gear" },
] as const;

const INITIAL_MESSAGES: WidgetMsg[] = [
  {
    id: "agent-connected",
    sender: "agent",
    text: "আসসালামু আলাইকুম! মরিয়ম কম্পিউটার সাপোর্টে আপনাকে স্বাগতম। কীভাবে সাহায্য করতে পারি?",
  },
  {
    id: "welcome-msg",
    sender: "agent",
    text: "আসসালামু আলাইকুম! মরিয়ম কম্পিউটার সাপোর্টে আপনাকে স্বাগতম। কীভাবে সাহায্য করতে পারি?",
  },
];

function getOrCreateSessionId() {
  if (typeof window === "undefined") return "";
  let sid = window.localStorage.getItem(SESSION_KEY) || "";
  if (!sid) {
    sid = `CHAT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    window.localStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

function clampBubblePos(x: number, y: number, side?: "left" | "right"): BubblePos {
  if (typeof window === "undefined") {
    return { x: 0, y: 0, side: "right" };
  }
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BUBBLE_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - BUBBLE_SIZE - EDGE_MARGIN);
  const clampedY = Math.min(Math.max(EDGE_MARGIN, y), maxY);
  const centerX = x + BUBBLE_SIZE / 2;
  const targetSide: "left" | "right" =
    side ?? (centerX < window.innerWidth / 2 ? "left" : "right");
  const snappedX = targetSide === "left" ? EDGE_MARGIN : maxX;
  return { x: snappedX, y: clampedY, side: targetSide };
}

function formatTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function extractImageSrc(text: string): { src: string | null; cleanText: string } {
  const dataMatch = text.match(/(data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)/);
  if (dataMatch) {
    return {
      src: dataMatch[1],
      cleanText: text.replace(dataMatch[1], "").trim(),
    };
  }
  const urlMatch = text.match(/(https?:\/\/[^\s]+\.(?:png|jpe?g|webp|gif))/i);
  if (urlMatch) {
    return {
      src: urlMatch[1],
      cleanText: text.replace(urlMatch[1], "").trim(),
    };
  }
  return { src: null, cleanText: text };
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

function QuickIcon({ kind }: { kind: "cart" | "truck" | "shield" | "gear" }) {
  if (kind === "cart") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-orange-500 text-white">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM7.2 14h9.9c.8 0 1.5-.4 1.8-1.1L22 6H6.2L5.3 4H2v2h2l3.6 7.6-1.3 2.4c-.2.3-.3.7-.3 1 0 1.1.9 2 2 2h12v-2H7.4l1.1-2z" />
        </svg>
      </span>
    );
  }
  if (kind === "truck") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-orange-500 text-white">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.7 1.3 3 3 3s3-1.3 3-3h6c0 1.7 1.3 3 3 3s3-1.3 3-3h2v-5l-3-4zM6 18.5c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5 1.5.7 1.5 1.5-.7 1.5-1.5 1.5zm12 0c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5 1.5.7 1.5 1.5-.7 1.5-1.5 1.5zM17 12V9.5h2.2l1.3 2.5H17z" />
        </svg>
      </span>
    );
  }
  if (kind === "shield") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2L4 5v6.1c0 5 3.4 9.7 8 10.9 4.6-1.2 8-5.9 8-10.9V5l-8-3zm-1 14l-3.5-3.5 1.4-1.4L11 13.2l4.6-4.6 1.4 1.4L11 16z" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.1 12.9c.1-.3.1-.6.1-.9s0-.6-.1-.9l2.1-1.6c.2-.2.2-.4.1-.7l-2-3.5c-.1-.2-.4-.3-.6-.2l-2.5 1c-.5-.4-1.1-.7-1.7-1l-.4-2.6c0-.2-.3-.4-.5-.4h-4c-.3 0-.5.2-.5.4l-.4 2.6c-.6.2-1.2.6-1.7 1l-2.5-1c-.2-.1-.5 0-.6.2l-2 3.5c-.1.2-.1.5.1.7l2.1 1.6c-.1.3-.1.6-.1.9s0 .6.1.9L2.7 14.5c-.2.2-.2.4-.1.7l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.6c0 .2.3.4.5.4h4c.3 0 .5-.2.5-.4l.4-2.6c.6-.2 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5c.1-.2.1-.5-.1-.7l-2.1-1.6zM12 15.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5z" />
      </svg>
    </span>
  );
}

export default function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [unreadReplyCount, setUnreadReplyCount] = useState(0);
  const seenAgentMsgIdsRef = useRef<Set<string>>(new Set());
  const initialLoadDoneRef = useRef(false);
  const [minimized, setMinimized] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [input, setInput] = useState("");
  const [imageData, setImageData] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<WidgetMsg[]>(INITIAL_MESSAGES);
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const [pos, setPos] = useState<BubblePos>({ x: 0, y: 0, side: "right" });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string; phone?: string };
        if (parsed.name) setName(parsed.name);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.name || parsed.phone) setProfileSaved(true);
      }
    } catch {
      // ignore storage errors
    }

    const defaultPos = clampBubblePos(
      window.innerWidth - BUBBLE_SIZE - EDGE_MARGIN,
      window.innerHeight - BUBBLE_SIZE - 48,
      "right"
    );
    try {
      const savedPos = window.localStorage.getItem(POS_KEY);
      if (savedPos) {
        const parsed = JSON.parse(savedPos) as Partial<BubblePos>;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setPos(clampBubblePos(parsed.x, parsed.y, parsed.side));
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setPos(defaultPos);
  }, []);

  useEffect(() => {
    function handleResize() {
      setPos((prev) => clampBubblePos(prev.x, prev.y, prev.side));
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 6) {
        dragRef.current.moved = true;
      }
      const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BUBBLE_SIZE - EDGE_MARGIN);
      const maxY = Math.max(EDGE_MARGIN, window.innerHeight - BUBBLE_SIZE - EDGE_MARGIN);
      const nextX = Math.min(Math.max(EDGE_MARGIN, dragRef.current.originX + dx), maxX);
      const nextY = Math.min(Math.max(EDGE_MARGIN, dragRef.current.originY + dy), maxY);
      const side: "left" | "right" =
        nextX + BUBBLE_SIZE / 2 < window.innerWidth / 2 ? "left" : "right";
      setPos({ x: nextX, y: nextY, side });
    }

    function onPointerUp() {
      if (!dragRef.current.active) return;
      const wasMoved = dragRef.current.moved;
      dragRef.current.active = false;
      setDragging(false);

      if (wasMoved) {
        setPos((prev) => {
          const snapped = clampBubblePos(prev.x, prev.y);
          try {
            window.localStorage.setItem(POS_KEY, JSON.stringify(snapped));
          } catch {
            // ignore storage errors
          }
          return snapped;
        });
      } else {
        setOpen(true);
        setMinimized(false);
        setUnreadReplyCount(0);
      }
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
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
        setMessages([...INITIAL_MESSAGES, ...data.messages]);
        try {
          const list = Array.isArray(data?.messages) ? data.messages : [];
          const agentMsgs = list.filter(
            (x: { id?: string | number; sender?: string }) => x && x.sender === "agent"
          );
          if (!initialLoadDoneRef.current) {
            agentMsgs.forEach(
              (x: { id?: string | number }) =>
                x.id !== undefined && seenAgentMsgIdsRef.current.add(String(x.id))
            );
            initialLoadDoneRef.current = true;
          } else {
            const fresh = agentMsgs.filter(
              (x: { id?: string | number }) =>
                x.id !== undefined && !seenAgentMsgIdsRef.current.has(String(x.id))
            );
            if (fresh.length > 0) {
              fresh.forEach((x: { id?: string | number }) =>
                x.id !== undefined && seenAgentMsgIdsRef.current.add(String(x.id))
              );
              playChatBeep();
              if (!open) {
                setUnreadReplyCount((c) => c + fresh.length);
                const last = fresh[fresh.length - 1] as { text?: string };
                showChatNotification(
                  "Marium Computer Support",
                  last?.text || "New reply from support",
                  "mct-customer-chat"
                );
              }
            }
          }
        } catch {
          // ignore notification errors
        }
      }
    }

    void pull();
    const t = window.setInterval(() => {
      void pull();
    }, 3000);
    return () => window.clearInterval(t);
  }, [sessionId, open]);

  useEffect(() => {
    if (open && !minimized) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, minimized]);

  function saveProfile(nextName: string, nextPhone: string) {
    try {
      window.localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ name: nextName.trim(), phone: nextPhone.trim() })
      );
      if (nextName.trim() || nextPhone.trim()) setProfileSaved(true);
    } catch {
      // ignore storage errors
    }
  }

  async function handleAttachmentChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
      setAttachmentName(file.name);
    } else {
      setImageData("");
      setAttachmentName(file.name);
    }
  }

  async function sendCustomerText(rawText: string) {
    const cleanText = rawText.trim();
    const combined = imageData
      ? cleanText
        ? `${cleanText}\n${imageData}`
        : imageData
      : attachmentName
      ? cleanText
        ? `${cleanText} [Attachment: ${attachmentName}]`
        : `[Attachment: ${attachmentName}]`
      : cleanText;

    if (!combined || !sessionId || sending) return;

    saveProfile(name, phone);
    setSending(true);

    const nowIso = new Date().toISOString();
    const optimistic: WidgetMsg = {
      id: `local-${Date.now()}`,
      sender: "customer",
      text: combined,
      created_at: nowIso,
    };

    setMessages((prev) => [...prev, optimistic]);
    setInput("");
    setImageData("");
    setAttachmentName("");
    if (fileInputRef.current) fileInputRef.current.value = "";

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
          text: combined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages) && data.messages.length > 0) {
        setMessages([...INITIAL_MESSAGES, ...data.messages]);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    await sendCustomerText(input);
  }

  if (!open) {
    return (
      <button
        type="button"
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          dragRef.current = {
            active: true,
            moved: false,
            startX: e.clientX,
            startY: e.clientY,
            originX: pos.x,
            originY: pos.y,
          };
          setDragging(true);
        }}
        aria-label="Open Live Chat"
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: `${BUBBLE_SIZE}px`,
          height: `${BUBBLE_SIZE}px`,
          touchAction: "none",
          transition: dragging
            ? "none"
            : "left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 220ms ease-out, transform 180ms ease",
        }}
        className={`fixed z-40 scale-90 sm:z-50 sm:scale-100 origin-bottom-right select-none rounded-full bg-transparent p-0 shadow-none focus:outline-none ${
          dragging ? "cursor-grabbing scale-105" : "cursor-grab hover:scale-105 active:scale-95"
        }`}
      >
        <span className="relative block h-full w-full overflow-hidden rounded-full bg-transparent">
          <img
            src={AVATAR_SRC}
            alt="MCT Live Chat"
            draggable={false}
            className="h-full w-full rounded-full object-cover bg-transparent"
          />
          {unreadReplyCount > 0 ? (
            <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white shadow">
              {unreadReplyCount}
            </span>
          ) : null}
        </span>
      </button>
    );
  }

  const panelPositionClass =
    pos.side === "left" ? "bottom-4 left-4" : "bottom-4 right-4";

  return (
    <div
      className={`fixed ${panelPositionClass} z-50 flex w-[410px] max-w-[95vw] flex-col overflow-hidden rounded-3xl border border-orange-200 bg-[#fffaf5] shadow-2xl`}
    >
      <div className="flex items-center justify-between bg-gradient-to-r from-[#ff7a00] via-[#ff6a00] to-[#ff8c1a] px-4 py-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative h-12 w-12 shrink-0">
            <img
              src={AVATAR_SRC}
              alt="Agent Avatar"
              className="h-12 w-12 overflow-hidden rounded-full border-2 border-white bg-transparent object-cover object-top"
            />
            <span
              title="Online"
              className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22c55e]"
            />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[17px] font-bold tracking-tight">MCT Support</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-white/95">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#4ade80]" />
              Live Agent Online
            </p>
          </div>
        </div>

        <div className="flex items-center divide-x divide-white/35 text-lg font-medium">
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            aria-label="Minimize Chat"
            className="rounded-l-md px-3 py-1 hover:bg-white/15"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setMinimized(false);
              setUnreadReplyCount(0);
            }}
            aria-label="Close Chat"
            className="rounded-r-md px-3 py-1 hover:bg-white/15"
          >
            x
          </button>
        </div>
      </div>

      {!minimized ? (
        <>
          {!profileSaved ? (
            <div className="grid grid-cols-2 gap-2 border-b border-orange-100 bg-white/90 px-3 py-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="আপনার নাম"
                className="w-full rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-none outline-none ring-0 focus:border-orange-500 focus:outline-none focus:ring-0"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="মোবাইল নম্বর"
                className="w-full rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-none outline-none ring-0 focus:border-orange-500 focus:outline-none focus:ring-0"
              />
            </div>
          ) : (
            <div className="flex items-center justify-between border-b border-orange-100 bg-white/80 px-3.5 py-1 text-[11px] text-slate-600">
              <span className="truncate">
                {name || "Visitor"} {phone ? `• ${phone}` : ""}
              </span>
              <button
                type="button"
                onClick={() => setProfileSaved(false)}
                className="font-semibold text-orange-600 hover:underline"
              >
                Edit
              </button>
            </div>
          )}

          <div className="flex h-[430px] flex-col gap-3.5 overflow-y-auto px-4 py-4">
            {messages.map((m, idx) => {
              const isCustomer = m.sender === "customer";
              const isFirstAgent = m.id === "agent-connected";
              const isWelcome = m.id === "welcome-msg";
              const timeLabel = formatTime(m.created_at) || "";
              const { src, cleanText } = extractImageSrc(m.text || "");

              if (isCustomer) {
                return (
                  <div key={String(m.id ?? idx)} className="flex flex-col items-end">
                    <div className="max-w-[80%] space-y-2 rounded-2xl rounded-br-sm border border-orange-200 bg-white px-4 py-2.5 text-[13px] leading-relaxed text-slate-900 shadow-sm">
                      {src ? (
                        <img
                          src={src}
                          alt="Sent"
                          onClick={() => setPreviewImg(src)}
                          className="max-h-52 cursor-pointer rounded-lg object-contain"
                        />
                      ) : null}
                      {cleanText ? <p className="whitespace-pre-line">{cleanText}</p> : null}
                    </div>
                    {timeLabel ? (
                      <span className="mt-1 text-[11px] text-slate-400">{timeLabel}</span>
                    ) : null}
                  </div>
                );
              }

              return (
                <div key={String(m.id ?? idx)} className="flex flex-col items-start">
                  <div className="flex max-w-[92%] items-start gap-2.5">
                    <img
                      src={AVATAR_SRC}
                      alt="Agent"
                      className="mt-0.5 h-10 w-10 shrink-0 overflow-hidden rounded-full border border-orange-200 bg-transparent object-cover object-top shadow-sm"
                    />
                    <div className="min-w-0">
                      <div
                        className={`space-y-2 rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed shadow-sm ${
                          isFirstAgent
                            ? "bg-[#ffe9d6] text-slate-900"
                            : "bg-[#eceef1] text-slate-900"
                        }`}
                      >
                        {src ? (
                          <img
                            src={src}
                            alt="Agent Attachment"
                            onClick={() => setPreviewImg(src)}
                            className="max-h-52 cursor-pointer rounded-lg bg-white object-contain"
                          />
                        ) : null}
                        {cleanText ? <p className="whitespace-pre-line">{cleanText}</p> : null}
                      </div>
                      {timeLabel ? (
                        <p className="mt-1 px-1 text-[11px] text-slate-400">{timeLabel}</p>
                      ) : null}
                    </div>
                  </div>

                  {isWelcome ? (
                    <div className="mt-3 grid w-full grid-cols-2 gap-2.5">
                      {QUICK_REPLIES.map((qr, i) => (
                        <button
                          key={`${qr.label}-${i}`}
                          type="button"
                          disabled={sending}
                          onClick={() => void sendCustomerText(qr.label)}
                          className="flex items-center gap-2 rounded-full border border-[#f59e0b]/70 bg-white px-3 py-2 text-left text-[12px] font-semibold text-slate-900 shadow-sm transition hover:border-orange-500 hover:bg-orange-50 disabled:opacity-50"
                        >
                          <QuickIcon kind={qr.icon} />
                          <span className="truncate">{qr.label}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {attachmentName ? (
            <div className="flex items-center justify-between border-t border-orange-100 bg-orange-50 px-3.5 py-1.5 text-[11px] text-orange-800">
              <div className="flex min-w-0 items-center gap-2">
                {imageData ? (
                  <img
                    src={imageData}
                    alt="Preview"
                    className="h-8 w-8 rounded border border-orange-200 object-cover"
                  />
                ) : null}
                <span className="truncate">{attachmentName}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImageData("");
                  setAttachmentName("");
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="font-bold hover:text-orange-950"
              >
                ✕
              </button>
            </div>
          ) : null}

          <form
            onSubmit={handleSend}
            className="flex items-center gap-2.5 border-t border-orange-100 bg-white px-3.5 py-3"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAttachmentChange}
              className="hidden"
            />
            <div className="flex flex-1 items-center gap-2 rounded-2xl border border-orange-200 bg-white px-3 py-2 focus-within:border-orange-500">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach File"
                className="text-slate-500 hover:text-orange-600"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                </svg>
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="মেসেজ লিখুন..."
                className="w-full flex-1 border-0 bg-transparent p-0 text-sm text-slate-900 shadow-none outline-none ring-0 appearance-none focus:border-0 focus:bg-transparent focus:outline-none focus:ring-0"
                style={{
                  border: "none",
                  outline: "none",
                  boxShadow: "none",
                  background: "transparent",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="flex items-center gap-1.5 rounded-2xl bg-[#ff7a00] px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#ea6c00] disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
              <span>{sending ? "..." : "Send"}</span>
            </button>
          </form>
        </>
      ) : null}

      {previewImg ? (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <img
            src={previewImg}
            alt="Full Preview"
            className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}