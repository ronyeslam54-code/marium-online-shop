"use client";

import { useEffect } from "react";

type SessionRow = {
  session_id?: string;
  status?: string | null;
};

export function applyLiveChatBadge(count: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("mct-chat-unread", { detail: { count } }));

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
      badge.textContent = String(count);
      badge.style.display = count > 0 ? "inline-flex" : "none";
    }
  });
}

export function useBackgroundChatUnreadSync(enabled = true): void {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let active = true;

    const readDeleted = (): Set<string> => {
      try {
        const raw = window.localStorage.getItem("mct_admin_deleted_sessions_v1");
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr.map(String) : []);
      } catch {
        return new Set();
      }
    };

    const tick = async () => {
      try {
        const res = await fetch("/api/support-chat", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!active || !res.ok) return;
        const list: SessionRow[] = Array.isArray(data.sessions) ? data.sessions : [];
        const deleted = readDeleted();
        const count = list.filter(
          (s) => s.session_id && !deleted.has(s.session_id) && s.status === "waiting_agent"
        ).length;
        applyLiveChatBadge(count);
      } catch {
        // ignore transient network errors
      }
    };

    void tick();
    const id = window.setInterval(() => void tick(), 4000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [enabled]);
}
