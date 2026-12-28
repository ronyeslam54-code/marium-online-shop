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
  salePrice?: number;
  old_price?: number;
  image?: string;
  thumbnail?: string;
  images?: string[];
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
        const { data } = await supabase.from("products").select("*").limit(12);
        if (active && Array.isArray(data) && data.length > 0) {
          setProducts(data);
        }
      } catch {
        // Fallback handled via displayedProducts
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
    products.length > 0
      ? products
      : DEMO_POPULAR_PRODUCTS.length > 0
      ? DEMO_POPULAR_PRODUCTS
      : FALLBACK_PRODUCTS;
  const activeSlide = heroSlides[slideIdx];

  useEffect(() => {
    if (!heroSlides || heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  void SIDEBAR_CATEGORIES;
  void activeSlide;
  void PhoneContact;
  void LocationMapModal;

  return (
    <>
      {/* 4 Feature Badges Strip */}
      <section className="mx-auto max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { badge: "OK", title: "100% Genuine Product", sub: "Original Products Only" },
            { badge: "COD", title: "Fast Delivery", sub: "Across Bangladesh" },
            { badge: "24/7", title: "Expert Support", sub: "Online & Offline" },
            { badge: "7D", title: "Easy Return", sub: "Within 7 Days" },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-[#0b172a]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0b57d0]/10 text-xs font-black text-[#0b57d0] dark:bg-sky-400/15 dark:text-sky-300">
                {item.badge}
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {item.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full-Width 4-Column Popular Products */}
      <section className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-4">
        <div className="mb-4 flex items-center justify-between">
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
            All Products &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b172a]"
              />
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-[#0b172a] dark:text-slate-300">
            No products found right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {displayedProducts.slice(0, 12).map((prod, idx) => {
              const id = prod?.id ?? idx;
              const slug = prod?.slug || id;
              const title = prod?.title || prod?.name || "Product";
              const price = Number(prod?.price ?? prod?.salePrice ?? 0);
              const image =
                prod?.image_url ||
                prod?.image ||
                prod?.thumbnail ||
                (Array.isArray(prod?.images) ? prod.images[0] : "") ||
                "/placeholder.png";

              return (
                <div
                  key={id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#0b172a]"
                >
                  <Link href={`/products/${slug}`} className="block">
                    <div className="flex h-40 items-center justify-center overflow-hidden rounded-lg bg-slate-50 dark:bg-slate-900">
                      <img
                        src={image}
                        alt={title}
                        className="h-full w-full object-contain p-2"
                      />
                    </div>
                    <h3 className="mt-3 line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                      {title}
                    </h3>
                  </Link>

                  <div className="mt-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-[#0b57d0] dark:text-sky-400">
                        &#2547;{price.toLocaleString()}
                      </p>
                      {typeof prod?.rating === "number" && (
                        <span className="text-[11px] font-semibold text-amber-500">
                          &#9733; {prod.rating}
                          {prod?.reviews_count ? ` (${prod.reviews_count}+)` : ""}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/products/${slug}`}
                      className="mt-3 block w-full rounded-lg bg-[#0b57d0] px-3 py-2 text-center text-xs font-bold text-white hover:bg-[#0842a0]"
                    >
                      View / Add to Cart
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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