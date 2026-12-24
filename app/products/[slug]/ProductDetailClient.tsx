"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import PhoneContact from "@/components/PhoneContact";
import ProductImageGallery from "@/components/ProductImageGallery";

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  category?: string;
  price: number;
  old_price?: number;
  condition?: string;
  stock?: number;
  description?: string;
  image_url?: string;
  images?: string[];
  rating?: number;
  reviews_count?: number;
}

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const FALLBACK_PRODUCTS: ProductItem[] = [
  {
    id: "demo-1",
    name: "Intel Core i5 6th Gen Processor",
    slug: "intel-core-i5-6th-gen-processor",
    category: "computer-components",
    price: 4500,
    old_price: 5500,
    condition: "Used",
    stock: 12,
    description:
      "Tested Intel Core i5 6th Gen desktop processor suitable for office, study, and everyday PC builds.",
    rating: 4.8,
    reviews_count: 50,
  },
  {
    id: "demo-2",
    name: "Gigabyte H110 Motherboard",
    slug: "gigabyte-h110-motherboard",
    category: "computer-components",
    price: 3000,
    old_price: 3500,
    condition: "Used",
    stock: 8,
    description:
      "Gigabyte H110 DDR4 socket LGA1151 motherboard tested at Marium Computer & Technology, Joypurhat.",
    rating: 4.7,
    reviews_count: 35,
  },
  {
    id: "demo-3",
    name: "8GB DDR4 2666MHz Desktop RAM",
    slug: "8gb-ddr4-2666mhz-desktop-ram",
    category: "computer-components",
    price: 2000,
    old_price: 2500,
    condition: "New",
    stock: 20,
    description:
      "High-speed 8GB DDR4 desktop memory module for smooth multitasking and PC upgrades.",
    rating: 4.7,
    reviews_count: 40,
  },
  {
    id: "demo-4",
    name: "Samsung 128GB SATA SSD",
    slug: "samsung-128gb-sata-ssd",
    category: "storage-ssd-hdd",
    price: 2500,
    old_price: 3000,
    condition: "New",
    stock: 15,
    description:
      "Fast boot and application loading 128GB SSD for desktop and laptop upgrades.",
    rating: 4.8,
    reviews_count: 60,
  },
  {
    id: "demo-5",
    name: "AMD Ryzen 5 3400G Processor with Vega 11",
    slug: "amd-ryzen-5-3400g-processor",
    category: "computer-components",
    price: 8500,
    old_price: 9500,
    condition: "New",
    stock: 6,
    description:
      "AMD Ryzen 5 3400G quad-core processor with built-in Radeon Vega 11 graphics.",
    rating: 4.9,
    reviews_count: 44,
  },
  {
    id: "demo-6",
    name: "22 Inch Full HD IPS Monitor",
    slug: "22-inch-full-hd-ips-monitor",
    category: "monitor",
    price: 9200,
    old_price: 10200,
    condition: "New",
    stock: 5,
    description:
      "Crisp 22-inch Full HD display ideal for office work, browsing, and media.",
    rating: 4.8,
    reviews_count: 28,
  },
  {
    id: "demo-7",
    name: "Core i5 Office & Study Full PC Build",
    slug: "core-i5-office-study-full-pc-build",
    category: "desktop-pc-laptops",
    price: 18500,
    old_price: 20500,
    condition: "New",
    stock: 4,
    description:
      "Complete tested desktop PC setup ready for office, freelancing, and student use.",
    rating: 4.9,
    reviews_count: 19,
  },
  {
    id: "demo-8",
    name: "Gaming Mechanical Keyboard & RGB Mouse Combo",
    slug: "gaming-mechanical-keyboard-rgb-mouse-combo",
    category: "keyboard-mouse",
    price: 1650,
    old_price: 2100,
    condition: "New",
    stock: 18,
    description:
      "Responsive keyboard and mouse set for daily typing and gaming.",
    rating: 4.6,
    reviews_count: 31,
  },
];

function slugToTitle(slug: string): string {
  try {
    return decodeURIComponent(slug)
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  } catch {
    return slug.replace(/[-_]+/g, " ");
  }
}

