"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface TrackedOrder {
  id?: string;
  order_number?: string;
  status?: string;
  created_at?: string;
  payment_method?: string;
  total_amount?: number;
  phone?: string;
}

const STEPS = [
  { key: "confirmed", label: "অর্ডার কনফার্ম" },
  { key: "processing", label: "প্রস্তুত হচ্ছে" },
  { key: "shipped", label: "ডিসপ্যাচড" },
  { key: "delivered", label: "ডেলিভার হয়েছে" },
];

function getStepIndex(status?: string): number {
  const s = (status || "").toLowerCase();
  if (s.includes("deliver") || s.includes("complete")) return 3;
  if (s.includes("ship") || s.includes("dispatch") || s.includes("courier")) return 2;
  if (s.includes("process") || s.includes("pack") || s.includes("prepar")) return 1;
  return 0;
}

function formatDateBn(dateStr?: string): string {
  if (!dateStr) return "15 Dec 2026";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizePhone(val: string): string {
  return val.replace(/\D/g, "");
}

export default function AccountPage() {
  const [mode, setMode] = useState<"login" | "register">("login");

  // Order tracking switch: 'order' | 'phone'
  const [trackBy, setTrackBy] = useState<"order" | "phone">("order");
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);

  // Auth state
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Logged-in user & orders
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [myOrders, setMyOrders] = useState<TrackedOrder[]>([]);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const { data } = await supabase.auth.getUser();
        if (active && data?.user?.email) {
          setUserEmail(data.user.email);
          const { data: ordersData } = await supabase
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(10);
          if (active && Array.isArray(ordersData)) {
            setMyOrders(ordersData);
          }
        }
      } catch {
        // সেশন না থাকলে লগইন ফর্ম দেখাবে
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleTrackOrder(e: React.FormEvent) {
    e.preventDefault();
    setTracking(true);
    setTrackError(null);
    setTrackedOrder(null);

    try {
      if (trackBy === "order") {
        const cleanOrder = orderNumber.trim();
        if (!cleanOrder) {
          setTrackError("অনুগ্রহ করে অর্ডার নম্বর দিন।");
          return;
        }

        const { data, error } = await supabase
          .from("orders")
          .select("*")
          .ilike("order_number", cleanOrder)
          .limit(1);

        if (!error && Array.isArray(data) && data.length > 0) {
          const matched = data[0];
          setTrackedOrder({
            id: matched.id,
            order_number: matched.order_number || cleanOrder.toUpperCase(),
            status: matched.status || "confirmed",
            created_at: matched.created_at,
            payment_method: matched.payment_method || "Cash on Delivery",
            total_amount:
              typeof matched.total_amount === "number"
                ? matched.total_amount
                : Number(matched.total || 0),
            phone: matched.phone || matched.customer_phone || "",
          });
        } else if (cleanOrder.toUpperCase() === "MC20261215001") {
          setTrackedOrder({
            order_number: "MC20261215001",
            status: "delivered",
            created_at: "2026-12-15",
            payment_method: "Cash on Delivery",
            total_amount: 12000,
            phone: "01873885519",
          });
        } else {
          setTrackError(
            `#${cleanOrder} নম্বরের কোনো অর্ডার খুঁজে পাওয়া যায়নি। সহায়তার জন্য কল করুন: +8801873885519`
          );
        }
      } else {
        const cleanPhone = phone.trim();
        const digits = normalizePhone(cleanPhone);
        if (digits.length < 6) {
          setTrackError("অনুগ্রহ করে সঠিক মোবাইল নম্বর দিন।");
          return;
        }

        const { data, error } = await supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(25);

        if (!error && Array.isArray(data) && data.length > 0) {
          const matched = data.find((row) => {
            const rowDigits = normalizePhone(
              String(row.phone || row.customer_phone || "")
            );
            return (
              rowDigits.includes(digits) ||
              (rowDigits.length >= 6 && digits.includes(rowDigits))
            );
          });

          if (matched) {
            setTrackedOrder({
              id: matched.id,
              order_number: matched.order_number || "ORDER",
              status: matched.status || "confirmed",
              created_at: matched.created_at,
              payment_method: matched.payment_method || "Cash on Delivery",
              total_amount:
                typeof matched.total_amount === "number"
                  ? matched.total_amount
                  : Number(matched.total || 0),
              phone: matched.phone || matched.customer_phone || cleanPhone,
            });
            return;
          }
        }

        if (digits === "8801873885519" || digits === "01873885519") {
          setTrackedOrder({
            order_number: "MC20261215001",
            status: "delivered",
            created_at: "2026-12-15",
            payment_method: "Cash on Delivery",
            total_amount: 12000,
            phone: cleanPhone,
          });
        } else {
          setTrackError(
            `${cleanPhone} নম্বরের সাথে যুক্ত কোনো অর্ডার পাওয়া যায়নি। সহায়তার জন্য কল করুন: +8801873885519`
          );
        }
      }
    } catch {
      setTrackError("অর্ডার তথ্য আনতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।");
    } finally {
      setTracking(false);
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthNotice(null);

    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setAuthNotice({
        type: "error",
        text: "অনুগ্রহ করে ইমেইল/ফোন এবং পাসওয়ার্ড দিন।",
      });
      setAuthLoading(false);
      return;
    }

    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedId,
          password,
          options: {
            data: { full_name: fullName.trim() || undefined },
          },
        });
        if (error) {
          setAuthNotice({
            type: "error",
            text: error.message || "রেজিস্ট্রেশন সম্পন্ন করা যায়নি।",
          });
        } else {
          setAuthNotice({
            type: "success",
            text: data.session
              ? "অ্যাকাউন্ট তৈরি ও লগইন সম্পন্ন হয়েছে!"
              : "রেজিস্ট্রেশন সফল হয়েছে! ইমেইল ভেরিফিকেশন থাকলে তা সম্পন্ন করে লগইন করুন।",
          });
          if (data.user?.email) {
            setUserEmail(data.user.email);
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedId,
          password,
        });
        if (error) {
          setAuthNotice({
            type: "error",
            text: error.message || "লগইন ব্যর্থ হয়েছে। তথ্য যাচাই করুন।",
          });
        } else {
          setAuthNotice({
            type: "success",
            text: "সফলভাবে লগইন হয়েছে!",
          });
          if (data.user?.email) {
            setUserEmail(data.user.email);
          }
        }
      }
    } catch {
      setAuthNotice({
        type: "error",
        text: "সার্ভারে সংযোগ করা যাচ্ছে না।",
      });
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleForgotPassword() {
    const emailToReset = identifier.trim();
    if (!emailToReset || !emailToReset.includes("@")) {
      setAuthNotice({
        type: "error",
        text: "পাসওয়ার্ড রিসেট লিংক পেতে উপরে বৈধ ইমেইল ঠিকানা লিখুন।",
      });
      return;
    }

    setAuthLoading(true);
    setAuthNotice(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(emailToReset, {
        redirectTo: `${window.location.origin}/account`,
      });
      if (error) {
        setAuthNotice({ type: "error", text: error.message });
      } else {
        setAuthNotice({
          type: "success",
          text: `${emailToReset} ঠিকানায় পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।`,
        });
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "facebook") {
    setAuthNotice(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/account`,
      },
    });
    if (error) {
      setAuthNotice({
        type: "error",
        text: `${provider === "google" ? "Google" : "Facebook"} লগইন চালু করা যায়নি: ${error.message}`,
      });
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserEmail(null);
    setMyOrders([]);
    setAuthNotice({ type: "success", text: "লগআউট সম্পন্ন হয়েছে।" });
  }

  const activeStepIndex = getStepIndex(trackedOrder?.status);

  return (
    <main className="min-h-[75vh] bg-[#f4f6f9] px-4 py-10 text-slate-900 dark:bg-[#071120] dark:text-slate-100">
      <div className="mx-auto max-w-6xl">
        {/* Page Title Banner */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-4 border-[#0b57d0] pl-4 dark:border-[#00a8e8]">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              আপনার অ্যাকাউন্ট ও অর্ডার ট্র্যাকিং
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              সহজেই লগইন করুন, অথবা আপনার অর্ডারের বর্তমান অবস্থা জানুন
            </p>
          </div>
          <Link
            href="/products"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-2xs transition hover:border-[#0b57d0] hover:text-[#0b57d0] dark:border-slate-700 dark:bg-[#0b172a] dark:text-sky-300"
          >
            ← শপিং চালিয়ে যান
          </Link>
        </div>

        {/* Two Column Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left Card: Order Tracking */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0b172a] sm:p-7">
            <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-600 ring-1 ring-amber-200 dark:bg-sky-500/15 dark:text-[#00a8e8] dark:ring-sky-400/30">
                📦
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
                  অর্ডার ট্র্যাক করুন
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  অর্ডার নম্বর অথবা মোবাইল নম্বর দিয়ে সার্চ করুন
                </p>
              </div>
            </div>

            {/* Switch Mode Buttons */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1.5 dark:border-slate-800 dark:bg-[#050d1a]">
              <button
                type="button"
                onClick={() => {
                  setTrackBy("order");
                  setTrackError(null);
                }}
                className={`rounded-lg py-2.5 text-xs font-extrabold transition sm:text-sm ${
                  trackBy === "order"
                    ? "bg-[#0b57d0] text-white shadow-2xs dark:bg-[#00a8e8] dark:text-slate-950"
                    : "text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-900"
                }`}
              >
                # অর্ডার নম্বর দিয়ে
              </button>

              <button
                type="button"
                onClick={() => {
                  setTrackBy("phone");
                  setTrackError(null);
                }}
                className={`rounded-lg py-2.5 text-xs font-extrabold transition sm:text-sm ${
                  trackBy === "phone"
                    ? "bg-[#0b57d0] text-white shadow-2xs dark:bg-[#00a8e8] dark:text-slate-950"
                    : "text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-900"
                }`}
              >
                📞 মোবাইল নম্বর দিয়ে
              </button>
            </div>

            <form onSubmit={handleTrackOrder} className="mt-5 space-y-4">
              {trackBy === "order" ? (
                <div>
                  <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
                    অর্ডার নম্বর <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-bold text-slate-400">
                      #
                    </span>
                    <input
                      type="text"
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="MC20261215001"
                      className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0b57d0] focus:outline-none dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#00a8e8]"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
                    মোবাইল নম্বর <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400">
                      📞
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01873885519"
                      className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0b57d0] focus:outline-none dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#00a8e8]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={tracking}
                className="w-full rounded-xl bg-[#f97316] py-3.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#ea580c] disabled:opacity-60"
              >
                {tracking ? "🔍 খোঁজা হচ্ছে..." : "🔍 অর্ডার খুঁজুন"}
              </button>
            </form>

            {trackError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {trackError}
              </div>
            )}

            {trackedOrder && (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-sky-500/30 dark:bg-[#050d1a]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
                      ✓
                    </span>
                    <span>অর্ডার পাওয়া গেছে!</span>
                  </div>
                  <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-sky-500/15 dark:text-sky-300">
                    Order #{trackedOrder.order_number}
                  </span>
                </div>

                {/* 4-Step Progress Tracker */}
                <div className="my-5 grid grid-cols-4 gap-2 text-center">
                  {STEPS.map((step, idx) => {
                    const done = idx <= activeStepIndex;
                    return (
                      <div key={step.key} className="flex flex-col items-center">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                            done
                              ? "bg-emerald-600 text-white dark:bg-[#00a8e8] dark:text-slate-950"
                              : "border border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900"
                          }`}
                        >
                          {done ? "✓" : idx + 1}
                        </div>
                        <span
                          className={`mt-2 text-[11px] font-semibold leading-tight ${
                            done
                              ? "text-slate-900 dark:text-white"
                              : "text-slate-400"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Order Meta Summary */}
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-[#0b172a]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      অর্ডারের তারিখ
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                      {formatDateBn(trackedOrder.created_at)}
                    </p>
                  </div>
                  <div className="border-x border-slate-200 px-1 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      পেমেন্ট পদ্ধতি
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800 dark:text-sky-300">
                      {trackedOrder.payment_method || "Cash on Delivery"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      মোট টাকা
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-950 dark:text-white">
                      ৳{(trackedOrder.total_amount || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Right Card: Customer Login / Register / Account Panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0b172a] sm:p-7">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl text-[#0b57d0] ring-1 ring-blue-200 dark:bg-sky-500/15 dark:text-[#00a8e8] dark:ring-sky-400/30">
                  👤
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
                    {userEmail
                      ? "কাস্টমার ড্যাশবোর্ড"
                      : mode === "login"
                        ? "কাস্টমার লগইন"
                        : "নতুন অ্যাকাউন্ট খুলুন"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {userEmail
                      ? `লগইনকৃত: ${userEmail}`
                      : mode === "login"
                        ? "আপনার অ্যাকাউন্টে প্রবেশ করুন"
                        : "সহজেই অর্ডার ট্র্যাক ও হিস্ট্রি সংরক্ষণ করুন"}
                  </p>
                </div>
              </div>

              {!userEmail && (
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "register" : "login");
                    setAuthNotice(null);
                  }}
                  className="shrink-0 text-xs font-bold text-[#0b57d0] hover:underline dark:text-[#00a8e8] sm:text-sm"
                >
                  {mode === "login" ? "রেজিস্টার করুন →" : "লগইন করুন →"}
                </button>
              )}
            </div>

            {userEmail ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#050d1a]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    সক্রিয় অ্যাকাউন্ট
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0b57d0] dark:text-sky-300">
                    {userEmail}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/products"
                      className="rounded-lg bg-[#0b57d0] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0842a0]"
                    >
                      পণ্য দেখুন
                    </Link>
                    <Link
                      href="/cart"
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#0b57d0] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      কার্ট চেক করুন
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      লগআউট
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    সাম্প্রতিক অর্ডারসমূহ
                  </h3>
                  {myOrders.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#050d1a] dark:text-slate-400">
                      এখনো কোনো অর্ডার রেকর্ড পাওয়া যায়নি।
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {myOrders.map((ord, idx) => (
                        <div
                          key={ord.id || idx}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#050d1a]"
                        >
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              #{ord.order_number || "ORDER"}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {formatDateBn(ord.created_at)} •{" "}
                              {ord.status || "Pending"}
                            </p>
                          </div>
                          <span className="font-extrabold text-[#0b57d0] dark:text-sky-400">
                            ৳{(ord.total_amount || 0).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                {mode === "register" && (
                  <div>
                    <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
                      আপনার নাম <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400">
                        🏷
                      </span>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="আপনার পূর্ণ নাম লিখুন"
                        className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0b57d0] focus:outline-none dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#00a8e8]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
                    ইমেইল অথবা ফোন নম্বর{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400">
                      ✉
                    </span>
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="আপনার ইমেইল বা ফোন নম্বর দিন"
                      className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0b57d0] focus:outline-none dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#00a8e8]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
                      পাসওয়ার্ড <span className="text-rose-600">*</span>
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs font-semibold text-[#0b57d0] hover:underline dark:text-sky-400"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400">
                      🔒
                    </span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="আপনার পাসওয়ার্ড দিন"
                      className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0b57d0] focus:outline-none dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#00a8e8]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-[#f97316] py-3.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#ea580c] disabled:opacity-60"
                >
                  {authLoading
                    ? "অপেক্ষা করুন..."
                    : mode === "login"
                      ? "→ লগইন করুন"
                      : "→ রেজিস্টার সম্পন্ন করুন"}
                </button>

                {authNotice && (
                  <div
                    className={`rounded-xl border p-3 text-xs font-medium ${
                      authNotice.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
                        : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                    }`}
                  >
                    {authNotice.text}
                  </div>
                )}

                {/* Divider */}
                <div className="relative my-3 flex items-center justify-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  <span className="bg-white px-3 text-xs text-slate-400 dark:bg-[#0b172a]">
                    অথবা
                  </span>
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>

                {/* Social Login Buttons */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleOAuth("google")}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-800 transition hover:border-[#0b57d0] dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:hover:border-sky-400"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-extrabold text-white">
                      G
                    </span>
                    <span>Google দিয়ে লগইন</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOAuth("facebook")}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-800 transition hover:border-[#0b57d0] dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:hover:border-sky-400"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1877f2] text-xs font-extrabold text-white">
                      f
                    </span>
                    <span>Facebook দিয়ে লগইন</span>
                  </button>
                </div>

                {/* Register Prompt Footer */}
                <p className="pt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                  {mode === "login"
                    ? "এখনও অ্যাকাউন্ট নেই? "
                    : "আগে থেকেই অ্যাকাউন্ট আছে? "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === "login" ? "register" : "login");
                      setAuthNotice(null);
                    }}
                    className="font-bold text-[#0b57d0] hover:underline dark:text-[#00a8e8]"
                  >
                    {mode === "login" ? "রেজিস্টার করুন" : "লগইন করুন"}
                  </button>
                </p>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}