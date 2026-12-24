import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabaseAdmin() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id")?.trim() || "";
  const sb = getSupabaseAdmin();

  if (!sb) {
    return NextResponse.json(
      { error: "Supabase env missing", sessions: [], messages: [] },
      { status: 500 }
    );
  }

  try {
    const { data: sessions, error: sErr } = await sb
      .from("conversations")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(100);

    if (sErr) {
      return NextResponse.json(
        { error: sErr.message, sessions: [], messages: [] },
        { status: 500 }
      );
    }

    let messages: unknown[] = [];
    if (sessionId) {
      const { data: msgs, error: mErr } = await sb
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", sessionId)
        .order("created_at", { ascending: true });

      if (mErr) {
        return NextResponse.json(
          { error: mErr.message, sessions: sessions || [], messages: [] },
          { status: 500 }
        );
      }
      messages = msgs || [];
    }

    return NextResponse.json({ sessions: sessions || [], messages });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load chat";
    return NextResponse.json(
      { error: msg, sessions: [], messages: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase env missing" },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const action = String(body?.action || "send").trim();
    const sessionId = String(body?.session_id || body?.conversation_id || "").trim();
    const text = String(body?.text || body?.message || "").trim();
    const sender =
      action === "reply"
        ? "agent"
        : String(body?.sender || "customer").trim();
    const customerName = String(body?.customer_name || body?.name || "Visitor").trim();
    const customerPhone = String(body?.customer_phone || body?.phone || "").trim();

    if (!sessionId) {
      return NextResponse.json({ error: "session_id required" }, { status: 400 });
    }
    if (!text) {
      return NextResponse.json({ error: "empty message" }, { status: 400 });
    }

    const now = new Date().toISOString();

    const { error: convErr } = await sb.from("conversations").upsert(
      {
        id: sessionId,
        customer_name: customerName || "Visitor",
        customer_phone: customerPhone || null,
        last_message: text,
        status: action === "reply" ? "active" : "open",
        updated_at: now,
      },
      { onConflict: "id" }
    );

    if (convErr) {
      return NextResponse.json({ error: convErr.message }, { status: 500 });
    }

    const { data: inserted, error: msgErr } = await sb
      .from("chat_messages")
      .insert({
        conversation_id: sessionId,
        sender,
        text,
        created_at: now,
      })
      .select("*")
      .single();

    if (msgErr) {
      return NextResponse.json({ error: msgErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, session_id: sessionId, message: inserted });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save chat";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
