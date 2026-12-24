"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";
import PhoneContact from "@/components/PhoneContact";
import LocationMapModal from "@/components/LocationMapModal";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Processor", href: "/category/processors" },
  { label: "Motherboard", href: "/category/motherboards" },
  { label: "RAM", href: "/category/ram-ssd" },
  { label: "SSD", href: "/category/storage-ssd-hdd" },
  { label: "Monitor", href: "/category/monitor" },
  { label: "Graphics Card", href: "/category/graphics-cards" },
  { label: "Full PC Build", href: "/category/full-pc-build" },
  { label: "Accessories", href: "/category/keyboard-mouse" },
];

export default function Header() {
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<"EN" | "BN">("EN");
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  return (
    <header className="w-full border-b border-slate-800 bg-[#050d1a] text-white">
      {/* Top Main Bar - Full Width Fill */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-xl text-sky-400 ring-1 ring-sky-400/30">
            ðŸ–¥
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-sky-400 sm:text-xl">
              Marium Computer
            </span>
            <span className="block text-[11px] font-medium text-slate-300">
              &amp; Technology â€¢ Pouro Market, Joypurhat
            </span>
          </div>
        </Link>

        {/* Search Input */}
        <form
          onSubmit={handleSearch}
          className="order-3 flex w-full min-w-[220px] flex-1 items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-900/90 focus-within:border-sky-400 lg:order-2 lg:max-w-md xl:max-w-xl"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "EN"
                ? "Search processor, motherboard, RAM, SSD..."
                : "à¦ªà§à¦°à¦¸à§‡à¦¸à¦°, à¦®à¦¾à¦¦à¦¾à¦°à¦¬à§‹à¦°à§à¦¡, à¦°â€à§à¦¯à¦¾à¦®, à¦à¦¸à¦à¦¸à¦¡à¦¿ à¦–à§à¦à¦œà§à¦¨..."
            }
            className="min-w-0 flex-1 bg-transparent px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 bg-[#00a8e8] px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-[#1ab8f5]"
          >
            {lang === "EN" ? "Search" : "à¦–à§à¦à¦œà§à¦¨"}
          </button>
        </form>

        {/* Right Actions */}
        <div className="order-2 flex shrink-0 flex-wrap items-center gap-2 lg:order-3">
          <LocationMapModal />

          <PhoneContact
            phone="+8801873885519"
            compact
            className="hidden 2xl:inline-flex"
          />

          <button
            type="button"
            onClick={toggleTheme}
            title={
              theme === "light"
                ? "Switch to Dark Mode"
                : "Switch to Normal Mode"
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-bold text-amber-300 transition hover:border-sky-400"
          >
            <span>{theme === "light" ? "ðŸŒ™" : "â˜€ï¸"}</span>
            <span>{theme === "light" ? "Dark" : "Normal"}</span>
          </button>

          <button
            type="button"
            onClick={() => setLang(lang === "EN" ? "BN" : "EN")}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-bold text-sky-400 transition hover:border-sky-400"
          >
            {lang === "EN" ? "à¦¬à¦¾à¦‚à¦²à¦¾" : "English"}
          </button>

          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:border-sky-400"
          >
            <span>ðŸ›’</span>
            <span>{lang === "EN" ? "Cart" : "à¦•à¦¾à¦°à§à¦Ÿ"}</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00a8e8] px-1.5 text-[11px] font-extrabold text-slate-950">
              0
            </span>
          </Link>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <nav className="border-t border-slate-800/80 bg-[#040912]">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-6 overflow-x-auto px-4 py-2.5 text-sm font-semibold text-slate-200 sm:px-6 lg:px-8">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 transition hover:text-sky-400"
            >
              {item.label}
            </Link>
          ))}
        </div>
                  <a href="/about" className="whitespace-nowrap px-3 py-2 text-sm font-semibold text-white hover:text-blue-100">About Us</a>
          </nav>
    </header>
  );
}

