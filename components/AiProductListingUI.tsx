"use client";

import React, { useMemo, useState } from "react";

export type ProductListingPayload = {
  mode: "manual" | "ai";
  name: string;
  category: string;
  regularPrice: string;
  offerPrice: string;
  condition: string;
  warranty: string;
  description: string;
  aiPrompt?: string;
};

const EMPTY_FORM: Omit<ProductListingPayload, "mode" | "aiPrompt"> = {
  name: "",
  category: "Processor",
  regularPrice: "",
  offerPrice: "",
  condition: "Used",
  warranty: "",
  description: "",
};

const CATEGORIES = [
  "Processor",
  "Motherboard",
  "RAM",
  "Storage",
  "Monitor",
  "Desktop PC",
  "Casing",
  "Power Supply",
  "Graphics Card",
  "Accessories",
];

export default function AiProductListingUI({
  onSaveProduct,
}: {
  onSaveProduct?: (data: ProductListingPayload) => Promise<void> | void;
}) {
  const [mode, setMode] = useState<"manual" | "ai">("ai");
  const [aiPrompt, setAiPrompt] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [loadingAi, setLoadingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setField = (key: keyof typeof EMPTY_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAutoFill = async () => {
    if (!aiPrompt.trim()) {
      setError("আগে প্রোডাক্টের নাম বা স্পেসিফিকেশন লিখুন।");
      return;
    }
    setLoadingAi(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/ai-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      const d = data?.data ?? data ?? {};
      const specLines = [
        d.processor ? `Processor: ${d.processor}` : "",
        d.motherboard ? `Motherboard: ${d.motherboard}` : "",
        d.ram ? `RAM: ${d.ram}` : "",
        d.storage ? `Storage: ${d.storage}` : "",
        d.monitor ? `Monitor: ${d.monitor}` : "",
        d.casing ? `Casing: ${d.casing}` : "",
        d.power_supply ? `Power Supply: ${d.power_supply}` : "",
        d.cooling_fan ? `Cooling Fan: ${d.cooling_fan}` : "",
        d.short_description || d.description || "",
      ]
        .filter(Boolean)
        .join("\n");

      setForm((prev) => ({
        ...prev,
        name: d.title || d.name || prev.name,
        category: CATEGORIES.includes(d.category) ? d.category : prev.category,
        regularPrice:
          d.regular_price !== undefined && d.regular_price !== null
            ? String(d.regular_price)
            : prev.regularPrice,
        offerPrice:
          d.offer_price !== undefined && d.offer_price !== null
            ? String(d.offer_price)
            : prev.offerPrice,
        condition: d.condition || prev.condition,
        warranty: d.warranty || prev.warranty,
        description: specLines || prev.description,
      }));

      setNotice("Auto-Fill সম্পন্ন হয়েছে। প্রয়োজন হলে প্রাইস/ওয়ারেন্টি মিলিয়ে Save Product চাপুন।");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Auto-Fill ব্যর্থ হয়েছে।");
    } finally {
      setLoadingAi(false);
    }
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setAiPrompt("");
    setNotice(null);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.regularPrice.trim()) {
      setError("Product Name এবং Regular Price (৳) আবশ্যক।");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const payload: ProductListingPayload = {
        mode,
        ...form,
        ...(mode === "ai" ? { aiPrompt } : {}),
      };
      if (onSaveProduct) {
        await onSaveProduct(payload);
      }
      setNotice("প্রোডাক্ট সেভ হয়েছে।");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "সেভ করতে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  const previewTags = useMemo(() => {
    return form.description
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
  }, [form.description]);

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        {/* Left Mode Switcher (matches screenshot 1) */}
        <div className="flex shrink-0 gap-2 md:w-28 md:flex-col">
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`rounded-lg px-3 py-3 text-center text-xs font-semibold transition ${
              mode === "manual"
                ? "bg-[#f97316] text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Manual Listing
          </button>
          <button
            type="button"
            onClick={() => setMode("ai")}
            className={`rounded-lg px-3 py-3 text-center text-xs font-semibold transition ${
              mode === "ai"
                ? "bg-[#f97316] text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            AI Listing
          </button>
        </div>

        {/* Main Card */}
        <form
          onSubmit={handleSave}
          className="flex-1 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#f97316]">
              {mode === "ai" ? "AI Product Listing" : "Add New Product"}
            </h2>
            {mode === "ai" && (
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-medium text-[#ea580c]">
                Smart • Fast • Accurate
              </span>
            )}
          </div>

          {/* AI Prompt Box (only in AI Listing mode, no Buy/Sell Rate or Review warning) */}
          {mode === "ai" && (
            <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Enter Product Details
                  </p>
                  <p className="text-xs text-slate-500">
                    নাম, প্রসেসর, র‍্যাম, SSD বা মনিটরের তথ্য লিখুন — AI ফর্ম অটো-ফিল করবে
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  disabled={loadingAi}
                  className="rounded-lg bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-60"
                >
                  {loadingAi ? "Filling..." : "Auto Fill with AI"}
                </button>
              </div>

              <div className="relative">
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAutoFill();
                    }
                  }}
                  placeholder='Example: Intel i5 6th Gen, 8GB DDR4, 128GB SSD, 19" Monitor, Gaming PC...'
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-16 text-sm text-slate-800 outline-none focus:border-[#f97316]"
                />
                <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-slate-400">
                  {aiPrompt.length}/1000
                </span>
              </div>
            </div>
          )}

          {notice && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {notice}
            </p>
          )}
          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          {/* Core Fields (matches screenshot 1) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Product Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Intel Core i5 2nd Gen Processor"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Regular Price (৳) *
              </label>
              <input
                type="text"
                value={form.regularPrice}
                onChange={(e) => setField("regularPrice", e.target.value)}
                placeholder="4500"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Special / Offer Price (৳)
              </label>
              <input
                type="text"
                value={form.offerPrice}
                onChange={(e) => setField("offerPrice", e.target.value)}
                placeholder="4200 (Optional)"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Condition *
              </label>
              <select
                value={form.condition}
                onChange={(e) => setField("condition", e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
              >
                <option value="Used">Used</option>
                <option value="New">New</option>
                <option value="Refurbished">Refurbished</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Warranty (Manual)
              </label>
              <input
                type="text"
                value={form.warranty}
                onChange={(e) => setField("warranty", e.target.value)}
                placeholder="e.g. 15 Days / 1 Month Replacement"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Product Description / Specifications
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Intel Core i5 2nd Gen, 4 Cores, 4 Threads, LGA 1155..."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#f97316]"
            />
          </div>

          {/* Compact Preview Strip */}
          {(form.name || previewTags.length > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  {form.name || "Product Preview"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {previewTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-orange-100 px-2 py-0.5 text-[11px] font-medium text-[#c2410c]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-right text-sm font-bold text-slate-900">
                {form.offerPrice ? `৳${form.offerPrice}` : form.regularPrice ? `৳${form.regularPrice}` : ""}
              </div>
            </div>
          )}

          {/* Action Buttons (matches screenshot 1) */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Product"}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Clear Form
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
