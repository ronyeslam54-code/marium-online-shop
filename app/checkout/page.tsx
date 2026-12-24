"use client";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface CheckoutItem {
  id: string; name: string; slug?: string; category?: string;
  price: number; qty: number; image_url?: string;
}

const CART_KEYS = ["mct_cart", "cart", "marium_cart"];

function isHeavyItem(item: CheckoutItem): boolean {
  const hay = `${item.category ?? ""} ${item.slug ?? ""} ${item.name}`.toLowerCase();
  return /desktop|cpu|full.?pc|pc.?build|monitor|casing|case|cabinet|ups|laptop/.test(hay);
}

function normalizeItems(raw: unknown): CheckoutItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const r = row as Record<string, unknown>;
    const price = Number(r.price ?? 0);
    const qty = Math.max(1, Number(r.qty ?? r.quantity ?? 1) || 1);
    const name = String(r.name ?? r.title ?? "").trim();
    if (!name || Number.isNaN(price)) return [];
    return [{
      id: String(r.id ?? r.slug ?? name), name,
      slug: r.slug ? String(r.slug) : undefined,
      category: r.category ? String(r.category) : undefined,
      price, qty,
      image_url: r.image_url ? String(r.image_url) : undefined,
    }];
  });
}

function readCartFromStorage(): CheckoutItem[] {
  if (typeof window === "undefined") return [];
  try {
    for (const key of CART_KEYS) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : (parsed as { items?: unknown[] })?.items ?? [];
      const normalized = normalizeItems(list);
      if (normalized.length > 0) return normalized;
    }
    const lastRaw = window.localStorage.getItem("mct_last_order_item");
    if (lastRaw) return normalizeItems([JSON.parse(lastRaw)]);
  } catch {}
  return [];
}

