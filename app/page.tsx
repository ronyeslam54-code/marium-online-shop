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
