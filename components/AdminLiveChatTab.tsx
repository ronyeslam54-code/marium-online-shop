"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playChatBeep, showChatNotification } from "@/lib/chatNotify";
import { useBackgroundChatUnreadSync } from "@/lib/chatUnreadSync";

type ChatSession = {
  id: string;
  session_id: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  last_message?: string | null;
  status?: string | null;
  updated_at?: string | null;
};

type ChatMessage = {
  id: string | number;
  conversation_id?: string;
  sender: string;
  text: string;
  created_at?: string;
};

type ChatMeta = {
  customer_typing?: boolean;
  agent_typing?: boolean;
  customer_seen_at?: string;
  agent_seen_at?: string;
};

const PINNED_KEY = "mct_admin_pinned_sessions_v1";
const DELETED_KEY = "mct_admin_deleted_sessions_v1";

function formatTime(iso?: string | null) {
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

function readIdSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, set: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
}

export default function AdminLiveChatTab() {
  useBackgroundChatUnreadSync(true);

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const selectedRef = useRef<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => readIdSet(PINNED_KEY));
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => readIdSet(DELETED_KEY));
  const [deletedMsgIds, setDeletedMsgIds] = useState<Set<string>>(new Set());

  const [customerTyping, setCustomerTyping] = useState(false);
  const [customerSeenAt, setCustomerSeenAt] = useState("");
  const adminTypingTimerRef = useRef<number | null>(null);
  const prevUnreadRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  const loadSessions = useCallback(async (notifyOnNew = false) => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/support-chat", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(String(data?.error || "Failed to load sessions"));
        return;
      }
      setErrorMsg("");
      const list: ChatSession[] = Array.isArray(data.sessions) ? data.sessions : [];
      const visible = list.filter((s) => s.session_id && !deletedIds.has(s.session_id));
      setSessions(visible);

      const waitingCount = visible.filter((s) => s.status === "waiting_agent").length;
      if (notifyOnNew && prevUnreadRef.current !== null && waitingCount > prevUnreadRef.current) {
        playChatBeep();
        showChatNotification(
          "Marium Computer Live Chat",
          `${waitingCount} customer chat waiting for reply`,
          "mct-admin-chat"
        );
      }
      prevUnreadRef.current = waitingCount;

      if (!selectedRef.current && visible.length > 0) {
        setSelectedId(visible[0].session_id);
      }
    } finally {
      setLoadingList(false);
    }
  }, [deletedIds]);

  const loadMessages = useCallback(async (sid: string, markSeen = false) => {
    if (!sid) return;
    const res = await fetch(
      `/api/support-chat?session_id=${encodeURIComponent(sid)}`,
      { cache: "no-store" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return;

    const meta: ChatMeta = data.meta || data.session || {};
    if (selectedRef.current === sid) {
      setCustomerTyping(Boolean(meta.customer_typing));
      if (meta.customer_seen_at) setCustomerSeenAt(String(meta.customer_seen_at));
    }

    if (Array.isArray(data.messages) && selectedRef.current === sid) {
      setMessages(data.messages);
    }

    if (markSeen) {
      void fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "seen",
          session_id: sid,
          actor: "agent",
          seen_at: new Date().toISOString(),
        }),
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    void loadSessions(false);
    const t = window.setInterval(() => void loadSessions(true), 4000);
    return () => window.clearInterval(t);
  }, [loadSessions]);

  useEffect(() => {
    if (!selectedId) return;
    void loadMessages(selectedId, true);
    const t = window.setInterval(() => void loadMessages(selectedId, false), 3000);
    return () => window.clearInterval(t);
  }, [selectedId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedId, customerTyping]);

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? sessions.filter((s) =>
          `${s.customer_name || ""} ${s.customer_phone || ""} ${s.last_message || ""}`
            .toLowerCase()
            .includes(q)
        )
      : sessions;

    return [...list].sort((a, b) => {
      const ap = pinnedIds.has(a.session_id) ? 1 : 0;
      const bp = pinnedIds.has(b.session_id) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return String(b.updated_at || "").localeCompare(String(a.updated_at || ""));
    });
  }, [sessions, search, pinnedIds]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.session_id === selectedId) || null,
    [sessions, selectedId]
  );

  const visibleMessages = useMemo(
    () => messages.filter((m) => !deletedMsgIds.has(String(m.id))),
    [messages, deletedMsgIds]
  );

  function togglePin(sid: string) {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(sid)) next.delete(sid);
      else next.add(sid);
      writeIdSet(PINNED_KEY, next);
      return next;
    });
  }

  async function deleteSession(sid: string) {
    setDeletedIds((prev) => {
      const next = new Set(prev);
      next.add(sid);
      writeIdSet(DELETED_KEY, next);
      return next;
    });
    if (selectedId === sid) {
      setSelectedId("");
      setMessages([]);
    }
    void fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_session", session_id: sid }),
    }).catch(() => {});
  }

  async function deleteMessage(msgId: string | number) {
    const key = String(msgId);
    setDeletedMsgIds((prev) => new Set(prev).add(key));
    if (selectedId) {
      void fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_message",
          session_id: selectedId,
          message_id: msgId,
        }),
      }).catch(() => {});
    }
  }

  async function endChat() {
    if (!selectedId) return;
    await fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_status",
        session_id: selectedId,
        status: "closed",
      }),
    }).catch(() => {});
    void loadSessions(false);
  }

  async function sendReplyText(textToSend: string) {
    const clean = textToSend.trim();
    if (!clean || !selectedId || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "agent_reply",
          session_id: selectedId,
          sender: "agent",
          text: clean,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages);
        setReply("");
      }
      void loadSessions(false);
    } finally {
      setSending(false);
    }
  }

  async function handleAttachImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (dataUrl) void sendReplyText(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleReplyChange(val: string) {
    setReply(val);
    if (!selectedId) return;
    void fetch("/api/support-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "typing",
        session_id: selectedId,
        actor: "agent",
        is_typing: val.trim().length > 0,
      }),
    }).catch(() => {});
    if (adminTypingTimerRef.current) window.clearTimeout(adminTypingTimerRef.current);
    adminTypingTimerRef.current = window.setTimeout(() => {
      void fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "typing",
          session_id: selectedId,
          actor: "agent",
          is_typing: false,
        }),
      }).catch(() => {});
    }, 2000);
  }

  const waitingCount = sessions.filter((s) => s.status === "waiting_agent").length;

  return (
    <div className="mx-auto w-full max-w-[1260px] rounded-2xl border border-orange-200 bg-white shadow-md overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] lg:h-[640px]">
        {/* Left Sidebar */}
        <aside className="flex flex-col border-b lg:border-b-0 lg:border-r border-orange-100 bg-[#fffaf5]">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#ff7a00] to-[#ff8c1a] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2 font-bold text-sm">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 2H4a2 2 0 00-2 2v18l4-4h14a2 2 0 002-2V4a2 2 0 00-2-2z" />
              </svg>
              <span>Live Chat ({sessions.length})</span>
            </div>
            <button
              type="button"
              onClick={() => void loadSessions(false)}
              className="flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium hover:bg-white/30"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              {loadingList ? "Syncing" : "Online"}
            </button>
          </div>

          <div className="p-3 border-b border-orange-100 bg-white">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 focus-within:border-orange-400">
              <span>Q</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer..."
                className="w-full bg-transparent outline-none text-slate-800"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-orange-50">
            {filteredSessions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No active chats</div>
            ) : (
              filteredSessions.map((s) => {
                const active = s.session_id === selectedId;
                const isPinned = pinnedIds.has(s.session_id);
                const needsReply = s.status === "waiting_agent";
                return (
                  <div
                    key={s.session_id}
                    onClick={() => setSelectedId(s.session_id)}
                    className={`group relative flex cursor-pointer items-center gap-3 px-3.5 py-3 transition ${
                      active ? "bg-orange-50/90" : "hover:bg-white"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700 font-bold text-sm">
                      {(s.customer_name || "V").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {isPinned ? "📌 " : ""}
                          {s.customer_name || "Visitor"}
                        </p>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {formatTime(s.updated_at)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-slate-500">
                          {s.last_message || "No messages yet"}
                        </p>
                        {needsReply ? (
                          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff7a00] px-1 text-[10px] font-bold text-white">
                            1
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="hidden group-hover:flex items-center gap-1 bg-white/95 px-1 rounded shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => togglePin(s.session_id)}
                        className="text-[10px] font-medium text-orange-600 hover:underline"
                      >
                        {isPinned ? "Unpin" : "Pin"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteSession(s.session_id)}
                        className="text-[10px] font-medium text-rose-600 hover:underline"
                      >
                        Del
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom PC Illustration Banner */}
          <div className="relative h-28 border-t border-orange-100 bg-gradient-to-tr from-orange-100/70 via-white to-white p-3 flex items-end justify-between overflow-hidden">
            <div className="text-[11px] leading-snug text-slate-600">
              <p className="font-bold text-slate-800">Marium Computer</p>
              <p>Waiting: {waitingCount}</p>
            </div>
            <svg className="h-20 w-24 shrink-0 text-slate-400" viewBox="0 0 120 90" fill="none">
              <rect x="10" y="14" width="54" height="38" rx="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
              <rect x="16" y="20" width="42" height="24" rx="2" fill="#ffffff" />
              <path d="M32 52h10l4 10H28l4-10z" fill="#cbd5e1" />
              <rect x="74" y="12" width="34" height="54" rx="5" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
              <circle cx="91" cy="24" r="4" fill="#ff7a00" />
              <line x1="81" y1="36" x2="101" y2="36" stroke="#64748b" strokeWidth="2" />
              <line x1="81" y1="44" x2="101" y2="44" stroke="#64748b" strokeWidth="2" />
            </svg>
          </div>
        </aside>

        {/* Right Chat Window */}
        <section className="flex flex-col min-h-0 bg-white">
          {/* Top Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700 font-bold">
                {(activeSession?.customer_name || "V").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {activeSession?.customer_name || "Visitor"}
                </p>
                <p className="flex items-center gap-1.5 text-[11px] text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {customerTyping
                    ? "Typing..."
                    : `Online · Last seen ${formatTime(activeSession?.updated_at) || "recently"}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowProfileModal((v) => !v)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                View Profile
              </button>
              <button
                type="button"
                onClick={() => void endChat()}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
              >
                End Chat
              </button>
            </div>
          </div>

          {showProfileModal && activeSession ? (
            <div className="border-b border-orange-100 bg-orange-50/70 px-5 py-2 text-xs text-slate-700 flex items-center justify-between">
              <span>
                <strong>Session:</strong> {activeSession.session_id} ·{" "}
                <strong>Phone:</strong> {activeSession.customer_phone || "N/A"}
              </span>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-orange-700 font-semibold"
              >
                Close
              </button>
            </div>
          ) : null}

          {errorMsg ? (
            <div className="bg-rose-50 px-5 py-2 text-xs text-rose-700">{errorMsg}</div>
          ) : null}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto bg-[#fcfbfa] px-5 py-4 space-y-4">
            {visibleMessages.map((m, idx) => {
              const isAgent = m.sender === "agent";
              const { src, cleanText } = extractImageSrc(m.text || "");
              const timeStr = formatTime(m.created_at);

              if (isAgent) {
                return (
                  <div key={String(m.id ?? idx)} className="group flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-orange-200 font-black italic text-[#ff7a00] text-sm shadow-sm">
                      M
                    </div>
                    <div className="max-w-[72%]">
                      <div className="rounded-2xl rounded-tl-sm bg-[#ffebd6] px-4 py-2.5 text-[13px] text-slate-900 shadow-sm space-y-2">
                        {src ? (
                          <img
                            src={src}
                            alt="Attachment"
                            onClick={() => setPreviewImg(src)}
                            className="max-h-52 max-w-[260px] cursor-pointer rounded-xl object-contain bg-white"
                          />
                        ) : null}
                        {cleanText ? <p className="whitespace-pre-line">{cleanText}</p> : null}
                      </div>
                      <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-slate-400">
                        <span>{timeStr}</span>
                        <button
                          type="button"
                          onClick={() => void deleteMessage(m.id)}
                          className="opacity-0 group-hover:opacity-100 text-rose-500 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={String(m.id ?? idx)} className="group flex items-end justify-end gap-2.5">
                  <div className="max-w-[72%] flex flex-col items-end">
                    <div className="rounded-2xl rounded-br-sm border border-slate-200 bg-white px-4 py-2.5 text-[13px] text-slate-900 shadow-sm space-y-2">
                      {src ? (
                        <img
                          src={src}
                          alt="Customer attachment"
                          onClick={() => setPreviewImg(src)}
                          className="max-h-52 max-w-[260px] cursor-pointer rounded-xl object-contain"
                        />
                      ) : null}
                      {cleanText ? <p className="whitespace-pre-line">{cleanText}</p> : null}
                    </div>
                    <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-slate-400">
                      <button
                        type="button"
                        onClick={() => void deleteMessage(m.id)}
                        className="opacity-0 group-hover:opacity-100 text-rose-500 hover:underline"
                      >
                        Delete
                      </button>
                      <span>{timeStr}</span>
                      <span className="text-sky-600 font-semibold">✓✓</span>
                    </div>
                  </div>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700 font-bold text-xs">
                    {(activeSession?.customer_name || "V").slice(0, 1).toUpperCase()}
                  </div>
                </div>
              );
            })}

            {customerTyping ? (
              <div className="text-xs italic text-orange-600">Customer is typing...</div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          {customerSeenAt ? (
            <div className="bg-[#fcfbfa] px-5 pb-1 text-right text-[10px] text-slate-400">
              Seen by customer · {formatTime(customerSeenAt)}
            </div>
          ) : null}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendReplyText(reply);
            }}
            className="flex items-center gap-3 border-t border-slate-100 bg-white px-4 py-3"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleAttachImage(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-orange-400 hover:text-orange-600"
            >
              📎
            </button>

            <input
              type="text"
              value={reply}
              onChange={(e) => handleReplyChange(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-sm text-slate-900 outline-none focus:border-[#ff7a00] focus:bg-white"
            />

            <button
              type="submit"
              disabled={sending || !selectedId}
              className="flex items-center gap-1.5 rounded-xl bg-[#ff7a00] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#ea6c00] disabled:opacity-50"
            >
              <span>➤</span>
              <span>{sending ? "..." : "Send"}</span>
            </button>
          </form>
        </section>
      </div>

      {previewImg ? (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <img
            src={previewImg}
            alt="Preview"
            className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}