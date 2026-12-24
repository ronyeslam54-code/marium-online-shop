"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string | number;
  name?: string;
  title?: string;
  slug?: string;
  category?: string;
  category_slug?: string;
  brand?: string;
  price?: number;
  description?: string;
  image_url?: string;
  images?: string[];
  condition?: string;
  stock_qty?: number;
  [key: string]: any;
};

const KEYWORD_SYNONYMS: Record<string, string[]> = {
  mobo: ["motherboard", "board", "h61", "h81", "h110", "h310", "b250", "b450", "a520"],
  motherboard: ["mobo", "board", "mainboard", "h61", "h81", "h110", "h310", "b250", "b450", "a520", "g41"],
  cpu: ["processor", "intel", "ryzen", "core", "i3", "i5", "i7", "pentium", "celeron"],
  processor: ["cpu", "intel", "ryzen", "core", "i3", "i5", "i7", "pentium"],
  ram: ["memory", "ddr3", "ddr4", "ddr5", "4gb", "8gb", "16gb"],
  ssd: ["nvme", "m.2", "sata", "storage", "128gb", "256gb", "512gb"],
  hdd: ["hard", "disk", "storage", "500gb", "1tb"],
  gpu: ["graphics", "card", "vga", "gt", "gtx", "rtx", "gt710", "gt610"],
  graphics: ["gpu", "card", "vga", "gt", "gtx", "rtx"],
  casing: ["case", "chassis", "cabinet", "rgb", "pc case"],
  case: ["casing", "chassis", "cabinet", "rgb"],
  psu: ["power", "supply", "watt"],
  monitor: ["display", "led", "lcd", "screen", "inch"],
  laptop: ["notebook", "dell", "hp", "lenovo", "asus", "acer"],
  pc: ["desktop", "build", "computer", "full pc", "setup"],
  mouse: ["optical", "gaming mouse", "usb mouse"],
  keyboard: ["wired keyboard", "gaming keyboard"],
  "à¦®à¦¾à¦¦à¦¾à¦°à¦¬à§‹à¦°à§à¦¡": ["motherboard", "mobo", "board"],
  "à¦ªà§à¦°à¦¸à§‡à¦¸à¦°": ["processor", "cpu", "intel", "ryzen"],
  "à¦°â€à§à¦¯à¦¾à¦®": ["ram", "ddr3", "ddr4", "memory"],
  "à¦°à§à¦¯à¦¾à¦®": ["ram", "ddr3", "ddr4", "memory"],
  "à¦•à§‡à¦¸à¦¿à¦‚": ["casing", "case", "rgb"],
  "à¦®à¦¨à¦¿à¦Ÿà¦°": ["monitor", "display", "led"],
  "à¦²à§à¦¯à¦¾à¦ªà¦Ÿà¦ª": ["laptop", "notebook"],
  "à¦®à¦¾à¦‰à¦¸": ["mouse"],
  "à¦•à§€à¦¬à§‹à¦°à§à¦¡": ["keyboard"],
};

function expandToken(token: string): string[] {
  const t = token.toLowerCase().trim();
  const syn = KEYWORD_SYNONYMS[t] || [];
  return [t, ...syn];
}

function getSearchScore(product: Product, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const name = String(product.name || product.title || "").toLowerCase();
  const category = String(product.category || product.category_slug || "").toLowerCase();
  const brand = String(product.brand || "").toLowerCase();
  const desc = String(product.description || "").toLowerCase();
  const slug = String(product.slug || "").toLowerCase();
  const combined = `${name} ${category} ${brand} ${desc} ${slug}`;

  // Exact phrase match gets highest score
  if (name.includes(q)) return 100;
  if (category.includes(q) || brand.includes(q)) return 75;
  if (combined.includes(q)) return 50;

  const tokens = q.split(/\s+/).filter(Boolean);
  let score = 0;
  let matchedTokens = 0;

  for (const token of tokens) {
    const candidates = expandToken(token);
    let tokenMatched = false;

    for (const c of candidates) {
      if (name.includes(c)) {
        score += 20;
        tokenMatched = true;
        break;
      }
      if (category.includes(c) || brand.includes(c)) {
        score += 12;
        tokenMatched = true;
        break;
      }
      if (combined.includes(c)) {
        score += 6;
        tokenMatched = true;
        break;
      }
    }

    if (tokenMatched) matchedTokens++;
  }

  // Require all tokens to match if multiple words are typed, otherwise allow partial
  if (tokens.length > 1 && matchedTokens < tokens.length) {
    return 0;
  }

  return matchedTokens > 0 ? score : 0;
}

export default function CategoryClient({ slug: propSlug }: { slug?: string }) {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = String(propSlug || params?.slug || "all");
  const searchQuery = String(searchParams?.get("q") || "").trim();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadCategoryProducts() {
      setLoading(true);
      try {
        const normSlug = decodeURIComponent(slug).trim().toLowerCase();
        const isAll = ["all-products", "all", "products"].includes(normSlug) || Boolean(searchQuery);

        const res = await supabase.from("products").select("*");
        const allRows = Array.isArray(res.data) ? (res.data as Product[]) : [];

        let filtered = allRows;
        if (!isAll) {
          const singular = normSlug.replace(/s$/, "");
          const spaced = normSlug.replace(/-/g, " ");
          filtered = allRows.filter((r) => {
            const c = String(r.category || r.category_slug || "").toLowerCase().trim();
            const n = String(r.name || r.title || "").toLowerCase().trim();
            return (
              c === normSlug ||
              c === singular ||
              c === spaced ||
              c.includes(singular) ||
              (singular === "casing" && (c.includes("case") || n.includes("casing") || n.includes("case")))
            );
          });
        }

        if (active) setProducts(filtered);
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategoryProducts();
    return () => {
      active = false;
    };
  }, [slug, searchQuery]);

  const visibleProducts = useMemo(() => {
    if (!searchQuery) return products;
    return products
      .map((p) => ({ p, score: getSearchScore(p, searchQuery) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.p);
  }, [products, searchQuery]);

  const formattedTitle = searchQuery
    ? `Search results for "${searchQuery}"`
    : slug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");

  return (
    <main className="mx-auto min-h-[60vh] max-w-[1600px] px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {searchQuery ? "Search" : "Category"}
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {formattedTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {loading ? "Loading..." : `${visibleProducts.length} product(s) found`}
          </p>
        </div>

        <Link
          href="/category/all"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          All Products
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
            No products found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try searching with another keyword like Motherboard, Processor, RAM, SSD, Casing, Mouse, or Keyboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {visibleProducts.map((p) => {
            const title = p.name || p.title || "Untitled Product";
            const img = p.image_url || (Array.isArray(p.images) ? p.images[0] : "") || "";
            const href = p.slug ? `/products/${p.slug}` : `/products/${p.id}`;
            return (
              <Link
                key={String(p.id)}
                href={href}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex h-48 items-center justify-center bg-slate-100 p-3 dark:bg-slate-800">
                  {img ? (
                    <img
                      src={img}
                      alt={title}
                      className="max-h-full max-w-full object-contain transition group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-sm text-slate-400">No Image</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <h2 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                    {title}
                  </h2>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-base font-extrabold text-[#0b57d0] dark:text-blue-400">
                      {typeof p.price === "number" ? `à§³${p.price.toLocaleString("en-US")}` : "Price on call"}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 group-hover:text-[#0b57d0]">
                      Details â†’
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}