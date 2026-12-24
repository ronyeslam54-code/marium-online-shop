import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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
    return NextResponse.json({ sessions: [], messages: [] }, { status: 500 });
  }

  const sessionId = (req.nextUrl.searchParams.get("session_id") || "").trim();

  const { data: convs, error: convErr } = await sb
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (convErr) {
    return NextResponse.json({ error: convErr.message, sessions: [], messages: [] }, { status: 500 });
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
  if (sessionId) {
    const { data: msgs, error: msgErr } = await sb
      .from("chat_messages")
      .select("*")
      .eq("conversation_id", sessionId)
      .order("created_at", { ascending: true });

    if (msgErr) {
      return NextResponse.json({ error: msgErr.message, sessions, messages: [] }, { status: 500 });
    }
    messages = msgs || [];
  }

  return NextResponse.json({ sessions, messages });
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

    return NextResponse.json({ ok: true, session_id: sessionId, messages: msgs || [] });
  }

  const text = String(body.text || body.message || "").trim();
  if (!text) {
    return NextResponse.json({ error: "empty message" }, { status: 400 });
  }

  const isAgent = action === "agent_reply" || action === "reply";
  const sender = isAgent ? "agent" : String(body.sender || "customer").trim();
  const customerName = String(body.customer_name || body.name || "Visitor").trim();
  const customerPhone = String(body.customer_phone || body.phone || "").trim();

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
  });
}
