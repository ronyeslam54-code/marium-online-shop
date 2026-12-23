"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import PhoneContact from "@/components/PhoneContact";
import LocationMapModal from "@/components/LocationMapModal";

interface Product {
  id: string;
  name?: string;
  title?: string;
  slug?: string;
  price?: number;
  old_price?: number;
  image_url?: string;
  rating?: number;
  reviews_count?: number;
}

const SIDEBAR_CATEGORIES = [
  { label: "Desktop PC & Laptops", slug: "desktop-pc-laptops" },
  { label: "Computer Components", slug: "computer-components" },
  { label: "Monitor", slug: "monitor" },
  { label: "Keyboard & Mouse", slug: "keyboard-mouse" },
  { label: "Headphone & Speaker", slug: "headphone-speaker" },
  { label: "Storage (SSD / HDD)", slug: "storage-ssd-hdd" },
  { label: "Networking Devices", slug: "networking-devices" },
  { label: "Printer & Accessories", slug: "printer-accessories" },
  { label: "Others", slug: "others" },
];

const DEMO_POPULAR_PRODUCTS: Product[] = [
  {
    id: "demo-1",
    name: "Intel Core i5 6th Gen Processor",
    slug: "intel-core-i5-6th-gen-processor",
    price: 4500,
    old_price: 5500,
    rating: 4.8,
    reviews_count: 50,
  },
  {
    id: "demo-2",
    name: "Gigabyte H110 Motherboard",
    slug: "gigabyte-h110-motherboard",
    price: 3000,
    old_price: 3500,
    rating: 4.7,
    reviews_count: 35,
  },
  {
    id: "demo-3",
    name: "8GB DDR4 RAM",
    slug: "8gb-ddr4-ram",
    price: 2000,
    old_price: 2500,
    rating: 4.7,
    reviews_count: 40,
  },
  {
    id: "demo-4",
    name: "Samsung 128GB SSD",
    slug: "samsung-128gb-ssd",
    price: 2500,
    old_price: 3000,
    rating: 4.8,
    reviews_count: 60,
  },
];

