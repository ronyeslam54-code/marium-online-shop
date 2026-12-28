"use client";

import React, { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { playChatBeep, showChatNotification } from "@/lib/chatNotify";
import { useBackgroundChatUnreadSync } from "@/lib/chatUnreadSync";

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

type Props = {
  onUnreadChange?: (count: number) => void;
};

const STORAGE_KEYS = {
  pinnedSessions: "mct_admin_pinned_sessions_v1",
  deletedSessions: "mct_admin_deleted_sessions_v1",
  pinnedMsgs: "mct_admin_pinned_msgs_v1",
  deletedMsgs: "mct_admin_deleted_msgs_v1",
};

function readIdSet(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeIdSet(key: string, ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage quota errors
  }
}

function getMsgKey(sessionId: string, m: ChatMsg, idx: number): string {
  if (m.id !== undefined && m.id !== null && String(m.id).trim() !== "") {
    return `${sessionId}::${String(m.id)}`;
  }
  return `${sessionId}::${m.sender}::${m.created_at || ""}::${idx}`;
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

export default function AdminLiveChatTab({ onUnreadChange }: Props) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reply, setReply] = useState("");
  const [imageData, setImageData] = useState<string>("");
  const [imageName, setImageName] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [customerTyping, setCustomerTyping] = useState(false);
  const [customerSeenAt, setCustomerSeenAt] = useState<string>("");
  const adminTypingTimerRef = useRef<number | null>(null);

  const [pinnedSessionIds, setPinnedSessionIds] = useState<string[]>(() =>
    readIdSet(STORAGE_KEYS.pinnedSessions)
  );
  const [deletedSessionIds, setDeletedSessionIds] = useState<string[]>(() =>
    readIdSet(STORAGE_KEYS.deletedSessions)
  );
  const [pinnedMsgKeys, setPinnedMsgKeys] = useState<string[]>(() =>
    readIdSet(STORAGE_KEYS.pinnedMsgs)
  );
  const [deletedMsgKeys, setDeletedMsgKeys] = useState<string[]>(() =>
    readIdSet(STORAGE_KEYS.deletedMsgs)
  );

  const selectedRef = useRef("");
  selectedRef.current = selectedId;
  const fetchingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const deletedSessionSet = useMemo(() => new Set(deletedSessionIds), [deletedSessionIds]);
  const pinnedSessionSet = useMemo(() => new Set(pinnedSessionIds), [pinnedSessionIds]);
  const deletedMsgSet = useMemo(() => new Set(deletedMsgKeys), [deletedMsgKeys]);
  const pinnedMsgSet = useMemo(() => new Set(pinnedMsgKeys), [pinnedMsgKeys]);

  const visibleSessions = useMemo(() => {
    const filtered = sessions.filter((s) => !deletedSessionSet.has(s.session_id));
    return [...filtered].sort((a, b) => {
      const aPin = pinnedSessionSet.has(a.session_id) ? 1 : 0;
      const bPin = pinnedSessionSet.has(b.session_id) ? 1 : 0;
      return bPin - aPin;
    });
  }, [sessions, deletedSessionSet, pinnedSessionSet]);

  const visibleMessages = useMemo(() => {
    return messages
      .map((m, idx) => ({ m, idx, key: getMsgKey(selectedId, m, idx) }))
      .filter(({ key }) => !deletedMsgSet.has(key));
  }, [messages, selectedId, deletedMsgSet]);

  const pinnedMessages = useMemo(() => {
    return visibleMessages.filter(({ key }) => pinnedMsgSet.has(key));
  }, [visibleMessages, pinnedMsgSet]);

  const unreadCount = visibleSessions.filter((s) => s.status === "waiting_agent").length;
  const prevUnreadRef = useRef<number | null>(null);
  useBackgroundChatUnreadSync(true);

  useEffect(() => {
    onUnreadChange?.(unreadCount);
    if (prevUnreadRef.current !== null && unreadCount > prevUnreadRef.current) {
      playChatBeep();
      showChatNotification(
        "Marium Computer - New Customer Chat",
        `${unreadCount} session(s) waiting for agent reply`,
        "mct-admin-chat"
      );
    }
    prevUnreadRef.current = unreadCount;
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("mct-chat-unread", { detail: { count: unreadCount } })
      );
      const links = document.querySelectorAll("a, button");
      links.forEach((el) => {
        const label = (el.textContent || "").trim();
        if (label === "Live Chat" || /^Live Chat\s*\d*$/i.test(label)) {
          let badge = el.querySelector("[data-mct-unread-badge]") as HTMLElement | null;
          if (!badge) {
            badge = document.createElement("span");
            badge.setAttribute("data-mct-unread-badge", "1");
            badge.className =
              "ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full bg-orange-100 px-1.5 py-0.5 text-[11px] font-bold text-orange-700";
            el.classList.add("flex", "items-center");
            el.appendChild(badge);
          }
          badge.textContent = String(unreadCount);
          badge.style.display = unreadCount > 0 ? "inline-flex" : "none";
        }
      });
    }
  }, [unreadCount, onUnreadChange]);

  function togglePinSession(sessionId: string) {
    setPinnedSessionIds((prev) => {
      const next = prev.includes(sessionId)
        ? prev.filter((id) => id !== sessionId)
        : [...prev, sessionId];
      writeIdSet(STORAGE_KEYS.pinnedSessions, next);
      return next;
    });
  }

  async function handleDeleteSession(sessionId: string) {
    setDeletedSessionIds((prev) => {
      const next = [...prev, sessionId];
      writeIdSet(STORAGE_KEYS.deletedSessions, next);
      return next;
    });
    if (selectedId === sessionId) {
      const remaining = visibleSessions.filter((s) => s.session_id !== sessionId);
      setSelectedId(remaining[0]?.session_id || "");
    }
    try {
      await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_session", session_id: sessionId }),
      });
    } catch {
      // local hide remains active
    }
  }

  function togglePinMessage(msgKey: string) {
    setPinnedMsgKeys((prev) => {
      const next = prev.includes(msgKey)
        ? prev.filter((k) => k !== msgKey)
        : [...prev, msgKey];
      writeIdSet(STORAGE_KEYS.pinnedMsgs, next);
      return next;
    });
  }

  async function handleDeleteMessage(msgKey: string, msg: ChatMsg) {
    setDeletedMsgKeys((prev) => {
      const next = [...prev, msgKey];
      writeIdSet(STORAGE_KEYS.deletedMsgs, next);
      return next;
    });
    setPinnedMsgKeys((prev) => {
      const next = prev.filter((k) => k !== msgKey);
      writeIdSet(STORAGE_KEYS.pinnedMsgs, next);
      return next;
    });
    try {
      await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_message",
          session_id: selectedId,
          message_id: msg.id ?? null,
        }),
      });
    } catch {
      // local hide remains active
    }
  }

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

      const activeList = list.filter((s) => !deletedSessionSet.has(s.session_id));
      if (activeList.length > 0) {
        const current = selectedRef.current;
        const exists = activeList.some((s) => s.session_id === current);
        if (!keepSelection || !current || !exists) {
          setSelectedId(activeList[0].session_id);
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
      if (res.ok) {
        const meta = data.meta || data.session || {};
        if (selectedRef.current === sid) {
          setCustomerTyping(Boolean(meta.customer_typing));
          if (meta.customer_seen_at) setCustomerSeenAt(String(meta.customer_seen_at));
        }
      }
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
      void fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seen", session_id: selectedId, actor: "agent", seen_at: new Date().toISOString() }),
      }).catch(() => {});
    } else {
      setMessages([]);
    }
  }, [selectedId]);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Only image files (JPG, PNG, WebP) can be previewed.");
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
      setImageName(file.name);
      setErrorMsg("");
    } catch {
      setErrorMsg("Could not read image file.");
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    const rawText = reply.trim();
    const text = imageData
      ? rawText
        ? `${rawText}\n${imageData}`
        : imageData
      : rawText;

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
    setImageData("");
    setImageName("");
    if (fileInputRef.current) fileInputRef.current.value = "";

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
        setReply(rawText);
        return;
      }
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
      await fetchSessions(true);
    } catch {
      setErrorMsg("Network error while sending reply");
      setReply(rawText);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ff7a00] px-4 py-1.5 text-sm font-bold text-white shadow-sm">
          <span>Live Chat</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-orange-600">
            {unreadCount}
          </span>
        </div>
      </div>

      <div className="grid  gap-4 md: mx-auto w-full   items-stretch gap-4 lg: lg:h-[calc(100vh-250px)] lg:min-h-[480px] lg:max-h-[680px] mx-auto grid w-full max-w-[1320px] grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:h-[620px] items-stretch">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Customer Chats ({visibleSessions.length})
            </h3>
            <button
              type="button"
              onClick={() => void fetchSessions(true)}
              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sync
            </button>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto min-h-0 flex-1 overflow-y-auto rounded-2xl border border-orange-100 px-5 py-4 space-y-3">
            {visibleSessions.map((s) => {
              const isSelected = s.session_id === selectedId;
              const isPinned = pinnedSessionSet.has(s.session_id);
              const needsReply = s.status === "waiting_agent";
              return (
                <div
                  key={s.session_id}
                  className={`rounded-xl border p-3 transition ${
                    isSelected
                      ? "border-slate-900 ring-1 ring-slate-900 bg-white"
                      : needsReply
                      ? "border-rose-300 bg-rose-50/80 hover:bg-rose-50"
                      : "border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(s.session_id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {isPinned ? "📌 " : ""}
                        {s.customer_name || "Visitor"}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold border ${
                          needsReply
                            ? "bg-rose-100 text-rose-700 border-rose-200"
                            : "bg-emerald-100 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {needsReply ? "Needs Reply" : s.status || "Replied"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{s.customer_phone || "No phone"}</p>
                    <p className="mt-1 truncate text-xs text-slate-700">{s.last_message || ""}</p>
                  </button>

                  <div className="mt-2 flex items-center justify-end gap-1.5 border-t border-black/5 pt-1.5">
                    <button
                      type="button"
                      onClick={() => togglePinSession(s.session_id)}
                      className="rounded px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-black/5"
                    >
                      {isPinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSession(s.session_id)}
                      className="rounded px-2 py-0.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-[540px] flex-col rounded-xl border border-slate-200 bg-white md:col-span-2">
          {pinnedMessages.length > 0 ? (
            <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2">
              <p className="mb-1 text-[11px] font-bold text-amber-900">
                📌 Pinned Messages ({pinnedMessages.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {pinnedMessages.map(({ m, key }) => {
                  const { cleanText, src } = extractImageSrc(m.text || "");
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePinMessage(key)}
                      className="max-w-full truncate rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] text-slate-800 hover:bg-amber-100"
                      title="Click to unpin"
                    >
                      {cleanText || (src ? "[Image]" : "")} ✕
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex-1 space-y-2.5 overflow-y-auto p-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-orange-100 px-5 py-4 space-y-3">
            {loadingMsgs && visibleMessages.length === 0 ? (
              <p className="text-xs text-slate-400">Loading messages...</p>
            ) : visibleMessages.length === 0 ? (
              <p className="text-xs text-slate-400">No messages in this chat yet.</p>
            ) : (
              visibleMessages.map(({ m, key }) => {
                const isAgent = m.sender === "agent";
                const isPinned = pinnedMsgSet.has(key);
                const { src, cleanText } = extractImageSrc(m.text || "");
                return (
                  <div
                    key={key}
                    className={`group flex flex-col ${isAgent ? "items-end" : "items-start"}`}
                  >
                    <div className="mb-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{m.sender}</span>
                      {isPinned ? <span className="text-amber-600 font-semibold">Pinned</span> : null}
                      <button
                        type="button"
                        onClick={() => togglePinMessage(key)}
                        className="opacity-70 hover:opacity-100 hover:text-slate-700"
                      >
                        {isPinned ? "Unpin" : "Pin"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMessage(key, m)}
                        className="opacity-70 hover:opacity-100 text-rose-600"
                      >
                        Delete
                      </button>
                    </div>
                    <div
                      className={`max-w-[75%] space-y-2 rounded-2xl px-3.5 py-2 text-sm ${
                        isAgent
                          ? "bg-[#ff7a00] text-white"
                          : "bg-[#1e293b] text-white"
                      } ${isPinned ? "ring-2 ring-amber-400" : ""}`}
                    >
                      {src ? (
                        <img
                          src={src}
                          alt="Attachment"
                          onClick={() => setPreviewImg(src)}
                          className="cursor-pointer rounded-lg object-contain bg-white/10 max-h-48 max-w-[260px]"
                        />
                      ) : null}
                      {cleanText ? <p className="whitespace-pre-line">{cleanText}</p> : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {(customerTyping || customerSeenAt) ? (
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-1.5 text-[11px] text-slate-500">
              <span>{customerTyping ? "Customer is typing..." : ""}</span>
              <span>{customerSeenAt ? "Seen by customer" : ""}</span>
            </div>
          ) : null}
          {errorMsg ? (
            <p className="px-4 pb-1 text-xs font-semibold text-rose-600">{errorMsg}</p>
          ) : null}

          {imageData ? (
            <div className="flex items-center justify-between border-t border-orange-100 bg-orange-50 px-3.5 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <img src={imageData} alt="Selected" className="h-10 w-10 rounded-md object-cover border border-orange-200" />
                <span className="truncate text-xs text-orange-800">{imageName}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImageData("");
                  setImageName("");
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-xs font-bold text-orange-700 hover:text-orange-950"
              >
                ✕
              </button>
            </div>
          ) : null}

          <form onSubmit={handleReply} className="flex items-center gap-2 border-t border-slate-200 p-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!selectedId}
              aria-label="Attach Image"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              📎
            </button>
            <input
              type="text"
              value={reply}
              onChange={(e) => {
                const val = e.target.value;
                setReply(val);
                if (selectedId) {
                  void fetch("/api/support-chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "typing", session_id: selectedId, actor: "agent", is_typing: val.trim().length > 0 }),
                  }).catch(() => {});
                  if (adminTypingTimerRef.current) window.clearTimeout(adminTypingTimerRef.current);
                  adminTypingTimerRef.current = window.setTimeout(() => {
                    void fetch("/api/support-chat", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "typing", session_id: selectedId, actor: "agent", is_typing: false }),
                    }).catch(() => {});
                  }, 2000);
                }
              }}
              placeholder="Live বা delayed রিপ্লাই লিখুন..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={sending || !selectedId}
              className="rounded-lg bg-[#ff7a00] px-5 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {sending ? "Sending..." : "Reply"}
            </button>
          </form>
        </div>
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
