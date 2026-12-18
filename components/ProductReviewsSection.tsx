"use client";

import { FormEvent, useEffect, useState } from "react";

interface ReviewItem {
  id: string;
  product_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  source: "admin" | "real";
  created_at: string;
}

export default function ProductReviewsSection({
  productId,
  productName,
}: {
  productId: string;
  productName?: string;
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadReviews() {
    const res = await fetch(`/api/reviews?product_id=${encodeURIComponent(productId)}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    setReviews(Array.isArray(data.reviews) ? data.reviews : []);
  }

  useEffect(() => {
    if (productId) void loadReviews();
  }, [productId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = comment.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          product_name: productName || "",
          reviewer_name: name.trim() || "Customer",
          rating,
          comment: clean,
          source: "real",
        }),
      });
      if (res.ok) {
        setName("");
        setComment("");
        await loadReviews();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900">
          Customer Reviews ({reviews.length})
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="আপনার নাম"
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-4"
        />
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
        >
          <option value={5}>5 ★</option>
          <option value={4}>4 ★</option>
          <option value={3}>3 ★</option>
          <option value={2}>2 ★</option>
          <option value={1}>1 ★</option>
        </select>
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="রিভিউ লিখুন..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-4"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-extrabold text-white sm:col-span-2"
        >
          Submit
        </button>
      </form>

      <div className="divide-y divide-slate-100">
        {reviews.map((r) => (
          <div key={r.id} className="py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">{r.reviewer_name}</span>
              <span className="text-amber-500">{"★".repeat(r.rating)}</span>
            </div>
            <p className="mt-1 text-slate-700">{r.comment}</p>
          </div>
        ))}
        {reviews.length === 0 && (
          <p className="py-4 text-xs text-slate-400">এখনো কোনো রিভিউ নেই।</p>
        )}
      </div>
    </div>
  );
}
