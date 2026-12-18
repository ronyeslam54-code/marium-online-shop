import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

interface ShipmentRecord {
  order_code: string;
  phone: string;
  courier: "steadfast" | "pathao";
  tracking_code: string;
  updated_at: string;
}

const SHIP_PATH = path.join(process.cwd(), ".mct-shipments.json");

function readShipments(): ShipmentRecord[] {
  try {
    if (!fs.existsSync(SHIP_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(SHIP_PATH, "utf8")) as ShipmentRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeShipments(list: ShipmentRecord[]) {
  try {
    fs.writeFileSync(SHIP_PATH, JSON.stringify(list, null, 2), "utf8");
  } catch {}
}

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^88/, "");
}

async function trackSteadfast(trackingCode: string) {
  const apiKey = process.env.STEADFAST_API_KEY;
  const secretKey = process.env.STEADFAST_SECRET_KEY;
  if (!apiKey || !secretKey) {
    return { ok: false, configured: false, status: "API Key Pending", location: "Steadfast Portal" };
  }

  try {
    const res = await fetch(
      `https://portal.packzy.com/api/v1/status_by_trackingcode/${encodeURIComponent(trackingCode)}`,
      {
        headers: {
          "Api-Key": apiKey,
          "Secret-Key": secretKey,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );
    const data = await res.json().catch(() => ({}));
    const status = data?.delivery_status || data?.status || null;
    const ok = res.ok && Boolean(status) && String(status).toLowerCase() !== "invalid";
    return {
      ok,
      configured: true,
      status: status || "Not Found",
      location: data?.hub_name || data?.current_location || "Steadfast Hub",
    };
  } catch {
    return { ok: false, configured: true, status: "Lookup Failed", location: "Steadfast Hub" };
  }
}

async function trackPathao(consignmentId: string) {
  const baseUrl = process.env.PATHAO_BASE_URL || "https://api-hermes.pathao.com";
  const clientId = process.env.PATHAO_CLIENT_ID;
  const clientSecret = process.env.PATHAO_CLIENT_SECRET;
  const username = process.env.PATHAO_USERNAME;
  const password = process.env.PATHAO_PASSWORD;

  if (!clientId || !clientSecret || !username || !password) {
    return { ok: false, configured: false, status: "Login Pending", location: "Pathao Merchant Panel" };
  }

  try {
    const tokenRes = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "password",
        username,
        password,
      }),
      cache: "no-store",
    });

    const tokenData = await tokenRes.json().catch(() => ({}));
    const accessToken = tokenData?.access_token;
    if (!accessToken) {
      return { ok: false, configured: false, status: "Auth Failed", location: "Pathao Merchant Panel" };
    }

    const infoRes = await fetch(
      `${baseUrl}/aladdin/api/v1/orders/${encodeURIComponent(consignmentId)}/info`,
      {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
        cache: "no-store",
      }
    );

    const infoData = await infoRes.json().catch(() => ({}));
    const status = infoData?.data?.order_status || null;
    const ok = infoRes.ok && Boolean(status);
    return {
      ok,
      configured: true,
      status: status || "Not Found",
      location: infoData?.data?.city_name || infoData?.data?.zone_name || "Pathao Hub",
    };
  } catch {
    return { ok: false, configured: true, status: "Lookup Failed", location: "Pathao Hub" };
  }
}

export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") || "").trim();
  if (!query) {
    return NextResponse.json({ error: "অর্ডার নম্বর বা মোবাইল নম্বর দিন" }, { status: 400 });
  }

  const shipments = readShipments();
  const cleanPhone = normalizePhone(query);
  const lowerQ = query.toLowerCase();

  const matched = shipments.find(
    (s) =>
      s.order_code.toLowerCase() === lowerQ ||
      s.tracking_code.toLowerCase() === lowerQ ||
      (cleanPhone.length >= 10 && normalizePhone(s.phone) === cleanPhone)
  );

  const trackingCode = matched?.tracking_code || query;

  const order: Array<"steadfast" | "pathao"> =
    matched?.courier === "pathao"
      ? ["pathao", "steadfast"]
      : ["steadfast", "pathao"];

  const results = await Promise.all(
    order.map(async (courier) => {
      const res = courier === "pathao" ? await trackPathao(trackingCode) : await trackSteadfast(trackingCode);
      return { courier, tracking_code: trackingCode, ...res };
    })
  );

  const hit = results.find((r) => r.ok) || results[0];

  return NextResponse.json({
    found: Boolean(matched || results.some((r) => r.ok)),
    order_code: matched?.order_code || null,
    phone: matched?.phone || null,
    courier: hit.courier,
    tracking_code: trackingCode,
    status: hit.status,
    location: hit.location,
    configured: hit.configured,
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as ShipmentRecord;
  if (!body.order_code || !body.tracking_code || !body.courier) {
    return NextResponse.json({ error: "order_code, courier, tracking_code required" }, { status: 400 });
  }

  const list = readShipments().filter(
    (s) => s.order_code.toLowerCase() !== body.order_code.toLowerCase()
  );
  list.unshift({
    order_code: body.order_code.trim(),
    phone: (body.phone || "").trim(),
    courier: body.courier,
    tracking_code: body.tracking_code.trim(),
    updated_at: new Date().toISOString(),
  });
  writeShipments(list);
  return NextResponse.json({ ok: true, count: list.length });
}