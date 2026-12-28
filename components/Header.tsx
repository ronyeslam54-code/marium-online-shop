"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type HeaderProps = {
  cartCount?: number;
};

const CATEGORY_ITEMS = [
  { label: "Processor", href: "/category/processor" },
  { label: "Motherboard", href: "/category/motherboard" },
  { label: "RAM", href: "/category/ram" },
  { label: "SSD", href: "/category/ssd" },
  { label: "Casing", href: "/category/casing" },
  { label: "Monitor", href: "/category/monitor" },
  { label: "Graphics Card", href: "/category/graphics-card" },
  { label: "Full PC Build", href: "/category/full-pc-build" },
  { label: "Laptop", href: "/category/laptop" },
  { label: "Accessories", href: "/category/accessories" },
];

const END_NAV = [
  { label: "Order Tracking", href: "/track-order" },
  { label: "Checkout", href: "/checkout" },
  { label: "WhatsApp Support", href: "https://wa.me/8801873885519", external: true },
  { label: "About Us", href: "/about" },
];

export default function Header({ cartCount = 0 }: HeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [catOpen, setCatOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 120, left: 16 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("marium_theme");
    const dark = saved === "dark" || (!saved && document.documentElement.classList.contains("dark"));
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("marium_theme", next ? "dark" : "light");
  };

  const updatePos = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = 272;
    const left = Math.min(Math.max(12, rect.left), window.innerWidth - menuWidth - 12);
    setMenuPos({ top: rect.bottom + 8, left });
  };

  const toggleCat = () => {
    if (!catOpen) updatePos();
    setCatOpen((v) => !v);
  };

  useEffect(() => {
    if (!catOpen) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setCatOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCatOpen(false);
    };
    const onScrollOrResize = () => updatePos();
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [catOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/category/all?q=${encodeURIComponent(q)}` : "/category/all");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="text-xl font-extrabold tracking-tight text-[#0b57d0] dark:text-blue-400 md:text-2xl">
            Marium Computer &amp; Technology
          </span>
        </Link>

        <form onSubmit={handleSearch} className="flex min-w-[200px] max-w-md flex-1 items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search processor, motherboard, RAM, SSD, casing..."
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-[#1565d8] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#1565d8] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#0d47a1]"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
          <a href="https://maps.google.com/?q=Pouro+Market+Joypurhat" target="_blank" rel="noreferrer" className="hidden text-slate-700 hover:text-[#0b57d0] dark:text-slate-300 md:inline">
            Joypurhat
          </a>
          <a href="tel:+8801873885519" className="hidden text-slate-700 hover:text-[#0b57d0] dark:text-slate-300 lg:inline">
            01873885519
          </a>
          <a href="https://wa.me/8801873885519" target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-600 px-2.5 py-1 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40">
            WhatsApp / IMO
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={isDark}
            className="rounded-lg border border-slate-300 px-2.5 py-1 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? "Light Mode" : "Dark Mode"}
          </button>
          <Link href="/login" className="rounded-lg border border-slate-300 px-2.5 py-1 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
            Login
          </Link>
          <Link href="/cart" className="rounded-lg bg-[#0b57d0] px-3 py-1 text-white hover:bg-blue-700">
            Cart ({cartCount})
          </Link>
        </div>
      </div>

      <nav className="relative bg-[#1565d8] text-white shadow-sm dark:bg-[#0b3c8a]">
        <div className="mx-auto flex max-w-[1600px] items-center gap-1.5 overflow-x-auto whitespace-nowrap px-3 py-2 text-[13px] font-semibold md:flex-wrap md:overflow-visible md:px-4 md:text-[14px]">
          <button
            ref={btnRef}
            type="button"
            onClick={toggleCat}
            aria-expanded={catOpen}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0d47a1] px-3 py-1.5 font-bold text-white hover:bg-[#083375]"
          >
            <span>All Categories</span>
            <span className="text-[11px]">{catOpen ? "^" : "v"}</span>
          </button>

          <Link href="/" className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-white/95 hover:bg-white/15">
            Home
          </Link>
          <Link href="/category/all" className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-white/95 hover:bg-white/15">
            All Products
          </Link>
          <Link href="/category/desktop-pc-laptops" className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-white/95 hover:bg-white/15">
            Desktop &amp; PC
          </Link>

          {CATEGORY_ITEMS.map((c) => (
            <Link
              key={"bar-" + c.href}
              href={c.href}
              className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-white/90 hover:bg-white/15"
            >
              {c.label}
            </Link>
          ))}
            <div className="my-2 border-t border-slate-200 dark:border-slate-700" />
            {END_NAV.map((item) =>
              item.external ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setCatOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-blue-50 hover:text-[#0b57d0] dark:hover:bg-slate-800"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setCatOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-blue-50 hover:text-[#0b57d0] dark:hover:bg-slate-800"
                >
                  {item.label}
                </Link>
              )
            )}
        </div>
      </nav>

      {catOpen && (
        <div
          ref={menuRef}
          style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px`, width: "272px" }}
          className="fixed z-[9999] rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <div className="max-h-80 overflow-y-auto">
            {CATEGORY_ITEMS.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                onClick={() => setCatOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-blue-50 hover:text-[#0b57d0] dark:hover:bg-slate-800"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}