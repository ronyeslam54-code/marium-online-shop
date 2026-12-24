"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Product {
  id: string;
  name?: string;
  title?: string;
  slug?: string;
  price?: number;
  image_url?: string;
  category?: string;
}

export default function CategoryClient({ slug }: { slug: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadCategoryProducts() {
      setLoading(true);
      try {
        const normSlug = decodeURIComponent(String(slug || "")).trim().toLowerCase();
        const isAll = ["all-products", "all", "products"].includes(normSlug);
        let rows = [];
        if (isAll) {
          const res = await supabase.from("products").select("*");
          rows = Array.isArray(res.data) ? res.data : [];
        } else {
          const res = await supabase.from("products").select("*").ilike("category", normSlug.replace(/-/g, " "));
          rows = Array.isArray(res.data) ? res.data : [];
          if (rows.length === 0) {
            const allRes = await supabase.from("products").select("*");
            const allRows = Array.isArray(allRes.data) ? allRes.data : [];
            const singular = normSlug.replace(/s$/, "");
            rows = allRows.filter((r) => {
              const c = String(r.category || r.category_slug || "").toLowerCase().trim();
              return c === normSlug || c === singular || c === normSlug.replace(/-/g, " ") || c.includes(singular);
            });
          }
        }
        const data = rows;

        if (active && Array.isArray(data)) {
          setProducts(data);
        }
      } catch {
        // কুয়েরি এরর হলে খালি লিস্ট থাকবে
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategoryProducts();
    return () => {
      active = false;
    };
  }, [slug]);

  const formattedTitle = slug
    ? slug
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")
    : "Category";

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Category
          </p>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {formattedTitle}
          </h1>
        </div>
        <Link
          href="/products"
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          All Products
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-medium text-slate-700">
            No products found in {formattedTitle} yet.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add items in your Supabase products table with category{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              {slug}
            </code>{" "}
            or contact Marium Computer &amp; Technology at +8801873885519.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((item) => {
            const itemName = item.name || item.title || "Hardware Item";
            const href = item.slug ? `/products/${item.slug}` : "/products";
            return (
              <Link
                key={item.id}
                href={href}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md"
              >
                <div>
                  <div className="mb-4 flex h-40 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={itemName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-medium text-slate-400">
                        No Image
                      </span>
                    )}
                  </div>
                  <h2 className="line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-sky-600">
                    {itemName}
                  </h2>
                </div>
                <div className="mt-4 flex items-center justify-between pt-2">
                  <span className="text-base font-bold text-sky-600">
                    {typeof item.price === "number"
                      ? `৳${item.price.toLocaleString()}`
                      : "Call for Price"}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Details →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
