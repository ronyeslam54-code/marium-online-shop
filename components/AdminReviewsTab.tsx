"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface ProductOption {
  id: string;
  name: string;
}

interface ReviewItem {
  id: string;
  product_id: string;
  product_name?: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  source: "admin" | "real";
  created_at: string;
}

export default function AdminReviewsTab() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [filterSource, setFilterSource] = useState<"admin" | "real">("admin");
  const [numberMode, setNumberMode] = useState<"sequence" | "random">("random");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function loadProducts() {
    try {
      const { data } = await supabase.from("products").select("id,name").order("name");
      if (Array.isArray(data) && data.length > 0) {
        const list = data.map((p) => ({ id: String(p.id), name: String(p.name) }));
        setProducts(list);
        if (!selectedProductId) setSelectedProductId(list[0].id);
      }
    } catch {}
  }

  async function loadReviews(source: "admin" | "real") {
    const res = await fetch(`/api/reviews?source=${source}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setReviews(Array.isArray(data.reviews) ? data.reviews : []);
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  useEffect(() => {
    void loadReviews(filterSource);
  }, [filterSource]);

  async function handleAddAdminReview(e: FormEvent) {
    e.preventDefault();
    const cleanComment = comment.trim();
    if (!selectedProductId || !cleanComment || saving) return;

    setSaving(true);
    setStatusMsg(null);
    const prod = products.find((p) => p.id === selectedProductId);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: selectedProductId,
          product_name: prod?.name || "",
          rating,
          comment: cleanComment,
          source: "admin",
          unknown_number_mode: numberMode,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setComment("");
        setFilterSource("admin");
        await loadReviews("admin");
        setStatusMsg(`Added: ${data.review?.reviewer_name || "Unknown User"}`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setStatusMsg("Review deleted.");
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAddAdminReview}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900">
            Add Admin Review (Unknown User)
          </h2>
          {statusMsg && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {statusMsg}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Product</label>
            {products.length > 0 ? (
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                placeholder="Product ID বা Slug"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Rating</label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value={5}>★★★★★ (5)</option>
              <option value={4}>★★★★☆ (4)</option>
              <option value={3}>★★★☆☆ (3)</option>
              <option value={2}>★★☆☆☆ (2)</option>
              <option value={1}>★☆☆☆☆ (1)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Name Style</label>
            <select
              value={numberMode}
              onChange={(e) => setNumberMode(e.target.value as "sequence" | "random")}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="random">Random (Unknown User 47, 52...)</option>
              <option value="sequence">Sequence (Unknown User 1, 2...)</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="রিভিউ কমেন্ট লিখুন (যতবার ইচ্ছা দেওয়া যাবে)..."
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#ea580c]"
          >
            {saving ? "Saving..." : "Add Review"}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilterSource("admin")}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold ${
                filterSource === "admin"
                  ? "bg-[#f97316] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              Admin Reviews (Unknown User)
            </button>
            <button
              type="button"
              onClick={() => setFilterSource("real")}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold ${
                filterSource === "real"
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              Real Reviews
            </button>
          </div>
          <span className="text-xs font-bold text-slate-500">Total: {reviews.length}</span>
        </div>

        <div className="divide-y divide-slate-100">
          {reviews.map((r) => (
            <div key={r.id} className="flex items-start justify-between gap-4 py-3 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900">{r.reviewer_name}</span>
                  <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                    {r.product_name || r.product_id}
                  </span>
                </div>
                <p className="text-slate-700">{r.comment}</p>
                <p className="text-[10px] text-slate-400">
                  {new Date(r.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(r.id)}
                className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
              >
                Delete
              </button>
            </div>
          ))}
          {reviews.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">
              এই ক্যাটাগরিতে কোনো রিভিউ নেই।
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
