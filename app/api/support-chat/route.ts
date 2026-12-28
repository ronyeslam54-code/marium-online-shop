import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type PresenceState = {
  customer_typing: boolean;
  customer_typing_at: number;
  agent_typing: boolean;
  agent_typing_at: number;
  customer_seen_at: string;
  agent_seen_at: string;
};

const globalForPresence = globalThis as unknown as {
  __mctChatPresence?: Map<string, PresenceState>;
};

const presenceStore =
  globalForPresence.__mctChatPresence || new Map<string, PresenceState>();
globalForPresence.__mctChatPresence = presenceStore;

const TYPING_TTL_MS = 5000;

function getPresence(sessionId: string) {
  const raw = presenceStore.get(sessionId);
  const now = Date.now();
  return {
    customer_typing: Boolean(raw?.customer_typing && now - (raw.customer_typing_at || 0) < TYPING_TTL_MS),
    agent_typing: Boolean(raw?.agent_typing && now - (raw.agent_typing_at || 0) < TYPING_TTL_MS),
    customer_seen_at: raw?.customer_seen_at || "",
    agent_seen_at: raw?.agent_seen_at || "",
  };
}

function getSupabase() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function summarizeLastMessage(text: string) {
  if (text.includes("data:image/")) {
    const clean = text.replace(/data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/g, "").trim();
    return clean ? `📷 ${clean}` : "📷 Photo";
  }
  return text.slice(0, 120);
}

export async function GET(req: NextRequest) {
  const sb = getSupabase();
  if (!sb) {
    return NextResponse.json({ sessions: [], messages: [], meta: null }, { status: 500 });
  }

  const sessionId = (req.nextUrl.searchParams.get("session_id") || "").trim();

  const { data: convs, error: convErr } = await sb
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (convErr) {
    return NextResponse.json({ error: convErr.message, sessions: [], messages: [], meta: null }, { status: 500 });
  }

  const sessions = (convs || []).map((c: Record<string, unknown>) => {
    const id = String(c.session_id || c.id || "");
    return {
      ...c,
      id,
      session_id: id,
    };
  });

  let messages: Record<string, unknown>[] = [];
  let meta = null;

  if (sessionId) {
    const { data: msgs, error: msgErr } = await sb
      .from("chat_messages")
      .select("*")
      .eq("conversation_id", sessionId)
      .order("created_at", { ascending: true });

    if (msgErr) {
      return NextResponse.json({ error: msgErr.message, sessions, messages: [], meta: null }, { status: 500 });
    }
    messages = msgs || [];
    meta = getPresence(sessionId);
  }

  return NextResponse.json({ sessions, messages, meta });
}

export async function POST(req: NextRequest) {
  const sb = getSupabase();
  if (!sb) {
    return NextResponse.json({ error: "Supabase env missing" }, { status: 500 });
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "customer_message").trim();
  const sessionId = String(body.session_id || body.conversation_id || "").trim();

  if (!sessionId) {
    return NextResponse.json({ error: "session_id required" }, { status: 400 });
  }

  const now = new Date().toISOString();

  if (action === "typing") {
    const actor = body.actor === "agent" ? "agent" : "customer";
    const isTyping = Boolean(body.is_typing);
    const prev = presenceStore.get(sessionId) || {
      customer_typing: false,
      customer_typing_at: 0,
      agent_typing: false,
      agent_typing_at: 0,
      customer_seen_at: "",
      agent_seen_at: "",
    };
    if (actor === "agent") {
      prev.agent_typing = isTyping;
      prev.agent_typing_at = isTyping ? Date.now() : 0;
    } else {
      prev.customer_typing = isTyping;
      prev.customer_typing_at = isTyping ? Date.now() : 0;
    }
    presenceStore.set(sessionId, prev);
    return NextResponse.json({ ok: true, meta: getPresence(sessionId) });
  }

  if (action === "seen") {
    const actor = body.actor === "agent" ? "agent" : "customer";
    const seenAt = String(body.seen_at || now);
    const prev = presenceStore.get(sessionId) || {
      customer_typing: false,
      customer_typing_at: 0,
      agent_typing: false,
      agent_typing_at: 0,
      customer_seen_at: "",
      agent_seen_at: "",
    };
    if (actor === "agent") {
      prev.agent_seen_at = seenAt;
    } else {
      prev.customer_seen_at = seenAt;
    }
    presenceStore.set(sessionId, prev);
    return NextResponse.json({ ok: true, meta: getPresence(sessionId) });
  }

  if (action === "delete_session") {
    await sb.from("chat_messages").delete().eq("conversation_id", sessionId);
    await sb.from("conversations").delete().eq("id", sessionId);
    presenceStore.delete(sessionId);
    return NextResponse.json({ ok: true, session_id: sessionId });
  }

  if (action === "delete_message") {
    const msgId = body.message_id;
    if (msgId !== undefined && msgId !== null && String(msgId).trim() !== "") {
      await sb.from("chat_messages").delete().eq("id", msgId);
    }
    return NextResponse.json({ ok: true, session_id: sessionId });
  }

  if (action === "set_status") {
    const status = String(body.status || "active").trim();
    await sb
      .from("conversations")
      .update({ status, updated_at: now })
      .eq("id", sessionId);

    const { data: msgs } = await sb
      .from("chat_messages")
      .select("*")
      .eq("conversation_id", sessionId)
      .order("created_at", { ascending: true });

    return NextResponse.json({ ok: true, session_id: sessionId, messages: msgs || [], meta: getPresence(sessionId) });
  }

  const text = String(body.text || body.message || "").trim();
  if (!text) {
    return NextResponse.json({ error: "empty message" }, { status: 400 });
  }

  const isAgent = action === "agent_reply" || action === "reply";
  const sender = isAgent ? "agent" : String(body.sender || "customer").trim();
  const customerName = String(body.customer_name || body.name || "Visitor").trim();
  const customerPhone = String(body.customer_phone || body.phone || "").trim();

  // Clear typing status on send
  const prev = presenceStore.get(sessionId);
  if (prev) {
    if (isAgent) {
      prev.agent_typing = false;
      prev.agent_typing_at = 0;
    } else {
      prev.customer_typing = false;
      prev.customer_typing_at = 0;
    }
    presenceStore.set(sessionId, prev);
  }

  const { error: convErr } = await sb.from("conversations").upsert(
    {
      id: sessionId,
      customer_name: customerName || "Visitor",
      customer_phone: customerPhone || null,
      last_message: summarizeLastMessage(text),
      status: isAgent ? "active" : "waiting_agent",
      updated_at: now,
    },
    { onConflict: "id" }
  );

  if (convErr) {
    return NextResponse.json({ error: convErr.message }, { status: 500 });
  }

  const { error: msgErr } = await sb.from("chat_messages").insert({
    conversation_id: sessionId,
    sender,
    text,
    created_at: now,
  });

  if (msgErr) {
    return NextResponse.json({ error: msgErr.message }, { status: 500 });
  }

  const { data: msgs } = await sb
    .from("chat_messages")
    .select("*")
    .eq("conversation_id", sessionId)
    .order("created_at", { ascending: true });

  return NextResponse.json({
    ok: true,
    session_id: sessionId,
    messages: msgs || [],
    meta: getPresence(sessionId),
  });
}