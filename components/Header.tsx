"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type HeaderProps = {
  cartCount?: number;
};

const MAIN_NAV = [
  { label: "Home", href: "/" },
  { label: "All Products", href: "/category/all" },
  { label: "Desktop & PC", href: "/category/desktop-pc-laptops" },
  { label: "Accessories", href: "/category/computer-components" },
  { label: "Order Tracking", href: "/track-order" },
  { label: "Checkout", href: "/checkout" },
  { label: "WhatsApp Support", href: "https://wa.me/8801796988829", external: true },
  { label: "About Us", href: "/about" },
];

const CATEGORY_ITEMS = [
  { label: "Processor", href: "/category/processor" },
  { label: "Motherboard", href: "/category/motherboard" },
  { label: "RAM", href: "/category/ram" },
  { label: "SSD", href: "/category/ssd" },
  { label: "Monitor", href: "/category/monitor" },
  { label: "Graphics Card", href: "/category/graphics-card" },
  { label: "Full PC Build", href: "/category/full-pc-build" },
  { label: "Laptop", href: "/category/laptop" },
  { label: "Accessories", href: "/category/accessories" },
];

export default function Header({ cartCount = 0 }: HeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCatOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/category/all?q=${encodeURIComponent(q)}` : "/category/all");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <span className="text-2xl font-extrabold tracking-tight text-[#0b57d0] md:text-3xl">
            Marium Computer &amp; Technology
          </span>
        </Link>

        <form onSubmit={handleSearch} className="flex flex-1 min-w-[220px] max-w-xl items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search processor, motherboard, RAM, SSD..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1565d8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#1565d8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d47a1]"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-3 text-sm font-semibold">
          <a href="https://maps.google.com/?q=Pouro+Market+Joypurhat" target="_blank" rel="noreferrer" className="hidden text-slate-700 hover:text-[#0b57d0] md:inline">
            Joypurhat
          </a>
          <a href="tel:+8801796988829" className="hidden text-slate-700 hover:text-[#0b57d0] lg:inline">
            +8801796988829
          </a>
          <a href="https://wa.me/8801796988829" target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-600 px-3 py-1.5 text-emerald-700 hover:bg-emerald-50">
            WhatsApp
          </a>
          <Link href="/login" className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-800 hover:bg-slate-100">
            Login
          </Link>
          <Link href="/cart" className="rounded-lg bg-[#0b57d0] px-3.5 py-1.5 text-white hover:bg-blue-700">
            Cart ({cartCount})
          </Link>
        </div>
      </div>

      <nav className="relative bg-[#1565d8] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2.5 text-base font-semibold md:text-[17px]">
          <div ref={catRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCatOpen((v) => !v)}
              aria-expanded={catOpen}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0d47a1] px-4 py-2 font-bold text-white hover:bg-[#0b3c8a]"
            >
              <span>All Categories</span>
              <span className="text-xs">{catOpen ? "▲" : "▼"}</span>
            </button>
            {catOpen && (
              <div className="fixed left-4 right-4 top-[128px] z-50 mx-auto max-w-5xl rounded-xl border border-slate-200 bg-white p-3 text-slate-800 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 md:absolute md:left-0 md:right-auto md:top-full md:mt-2 md:w-72">
                <div className="max-h-80 overflow-y-auto">
                  {CATEGORY_ITEMS.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      onClick={() => setCatOpen(false)}
                      className="block rounded-lg px-3.5 py-2 text-[15px] font-semibold hover:bg-blue-50 hover:text-[#0b57d0] dark:hover:bg-slate-800"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {MAIN_NAV.map((item) =>
            item.external ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap rounded-lg px-3.5 py-2 text-white/95 hover:bg-white/15"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3.5 py-2 text-white/95 hover:bg-white/15"
              >
                {item.label}
              </Link>
            )
          )}

          {CATEGORY_ITEMS.map((c) => (
            <Link
              key={"bar-" + c.href}
              href={c.href}
              className="whitespace-nowrap rounded-lg px-3.5 py-2 text-white/90 hover:bg-white/15"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}