export default function CheckoutPage() {
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [deliveryArea, setDeliveryArea] = useState<"inside" | "outside">("inside");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => { setItems(readCartFromStorage()); setLoaded(true); };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const hasHeavyItems = items.some(isHeavyItem);
  const insideCharge = hasHeavyItems ? 150 : 60;
  const outsideCharge = hasHeavyItems ? 500 : 150;
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryCharge = items.length === 0 ? 0 : deliveryArea === "inside" ? insideCharge : outsideCharge;
  const total = subtotal + deliveryCharge;

  function handleAutoDetectLocation() {
    setLocationMsg(null);
    if (!("geolocation" in navigator)) return setLocationMsg("GPS not supported.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&addressdetails=1`);
        const data = await res.json();
        const a = (data?.address || {}) as Record<string, string | undefined>;
        const parts = [
          a.village || a.suburb || a.neighbourhood,
          a.town || a.postcode,
          a.county || a.municipality,
          a.state_district || a.city,
        ].filter(Boolean);
        const formatted = parts.join(", ") || String(data?.display_name || "");
        if (formatted) {
          setAddress(formatted);
          setDeliveryArea(formatted.toLowerCase().includes("joypurhat") ? "inside" : "outside");
          setLocationMsg("Auto-filled from GPS. You can edit it.");
        }
      } catch { setLocationMsg("Could not fetch address."); }
      finally { setLocating(false); }
    }, () => { setLocating(false); setLocationMsg("Location permission denied."); });
  }

  function updateQty(index: number, delta: number) {
    setItems((prev) => {
      const next = prev.map((it, i) => (i === index ? { ...it, qty: it.qty + delta } : it)).filter((it) => it.qty > 0);
      const serialized = JSON.stringify(next);
      CART_KEYS.forEach((k) => window.localStorage.setItem(k, serialized));
      window.dispatchEvent(new Event("storage"));
      return next;
    });
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    const code = `MCT-${Date.now().toString().slice(-6)}`;
    const payload = {
      order_code: code,
      customer_name: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      delivery_area: deliveryArea,
      package_type: hasHeavyItems ? "desktop_or_heavy" : "components",
      note: note.trim() || null,
      items,
      subtotal,
      delivery_charge: deliveryCharge,
      total,
      status: "Pending",
    };

    try {
      const { error: insertError } = await supabase.from("orders").insert(payload);
      if (insertError) {
        console.error("Supabase order insert failed:", insertError);
      }
    } catch (err) {
      console.error("Order insert exception:", err);
    }

    try {
      const existingRaw = window.localStorage.getItem("mct_orders");
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const nextOrders = [
        { ...payload, created_at: new Date().toISOString() },
        ...(Array.isArray(existing) ? existing : []),
      ];
      window.localStorage.setItem("mct_orders", JSON.stringify(nextOrders));
    } catch {}
    CART_KEYS.forEach((k) => window.localStorage.removeItem(k));
    window.localStorage.removeItem("mct_last_order_item");
    window.dispatchEvent(new Event("storage"));
    setItems([]); setOrderId(code); setSubmitting(false);
  }

  return (
    <main className="min-h-[75vh] bg-[#f4f6f9] px-4 py-8 text-slate-900 dark:bg-[#071120] dark:text-slate-100">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold">Checkout</h1>
            <p className="text-xs text-slate-500">Marium Computer &amp; Technology · Pouro Market, Joypurhat</p>
          </div>
          <Link href="/products" className="rounded-lg border px-3 py-1.5 text-xs font-bold">← Continue Shopping</Link>
        </div>
        {orderId ? (
          <div className="rounded-2xl border bg-white p-8 text-center dark:bg-[#0b172a]">
            <h2 className="text-2xl font-extrabold">Order Placed! ID: {orderId}</h2>
            <Link href="/products" className="mt-5 inline-block rounded-xl bg-[#0b57d0] px-5 py-2.5 text-sm font-extrabold text-white">Browse More</Link>
          </div>
        ) : !loaded ? (
          <div className="h-64 animate-pulse rounded-2xl bg-white dark:bg-[#0b172a]" />
        ) : items.length === 0 ? (
          <div className="rounded-2xl border bg-white p-10 text-center dark:bg-[#0b172a]">
            <h2 className="text-lg font-extrabold">No items in your cart to checkout</h2>
            <Link href="/products" className="mt-5 inline-block rounded-xl bg-[#f97316] px-6 py-3 text-sm font-extrabold text-white">Browse Products</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form onSubmit={handlePlaceOrder} className="space-y-4 rounded-2xl border bg-white p-6 dark:bg-[#0b172a] lg:col-span-7">
              <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full Name *" className="w-full rounded-xl border px-4 py-2.5 text-sm dark:bg-[#050d1a]" />
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile / WhatsApp *" className="w-full rounded-xl border px-4 py-2.5 text-sm dark:bg-[#050d1a]" />
              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-xs font-bold">Full Address *</span>
                  <button type="button" onClick={handleAutoDetectLocation} disabled={locating} className="rounded-lg bg-blue-50 px-3 py-1 text-[11px] font-bold text-[#0b57d0]">
                    {locating ? "Detecting..." : "Auto Location (GPS)"}
                  </button>
                </div>
                <textarea required rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Village, Post Office, Thana, District" className="w-full rounded-xl border px-4 py-2.5 text-sm dark:bg-[#050d1a]" />
                {locationMsg && <p className="mt-1 text-[11px] text-slate-500">{locationMsg}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setDeliveryArea("inside")} className={`rounded-xl border px-4 py-3 text-xs font-bold ${deliveryArea === "inside" ? "border-[#0b57d0] bg-blue-50 text-[#0b57d0]" : ""}`}>Inside Joypurhat (৳{insideCharge})</button>
                <button type="button" onClick={() => setDeliveryArea("outside")} className={`rounded-xl border px-4 py-3 text-xs font-bold ${deliveryArea === "outside" ? "border-[#0b57d0] bg-blue-50 text-[#0b57d0]" : ""}`}>{hasHeavyItems ? `Outside Courier (৳${outsideCharge}+)` : `Outside Courier (৳${outsideCharge})`}</button>
              </div>
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (Optional)" className="w-full rounded-xl border px-4 py-2.5 text-sm dark:bg-[#050d1a]" />
              <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#f97316] py-3.5 text-sm font-extrabold text-white">{submitting ? "Processing..." : `Confirm Order · ৳${total.toLocaleString()}`}</button>
            </form>
            <div className="h-fit rounded-2xl border bg-white p-6 dark:bg-[#0b172a] lg:col-span-5">
              <h2 className="text-lg font-extrabold">Order Summary</h2>
              {items.map((item, i) => (
                <div key={`${item.id}-${i}`} className="flex items-center justify-between border-b py-3">
                  <div><p className="text-sm font-bold">{item.name}</p><p className="text-xs text-slate-500">৳{item.price.toLocaleString()} each</p></div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => updateQty(i, -1)} className="h-7 w-7 rounded border text-xs font-bold">−</button>
                    <span className="text-xs font-extrabold">{item.qty}</span>
                    <button type="button" onClick={() => updateQty(i, 1)} className="h-7 w-7 rounded border text-xs font-bold">+</button>
                  </div>
                </div>
              ))}
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>৳{subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Delivery Charge</span><span>৳{deliveryCharge.toLocaleString()}</span></div>
                <div className="flex justify-between border-t pt-2 text-base font-extrabold"><span>Total</span><span>৳{total.toLocaleString()}</span></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