function normalizeImages(row: Record<string, unknown>, fallbackUrl?: string): string[] {
  const result: string[] = [];
  const candidates: unknown[] = [];

  if (Array.isArray(row.images)) candidates.push(...row.images);
  if (typeof row.images === "string") {
    try {
      const parsed = JSON.parse(row.images);
      if (Array.isArray(parsed)) candidates.push(...parsed);
    } catch {
      candidates.push(...row.images.split(","));
    }
  }
  if (Array.isArray(row.gallery)) candidates.push(...row.gallery);
  if (row.image_url) candidates.push(row.image_url);
  if (row.image) candidates.push(row.image);
  if (fallbackUrl) candidates.push(fallbackUrl);

  for (const item of candidates) {
    if (typeof item === "string" && item.trim().length > 0 && !result.includes(item.trim())) {
      result.push(item.trim());
    }
  }
  return result;
}

export default function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  let cleanSlug = (slug || "").trim();
  try {
    cleanSlug = decodeURIComponent(cleanSlug).trim();
  } catch {
    // keep raw slug
  }

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [addedMsg, setAddedMsg] = useState<string | null>(null);

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerRating, setReviewerRating] = useState(5);
  const [reviewerComment, setReviewerComment] = useState("");
  const [reviewSubmittedMsg, setReviewSubmittedMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const storageKey = `mct_reviews_${cleanSlug.toLowerCase()}`;
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReviews(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [cleanSlug]);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      const fallbackMatch =
        FALLBACK_PRODUCTS.find(
          (p) => p.slug.toLowerCase() === cleanSlug.toLowerCase()
        ) || null;

      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("slug", cleanSlug)
          .limit(1);

        if (active && !error && Array.isArray(data) && data.length > 0) {
          const row = data[0] as Record<string, unknown>;
          const imgs = normalizeImages(row, fallbackMatch?.image_url);
          setProduct({
            id: String(row.id || cleanSlug),
            name:
              String(row.name || row.title || "") ||
              fallbackMatch?.name ||
              slugToTitle(cleanSlug),
            slug: String(row.slug || cleanSlug),
            category:
              String(row.category || "") ||
              fallbackMatch?.category ||
              "computer-components",
            price:
              typeof row.price === "number"
                ? row.price
                : Number(row.price ?? fallbackMatch?.price ?? 0),
            old_price:
              typeof row.old_price === "number"
                ? row.old_price
                : row.old_price
                  ? Number(row.old_price)
                  : fallbackMatch?.old_price,
            condition: String(row.condition || "") || fallbackMatch?.condition || "New",
            stock:
              typeof row.stock === "number"
                ? row.stock
                : fallbackMatch?.stock ?? 10,
            description:
              String(row.description || "") ||
              fallbackMatch?.description ||
              "Tested hardware product available at Marium Computer & Technology, Pouro Market, Joypurhat.",
            image_url: imgs[0] || fallbackMatch?.image_url,
            images: imgs,
            rating:
              typeof row.rating === "number"
                ? row.rating
                : fallbackMatch?.rating ?? 4.8,
            reviews_count:
              typeof row.reviews_count === "number"
                ? row.reviews_count
                : fallbackMatch?.reviews_count ?? 25,
          });
        } else if (active) {
          setProduct(
            fallbackMatch || {
              id: cleanSlug,
              name: slugToTitle(cleanSlug) || "Computer Hardware Product",
              slug: cleanSlug,
              category: "computer-components",
              price: 3500,
              condition: "New",
              stock: 10,
              description:
                "Available at Marium Computer & Technology, Pouro Market, Joypurhat. Call or WhatsApp +8801873885519 for details.",
              rating: 4.8,
              reviews_count: 20,
            }
          );
        }
      } catch {
        if (active) {
          setProduct(
            fallbackMatch || {
              id: cleanSlug,
              name: slugToTitle(cleanSlug) || "Computer Hardware Product",
              slug: cleanSlug,
              category: "computer-components",
              price: 3500,
              condition: "New",
              stock: 10,
              description:
                "Available at Marium Computer & Technology, Pouro Market, Joypurhat.",
              rating: 4.8,
              reviews_count: 20,
            }
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (cleanSlug) {
      loadProduct();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [cleanSlug]);

  function handleAddToCart(goToCheckout = false) {
    if (!product) return;
    try {
      const keys = ["mct_cart", "cart", "marium_cart"];
      let list: Array<{
        id: string;
        name: string;
        slug: string;
        price: number;
        image_url?: string;
        qty: number;
      }> = [];

      for (const k of keys) {
        const raw = window.localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            list = parsed;
            break;
          }
        }
      }

      const idx = list.findIndex((item) => item.slug === product.slug);
      if (idx >= 0) {
        list[idx].qty = (Number(list[idx].qty) || 1) + qty;
      } else {
        list.push({
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          image_url: product.images?.[0] || product.image_url || "",
          qty,
        });
      }

      const serialized = JSON.stringify(list);
      for (const k of keys) {
        window.localStorage.setItem(k, serialized);
      }
      window.localStorage.setItem(
        "mct_last_order_item",
        JSON.stringify({
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          qty,
        })
      );
      window.dispatchEvent(new Event("storage"));

      setAddedMsg(`"${product.name}" (${qty} pcs) কার্টে যুক্ত হয়েছে!`);
      if (goToCheckout) {
        window.setTimeout(() => {
          router.push("/checkout");
        }, 80);
      }
    } catch {
      setAddedMsg("কার্টে যুক্ত করা হয়েছে।");
    }
  }

  function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = reviewerName.trim();
    const trimmedComment = reviewerComment.trim();
    if (!trimmedName || !trimmedComment) return;

    const newReview: ReviewItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      author: trimmedName,
      rating: reviewerRating,
      comment: trimmedComment,
      createdAt: new Date().toLocaleDateString("bn-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };

    const updated = [newReview, ...reviews];
    setReviews(updated);
    setReviewerName("");
    setReviewerComment("");
    setReviewerRating(5);
    setReviewSubmittedMsg("আপনার রিভিউ সফলভাবে যুক্ত হয়েছে।");

    try {
      const storageKey = `mct_reviews_${cleanSlug.toLowerCase()}`;
      window.localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }

  const baseCount = product?.reviews_count ?? 25;
  const totalReviewsCount = baseCount + reviews.length;

  return (
    <main className="min-h-[75vh] bg-[#f4f6f9] px-4 py-8 text-slate-900 dark:bg-[#071120] dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hover:text-[#0b57d0] dark:hover:text-sky-400"
            >
              Home
            </Link>
            <span>/</span>
            <Link
              href="/products"
              className="hover:text-[#0b57d0] dark:hover:text-sky-400"
            >
              Products
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-white">
              {product?.name || slugToTitle(cleanSlug)}
            </span>
          </div>

          <Link
            href="/products"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-800 hover:border-[#0b57d0] dark:border-slate-700 dark:bg-[#0b172a] dark:text-sky-300"
          >
            ← All Products
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b172a] lg:grid-cols-12">
            <div className="h-80 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900 lg:col-span-5" />
            <div className="space-y-4 lg:col-span-7">
              <div className="h-8 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-900" />
              <div className="h-6 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-900" />
              <div className="h-24 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-900" />
            </div>
          </div>
        ) : (
          product && (
            <>
              <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0b172a] sm:p-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <ProductImageGallery
                    images={
                      product.images && product.images.length > 0
                        ? product.images
                        : product.image_url
                          ? [product.image_url]
                          : []
                    }
                    productName={product.name}
                  />
                </div>

                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {product.condition && (
                        <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                          {product.condition}
                        </span>
                      )}
                      <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#0b57d0] ring-1 ring-blue-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30">
                        {(product.stock ?? 10) > 0
                          ? "In Stock"
                          : "Out of Stock"}
                      </span>
                      <span className="text-xs font-semibold text-amber-500">
                        ★ {product.rating ?? 4.8}{" "}
                        <span className="text-slate-400">
                          ({totalReviewsCount} reviews)
                        </span>
                      </span>
                    </div>

                    <h1 className="mt-3 text-2xl font-extrabold text-slate-950 dark:text-white sm:text-3xl">
                      {product.name}
                    </h1>

                    <div className="mt-4 flex items-baseline gap-3">
                      <span className="text-3xl font-extrabold text-[#0b57d0] dark:text-sky-400">
                        ৳{Number(product.price || 0).toLocaleString()}
                      </span>
                      {typeof product.old_price === "number" &&
                        product.old_price > product.price && (
                          <span className="text-base text-slate-400 line-through">
                            ৳{product.old_price.toLocaleString()}
                          </span>
                        )}
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {product.description}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-[#050d1a]">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          className="px-3.5 py-2.5 text-sm font-extrabold hover:text-[#0b57d0] dark:hover:text-sky-400"
                        >
                          −
                        </button>
                        <span className="min-w-10 text-center text-sm font-extrabold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty((q) => q + 1)}
                          className="px-3.5 py-2.5 text-sm font-extrabold hover:text-[#0b57d0] dark:hover:text-sky-400"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(false)}
                        className="rounded-xl bg-[#0b57d0] px-6 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#0842a0] dark:bg-[#00a8e8] dark:text-slate-950 dark:hover:bg-[#1ab8f5]"
                      >
                        🛒 Add to Cart
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(true)}
                        className="rounded-xl bg-[#f97316] px-6 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#ea580c]"
                      >
                        Order Now
                      </button>
                    </div>

                    {addedMsg && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                        <span>✓ {addedMsg}</span>
                        <Link href="/cart" className="underline">
                          View Cart →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#050d1a]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        সরাসরি যোগাযোগ / অর্ডার:
                      </span>
                      <PhoneContact phone="+8801873885519" compact />
                    </div>
                  </div>
                </div>
              </div>

              <section
                id="reviews"
                className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0b172a] sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
                      Customer Reviews ({totalReviewsCount})
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      এই প্রোডাক্ট সম্পর্কে আপনার মতামত বা অভিজ্ঞতা লিখুন
                    </p>
                  </div>
                  <div className="text-sm font-extrabold text-amber-500">
                    ★ {product.rating ?? 4.8} / 5.0
                  </div>
                </div>

                <form onSubmit={handleReviewSubmit} className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                        আপনার নাম *
                      </label>
                      <input
                        type="text"
                        required
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        placeholder="যেমন: রনি / করিম"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b57d0] dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:focus:border-sky-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                        রেটিং *
                      </label>
                      <select
                        value={reviewerRating}
                        onChange={(e) => setReviewerRating(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b57d0] dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:focus:border-sky-400"
                      >
                        <option value={5}>★★★★★ (5 - Excellent)</option>
                        <option value={4}>★★★★☆ (4 - Good)</option>
                        <option value={3}>★★★☆☆ (3 - Average)</option>
                        <option value={2}>★★☆☆☆ (2 - Fair)</option>
                        <option value={1}>★☆☆☆☆ (1 - Poor)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      আপনার রিভিউ / মন্তব্য *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={reviewerComment}
                      onChange={(e) => setReviewerComment(e.target.value)}
                      placeholder="প্রোডাক্টের পারফরম্যান্স, কন্ডিশন বা সার্ভিস সম্পর্কে লিখুন..."
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b57d0] dark:border-slate-700 dark:bg-[#050d1a] dark:text-white dark:focus:border-sky-400"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="rounded-xl bg-[#0b57d0] px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#0842a0] dark:bg-[#00a8e8] dark:text-slate-950 dark:hover:bg-[#1ab8f5]"
                    >
                      Submit Review
                    </button>

                    {reviewSubmittedMsg && (
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        ✓ {reviewSubmittedMsg}
                      </span>
                    )}
                  </div>
                </form>

                {reviews.length > 0 && (
                  <div className="mt-8 space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#050d1a]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {rev.author}
                          </span>
                          <span className="text-xs font-bold text-amber-500">
                            {"★".repeat(rev.rating)}
                            {"☆".repeat(Math.max(0, 5 - rev.rating))}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                          {rev.comment}
                        </p>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          {rev.createdAt}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )
        )}
      </div>
    </main>
  );
}
