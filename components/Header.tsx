"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type HeaderProps = {
  cartCount?: number;
};

const MAIN_NAV = [
  { label: "All Categories", href: "/category/all", primary: true },
  { label: "Home", href: "/" },
  { label: "All Products", href: "/category/all" },
  { label: "Desktop & PC", href: "/category/desktop-pc-laptops" },
  { label: "Accessories", href: "/category/computer-components" },
  { label: "Order Tracking", href: "/track-order" },
  { label: "Checkout", href: "/checkout" },
  { label: "WhatsApp Support", href: "https://wa.me/8801796988829", external: true },
  { label: "About Us", href: "/about" },
];

export default function Header({ cartCount = 0 }: HeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<"EN" | "BN">("EN");
  const [dark, setDark] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/category/all?q=${encodeURIComponent(q)}` : "/category/all");
  }

  function toggleDark() {
    const next = !dark;
    setDark(next);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", next);
    }
  }

  return (
    <header className="w-full">
      <div className="bg-[#07111e] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-500/40 bg-slate-900 text-sky-400">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <path d="M8 21h8M12 17v4" />
              </svg>
            </span>
            <div className="leading-tight">
              <div className="text-lg font-extrabold tracking-tight text-sky-400">
                Marium Computer
              </div>
              <div className="text-[11px] text-slate-300">
                &amp; Technology • Pouro Market, Joypurhat
              </div>
            </div>
          </Link>

          <form
            onSubmit={handleSearch}
            className="flex min-w-[240px] flex-1 max-w-xl items-center overflow-hidden rounded-lg border border-slate-700 bg-[#101c2d]"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "EN"
                  ? "Search processor, motherboard, RAM, SSD..."
                  : "প্রসেসর, মাদারবোর্ড, র‍্যাম, এসএসডি খুঁজুন..."
              }
              className="w-full bg-transparent px-3.5 py-2 text-sm text-white placeholder:text-slate-400 outline-none"
            />
            <button
              type="submit"
              className="bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <a
              href="https://maps.google.com/?q=Pouro+Market+Joypurhat"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-slate-700 bg-[#101c2d] px-3 py-2 text-sky-300 hover:border-sky-500"
            >
              Map
            </a>
            <a
              href="tel:+8801796988829"
              className="rounded-lg border border-slate-700 bg-[#101c2d] px-3 py-2 text-rose-300 hover:border-rose-400"
            >
              +8801796988829
            </a>
            <a
              href="https://wa.me/8801796988829"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-400"
            >
              WA
            </a>
            <button
              type="button"
              onClick={toggleDark}
              className="rounded-lg border border-slate-700 bg-[#101c2d] px-3 py-2 text-amber-300 hover:border-amber-400"
            >
              {dark ? "Light" : "Dark"}
            </button>
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "EN" ? "BN" : "EN"))}
              className="rounded-lg border border-slate-700 bg-[#101c2d] px-3 py-2 text-slate-100 hover:border-sky-400"
            >
              {lang === "EN" ? "বাংলা" : "EN"}
            </button>
            <Link
              href="/login"
              className="rounded-lg border border-slate-700 bg-[#101c2d] px-3 py-2 text-slate-100 hover:border-sky-400"
            >
              Login / Register
            </Link>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-500/15 px-3 py-2 text-sky-200 hover:bg-sky-500/25"
            >
              <span>Cart</span>
              <span className="rounded-full bg-sky-500 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </div>

      <nav className="bg-[#1565d8] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm font-semibold">
          {MAIN_NAV.map((item) =>
            item.external ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-white/95 hover:bg-white/15"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className={
                  item.primary
                    ? "whitespace-nowrap rounded-lg bg-[#0d47a1] px-3.5 py-1.5 font-bold text-white hover:bg-[#0b3c8a]"
                    : "whitespace-nowrap rounded-lg px-3 py-1.5 text-white/95 hover:bg-white/15"
                }
              >
                {item.label}
              </Link>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