const BRANDS = [
  "INTEL",
  "AMD",
  "ASUS",
  "GIGABYTE",
  "MSI",
  "HP",
  "SAMSUNG",
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);

  const heroSlides = [
    {
      headlineLine1: "Upgrade Your World",
      headlineBrand: "with Marium Computer",
      subline: "Best Price  |  Best Service  |  Trusted Shop",
      bullets: [
        "New & Reconditioned PC",
        "All Computer Accessories",
        "Expert Support",
      ],
    },
    {
      headlineLine1: "Custom PC & Hardware",
      headlineBrand: "at Marium Computer",
      subline: "Pouro Market, Joypurhat  |  Tested & Reliable",
      bullets: [
        "Processors, Motherboards, RAM & SSD",
        "Nationwide Cash on Delivery",
        "In-Store Diagnostics & Service",
      ],
    },
    {
      headlineLine1: "Office, Study & Gaming",
      headlineBrand: "Setups in Joypurhat",
      subline: "Fixed Pricing  |  Direct Support",
      bullets: [
        "Full PC Builds & Monitors",
        "Local Pickup & Safe Packing",
        "Call / WhatsApp +8801873885519",
      ],
    },
  ];

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      try {
        const { data } = await supabase.from("products").select("*").limit(4);
        if (active && Array.isArray(data) && data.length > 0) {
          setProducts(data);
        }
      } catch {
        // ফলব্যাক প্রোডাক্ট দেখানো হবে
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, []);

  const displayedProducts =
    products.length > 0 ? products : DEMO_POPULAR_PRODUCTS;
  const activeSlide = heroSlides[slideIdx];

  return (
    <div className="bg-[#f3f5f9] text-slate-900 transition-colors duration-200 dark:bg-[#071120] dark:text-slate-100">
      {/* Top Info Strip */}
      <div className="border-b border-slate-200 bg-white text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0b172a] dark:text-slate-300">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5"><span>📍 Pouro Market, Joypurhat</span><LocationMapModal compact /></span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <PhoneContact phone="+8801873885519" compact />
            <span className="hidden text-slate-300 dark:text-slate-700 sm:inline">
              |
            </span>
            <span className="hidden sm:inline">
              COD Available All Over Bangladesh
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/account"
              className="hover:text-[#0b57d0] dark:hover:text-sky-400"
            >
              Login / Register
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              href="/cart"
              className="font-semibold text-[#0b57d0] dark:text-sky-400"
            >
              Cart
            </Link>
          </div>
        </div>
      </div>

      {/* Sub Navigation Bar */}
      <div className="bg-[#0b57d0] text-white shadow-2xs dark:bg-[#061326] dark:border-b dark:border-slate-800">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 py-2.5 text-sm font-medium sm:px-6 lg:px-8">
          <Link
            href="/products"
            className="flex shrink-0 items-center gap-2 rounded bg-[#0842a0] px-3.5 py-1.5 font-semibold hover:bg-[#063480] dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
          >
            <span>☰</span>
            <span>All Categories</span>
          </Link>
          <Link
            href="/"
            className="shrink-0 rounded bg-white/15 px-3 py-1.5 text-white"
          >
            Home
          </Link>
          <Link
            href="/products"
            className="shrink-0 rounded px-3 py-1.5 text-blue-50 hover:bg-white/10 dark:text-slate-200"
          >
            All Products
          </Link>
          <Link
            href="/category/desktop-pc-laptops"
            className="shrink-0 rounded px-3 py-1.5 text-blue-50 hover:bg-white/10 dark:text-slate-200"
          >
            Desktop &amp; PC
          </Link>
          <Link
            href="/category/keyboard-mouse"
            className="shrink-0 rounded px-3 py-1.5 text-blue-50 hover:bg-white/10 dark:text-slate-200"
          >
            Accessories
          </Link>
          <Link
            href="/account"
            className="shrink-0 rounded px-3 py-1.5 text-blue-50 hover:bg-white/10 dark:text-slate-200"
          >
            Order Tracking
          </Link>
          <Link
            href="/checkout"
            className="shrink-0 rounded px-3 py-1.5 text-blue-50 hover:bg-white/10 dark:text-slate-200"
          >
            Checkout
          </Link>
          <a
            href="https://wa.me/8801873885519"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded px-3 py-1.5 text-blue-50 hover:bg-white/10 dark:text-slate-200"
          >
            WhatsApp Support
          </a>
        </div>
      </div>

      {/* Main Storefront Grid: Left Categories + Hero Banner */}
      <section className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Category Sidebar */}
          <aside className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-[#0b172a] lg:col-span-3">
            <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
              {SIDEBAR_CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="flex items-center justify-between px-4 py-3 text-slate-700 transition hover:bg-blue-50 hover:text-[#0b57d0] dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-sky-400"
                  >
                    <span className="font-medium">{cat.label}</span>
                    <span className="text-slate-400 dark:text-slate-500">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>

          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-blue-900/20 bg-gradient-to-r from-[#071952] via-[#0b3b91] to-[#1165e8] p-6 text-white shadow-md dark:border-slate-800 dark:from-[#061124] dark:via-[#0a2347] dark:to-[#0d3b66] sm:p-10 lg:col-span-9">
            <div className="absolute top-4 right-4 rounded-md bg-amber-400 px-3 py-1.5 text-center text-xs font-extrabold tracking-wide text-slate-950 shadow">
              COD
              <span className="block text-[10px] font-bold">Available</span>
            </div>

            <div className="max-w-xl">
              <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
                {activeSlide.headlineLine1}
                <span className="mt-1 block text-amber-300 dark:text-sky-300">
                  {activeSlide.headlineBrand}
                </span>
              </h1>
              <p className="mt-3 text-sm font-medium text-blue-100 sm:text-base">
                {activeSlide.subline}
              </p>

              <ul className="mt-5 space-y-2 text-sm text-white">
                {activeSlide.bullets.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-slate-950 dark:bg-[#00a8e8]">
                      ✓
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow transition hover:bg-amber-300 dark:bg-[#00a8e8] dark:hover:bg-[#1ab8f5]"
                >
                  <span>Shop Now</span>
                  <span>→</span>
                </Link>
                <PhoneContact phone="+8801873885519" />
              </div>
            </div>

            {/* Slide Dots */}
            <div className="mt-8 flex items-center justify-center gap-2">
              {heroSlides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSlideIdx(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-2.5 rounded-full transition ${
                    slideIdx === i
                      ? "w-6 bg-amber-400 dark:bg-[#00a8e8]"
                      : "w-2.5 bg-white/40"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Feature Badges Strip */}
      <section className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0b172a]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-lg font-bold text-[#0b57d0] dark:bg-sky-500/15 dark:text-sky-400">
              🛡
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                100% Genuine Product
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Original Products Only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0b172a]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-lg font-bold text-[#0b57d0] dark:bg-sky-500/15 dark:text-sky-400">
              🚚
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Fast Delivery
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Across Bangladesh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0b172a]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-lg font-bold text-[#0b57d0] dark:bg-sky-500/15 dark:text-sky-400">
              🎧
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Expert Support
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Online &amp; Offline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0b172a]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-lg font-bold text-[#0b57d0] dark:bg-sky-500/15 dark:text-sky-400">
              ↻
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Easy Return
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Within 7 Days
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Left Promo Card + Popular Products + Right Why Choose Us */}
      <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Vertical Promo Banner */}
          <div className="flex flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-b from-[#081f5c] via-[#0d3b96] to-[#081f5c] p-5 text-white shadow-sm dark:border dark:border-slate-800 dark:from-[#061124] dark:via-[#0b2545] dark:to-[#061124] lg:col-span-3">
            <div>
              <span className="inline-block rounded bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950 dark:bg-[#00a8e8]">
                Best Computer
              </span>
              <h3 className="mt-2 text-xl font-extrabold leading-snug">
                Best Performance
              </h3>
              <p className="mt-1 text-xs font-semibold text-amber-300 dark:text-sky-300">
                at Best Price
              </p>
            </div>

            <div className="my-6 flex h-44 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-center">
              <div>
                <p className="text-3xl">💻</p>
                <p className="mt-2 text-xs font-semibold text-blue-100">
                  Tested Desktop &amp; Parts
                </p>
              </div>
            </div>

            <div className="border-t border-white/15 pt-3 text-center text-xs font-semibold text-blue-100">
              Marium Computer &amp; Technology
            </div>
          </div>

          {/* Center: Our Popular Products */}
          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1 rounded bg-[#0b57d0] dark:bg-[#00a8e8]" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Our Popular Products
                </h2>
              </div>
              <Link
                href="/products"
                className="text-xs font-semibold text-[#0b57d0] hover:underline dark:text-sky-400"
              >
                All Products →
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b172a]"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {displayedProducts.slice(0, 4).map((item) => {
                  const title = item.name || item.title || "Hardware Item";
                  const href = item.slug
                    ? `/products/${item.slug}`
                    : "/products";
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-blue-400 hover:shadow-sm dark:border-slate-800 dark:bg-[#0b172a] dark:hover:border-sky-400"
                    >
                      <div>
                        <Link
                          href={href}
                          className="mb-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-slate-50 dark:bg-[#050d1a]"
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={title}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">
                              {title.split(" ").slice(0, 2).join(" ")}
                            </span>
                          )}
                        </Link>
                        <Link
                          href={href}
                          className="line-clamp-2 text-sm font-bold text-slate-900 hover:text-[#0b57d0] dark:text-white dark:hover:text-sky-400"
                        >
                          {title}
                        </Link>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="text-base font-extrabold text-[#0b57d0] dark:text-sky-400">
                            {typeof item.price === "number"
                              ? `৳${item.price.toLocaleString()}`
                              : "৳0"}
                          </span>
                          {typeof item.old_price === "number" && (
                            <span className="text-xs text-slate-400 line-through">
                              ৳{item.old_price.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-amber-500">
                          ★ {item.rating ?? 4.8}{" "}
                          <span className="text-slate-400">
                            ({item.reviews_count ?? 30}+)
                          </span>
                        </p>
                      </div>

                      <Link
                        href={href}
                        className="mt-3 block w-full rounded-lg bg-[#0b57d0] py-2 text-center text-xs font-bold text-white transition hover:bg-[#0842a0] dark:bg-[#00a8e8] dark:text-slate-950 dark:hover:bg-[#1ab8f5]"
                      >
                        🛒 View / Add to Cart
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sidebar: Why Choose Us + Need Help */}
          <div className="flex flex-col gap-4 lg:col-span-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0b172a]">
              <h3 className="border-b border-slate-100 pb-2 text-base font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
                Why Choose Us?
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ✓
                  </span>
                  <span>Genuine Products</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ✓
                  </span>
                  <span>Competitive Price</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ✓
                  </span>
                  <span>Professional Service</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ✓
                  </span>
                  <span>COD Anywhere in Bangladesh</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-gradient-to-br from-[#081f5c] to-[#0b57d0] p-5 text-white shadow-sm dark:border dark:border-slate-800 dark:from-[#061124] dark:to-[#0b2545]">
              <p className="text-xs font-semibold text-blue-200">
                🎧 Need Help?
              </p>
              <p className="mt-1 text-sm font-bold">Call or WhatsApp Now</p>
              <div className="mt-3">
                <PhoneContact phone="+8801873885519" />
              </div>
              <p className="mt-3 text-xs text-blue-100">
                Pouro Market, Joypurhat
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Brand Strip */}
      <section className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b172a]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-6 text-sm font-extrabold tracking-wider text-slate-700 dark:text-slate-300">
            {BRANDS.map((brand) => (
              <span
                key={brand}
                className="hover:text-[#0b57d0] dark:hover:text-sky-400"
              >
                {brand}
              </span>
            ))}
          </div>
          <div className="rounded-lg bg-[#0b57d0] px-4 py-2 text-right text-xs text-white dark:bg-sky-500/15 dark:text-sky-300 dark:ring-1 dark:ring-sky-400/30">
            <span className="block font-bold">
              Marium Computer &amp; Technology
            </span>
            <span className="text-blue-100 dark:text-slate-400">
              Always beside you...
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}