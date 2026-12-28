"use client";

const DEMO_POPULAR_PRODUCTS: any[] = [];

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

const SIDEBAR_CATEGORIES: { label: string; slug: string }[] = [];

const FALLBACK_PRODUCTS: any[] = [];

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
        // à¦«à¦²à¦¬à§à¦¯à¦¾à¦• à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¦à§‡à¦–à¦¾à¦¨à§‹ à¦¹à¦¬à§‡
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

  useEffect(() => {
    if (!heroSlides || heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);


  return (
    <>
      {/* 4 Feature Badges Strip */}
      <section className="mx-auto max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0b172a]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-lg font-bold text-[#0b57d0] dark:bg-sky-500/15 dark:text-sky-400">
              OK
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
              COD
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
              24/7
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
              7D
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
      <section className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-4">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Vertical Promo Banner */}
          <Link
            href="/category/desktop-pc-laptops"
            aria-label="Explore Tested Desktop & Parts at Marium Computer & Technology"
            className="group flex flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-b from-[#081f5c] via-[#0d3b96] to-[#081f5c] p-5 text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:ring-2 hover:ring-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400 dark:border dark:border-slate-800 dark:from-[#061124] dark:via-[#0b2545] dark:to-[#061124] dark:hover:ring-sky-400/70 lg:col-span-3"
          >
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

            <div className="my-6 flex h-44 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-center transition group-hover:border-amber-300/50 group-hover:bg-white/10">
              <div>
                <p className="text-sm font-bold text-white">
                  Tested Desktop &amp; Parts
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-blue-100/90">
                  Stress-tested before delivery
                </p>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-3 py-1 text-[11px] font-extrabold text-slate-950 transition group-hover:bg-amber-300 dark:bg-[#00a8e8] dark:text-slate-950">
                  Shop Now <span aria-hidden="true">&rarr;</span>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/15 pt-3 text-[11px] font-semibold text-blue-100">
              <span>Marium Computer &amp; Technology</span>
              <span className="text-amber-300 transition group-hover:translate-x-0.5 dark:text-sky-300">
                &rarr;
              </span>
            </div>
          </Link>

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
                href="/category/all"
                className="text-xs font-semibold text-[#0b57d0] hover:underline dark:text-sky-400"
              >
                All Products &rarr; </Link>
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
                {displayedProducts.slice(0, 4).map((item: any) => {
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
                              className="h-full w-full object-cover"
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
                         View / Add to Cart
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
                24/7 Need Help?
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
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-4">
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
    </>
  );
}
