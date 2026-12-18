import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

interface ChatMsg {
  id: string;
  session_id: string;
  sender: "customer" | "bot" | "agent";
  message: string;
  created_at: string;
}

interface ChatSession {
  session_id: string;
  customer_name?: string | null;
  phone?: string | null;
  status: "bot" | "waiting_agent" | "agent_active" | "closed";
  unread_for_admin: number;
  last_message?: string | null;
  last_message_at: string;
}

interface StoreData {
  sessions: Record<string, ChatSession>;
  messages: Record<string, ChatMsg[]>;
}

const STORE_PATH = path.join(process.cwd(), ".mct-chat-store.json");

function readStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as StoreData;
      return {
        sessions: parsed.sessions || {},
        messages: parsed.messages || {},
      };
    }
  } catch {}
  return { sessions: {}, messages: {} };
}

function writeStore(data: StoreData) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch {}
}

function getBotReply(text: string): { reply: string | null; handover: boolean } {
  const q = text.toLowerCase().trim();

  if (
    q.includes("agent") ||
    q.includes("human") ||
    q.includes("এজেন্ট") ||
    q.includes("মানুষ") ||
    q.includes("কথা বল")
  ) {
    return { reply: null, handover: true };
  }

  if (
    q.includes("location") ||
    q.includes("locaiton") ||
    q.includes("address") ||
    q.includes("লোকেশন") ||
    q.includes("কোথায়") ||
    q.includes("kothay") ||
    q.includes("ঠিকানা")
  ) {
    return {
      handover: false,
      reply:
        "Marium Computer & Technology, Pouro Market, Joypurhat। কল/WhatsApp: +8801873885519।",
    };
  }

  if (
    q.includes("delivery") ||
    q.includes("ডেলিভারি") ||
    q.includes("cod") ||
    q.includes("চার্জ") ||
    q.includes("charge") ||
    q.includes("কুরিয়ার")
  ) {
    return {
      handover: false,
      reply:
        "COD ডেলিভারি চার্জ: জয়পুরহাট সদরে কম্পোনেন্ট ৳৬০ ও পিসি/হেভি ৳১৫০। বাইরে কম্পোনেন্ট ৳১৫০ এবং পিসি/মনিটর আনুমানিক ৳৫০০+।",
    };
  }

  if (q.includes("warranty") || q.includes("ওয়ারেন্টি") || q.includes("replacement")) {
    return {
      handover: false,
      reply:
        "ওয়ারেন্টি: Used মাদারবোর্ডে সাধারণত ১ মাস রিপ্লেসমেন্ট; RAM/SSD/নতুন পার্টসে লিস্টিং অনুযায়ী ওয়ারেন্টি প্রযোজ্য।",
    };
  }

  return { reply: null, handover: true };
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id");
  const store = readStore();

  if (sessionId) {
    return NextResponse.json({
      session: store.sessions[sessionId] || null,
      messages: store.messages[sessionId] || [],
    });
  }

  const sessions = Object.values(store.sessions).sort(
    (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  );
  return NextResponse.json({ sessions });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    action: "customer_send" | "agent_reply" | "set_status" | "connect_agent";
    session_id: string;
    customer_name?: string | null;
    phone?: string | null;
    message?: string;
    status?: "bot" | "waiting_agent" | "agent_active" | "closed";
  };

  const { action, session_id } = body;
  if (!session_id) {
    return NextResponse.json({ error: "session_id required" }, { status: 400 });
  }

  const store = readStore();
  const now = new Date().toISOString();

  const existingSession: ChatSession = store.sessions[session_id] || {
    session_id,
    customer_name: body.customer_name || null,
    phone: body.phone || null,
    status: "bot",
    unread_for_admin: 0,
    last_message: "",
    last_message_at: now,
  };

  if (body.customer_name !== undefined) existingSession.customer_name = body.customer_name;
  if (body.phone !== undefined) existingSession.phone = body.phone;

  if (!store.messages[session_id]) store.messages[session_id] = [];

  if (action === "customer_send") {
    const text = (body.message || "").trim();
    if (!text) return NextResponse.json({ error: "empty message" }, { status: 400 });

    const custMsg: ChatMsg = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      session_id,
      sender: "customer",
      message: text,
      created_at: now,
    };
    store.messages[session_id].push(custMsg);
    existingSession.last_message = text;
    existingSession.last_message_at = now;
    existingSession.unread_for_admin = Number(existingSession.unread_for_admin || 0) + 1;

    if (existingSession.status === "bot") {
      const botRes = getBotReply(text);
      if (botRes.handover || !botRes.reply) {
        existingSession.status = "waiting_agent";
        const handoverMsg: ChatMsg = {
          id: `m-${Date.now()}-h`,
          session_id,
          sender: "bot",
          message:
            "এই প্রশ্নের উত্তর বটের কাছে নেই—আপনাকে সরাসরি এজেন্টের সাথে কানেক্ট করা হচ্ছে। একটু অপেক্ষা করুন।",
          created_at: new Date(Date.now() + 10).toISOString(),
        };
        store.messages[session_id].push(handoverMsg);
      } else {
        const replyMsg: ChatMsg = {
          id: `m-${Date.now()}-b`,
          session_id,
          sender: "bot",
          message: botRes.reply,
          created_at: new Date(Date.now() + 10).toISOString(),
        };
        store.messages[session_id].push(replyMsg);
      }
    }

    store.sessions[session_id] = existingSession;
    writeStore(store);
    return NextResponse.json({ session: existingSession, messages: store.messages[session_id] });
  }

  if (action === "connect_agent") {
    existingSession.status = "waiting_agent";
    existingSession.unread_for_admin = Number(existingSession.unread_for_admin || 0) + 1;
    existingSession.last_message = "Customer requested agent";
    existingSession.last_message_at = now;
    store.messages[session_id].push({
      id: `m-${Date.now()}-c`,
      session_id,
      sender: "bot",
      message: "আপনার চ্যাট এজেন্ট কিউতে পাঠানো হয়েছে। একটু অপেক্ষা করুন।",
      created_at: now,
    });
    store.sessions[session_id] = existingSession;
    writeStore(store);
    return NextResponse.json({ session: existingSession, messages: store.messages[session_id] });
  }

  if (action === "agent_reply") {
    const text = (body.message || "").trim();
    if (!text) return NextResponse.json({ error: "empty reply" }, { status: 400 });

    store.messages[session_id].push({
      id: `m-${Date.now()}-a`,
      session_id,
      sender: "agent",
      message: text,
      created_at: now,
    });
    existingSession.status = "agent_active";
    existingSession.unread_for_admin = 0;
    existingSession.last_message = text;
    existingSession.last_message_at = now;
    store.sessions[session_id] = existingSession;
    writeStore(store);
    return NextResponse.json({ session: existingSession, messages: store.messages[session_id] });
  }

  if (action === "set_status" && body.status) {
    existingSession.status = body.status;
    if (body.status === "bot" || body.status === "closed") {
      existingSession.unread_for_admin = 0;
    }
    store.sessions[session_id] = existingSession;
    writeStore(store);
    return NextResponse.json({ session: existingSession, messages: store.messages[session_id] });
  }

  return NextResponse.json({ error: "invalid action" }, { status: 400 });
}
