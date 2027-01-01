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
  processor: string;
  ram: string;
  storage: string;
  monitor: string;
  motherboard: string;
  coolingFan: string;
  powerSupply: string;
  casing: string;
  aiPrompt?: string;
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

const INITIAL_FORM = {
  name: "",
  category: "Processor",
  regularPrice: "",
  offerPrice: "",
  condition: "Used",
  warranty: "",
  description: "",
  processor: "",
  ram: "",
  storage: "",
  monitor: "",
  motherboard: "",
  coolingFan: "",
  powerSupply: "",
  casing: "",
};

export default function AiProductListingUI({
  onSaveProduct,
}: {
  onSaveProduct?: (data: ProductListingPayload) => Promise<void> | void;
}) {
  const [mode, setMode] = useState<"manual" | "ai">("manual");
  const [form, setForm] = useState(INITIAL_FORM);
  const [aiPrompt, setAiPrompt] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showOverviewModal, setShowOverviewModal] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setField = (key: keyof typeof INITIAL_FORM, value: string) => {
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
      const processor = d.processor ?? d.cpu ?? "";
      const motherboard = d.motherboard ?? "";
      const ram = d.ram ?? "";
      const storage = d.storage ?? d.ssd ?? "";
      const monitor = d.monitor ?? "";
      const coolingFan = d.cooling_fan ?? d.cooler ?? "";
      const powerSupply = d.power_supply ?? d.psu ?? "";
      const casing = d.casing ?? d.case ?? "";
      const builtSpecs =
        d.short_description ??
        d.description ??
        [
          processor && `Processor: ${processor}`,
          motherboard && `Motherboard: ${motherboard}`,
          ram && `RAM: ${ram}`,
          storage && `Storage: ${storage}`,
          monitor && `Monitor: ${monitor}`,
          casing && `Casing: ${casing}`,
          powerSupply && `Power Supply: ${powerSupply}`,
          coolingFan && `Cooling Fan: ${coolingFan}`,
        ]
          .filter(Boolean)
          .join("\n");

      setForm((prev) => ({
        ...prev,
        name: d.title ?? d.name ?? prev.name,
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
        processor: processor || prev.processor,
        motherboard: motherboard || prev.motherboard,
        ram: ram || prev.ram,
        storage: storage || prev.storage,
        monitor: monitor || prev.monitor,
        coolingFan: coolingFan || prev.coolingFan,
        powerSupply: powerSupply || prev.powerSupply,
        casing: casing || prev.casing,
        description: builtSpecs || prev.description,
      }));

      setNotice("AI Auto-Fill সম্পন্ন হয়েছে। Overview চেক করে Publish করুন।");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Auto-Fill ব্যর্থ হয়েছে।");
    } finally {
      setLoadingAi(false);
    }
  };

  const openOverview = () => {
    if (!form.name.trim()) {
      setError("Product Name আবশ্যক।");
      return;
    }
    setError(null);
    setShowOverviewModal(true);
  };

  const handlePublish = async () => {
    setPublishing(true);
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
      setShowOverviewModal(false);
      setNotice("প্রোডাক্ট সফলভাবে Publish হয়েছে।");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Publish করতে সমস্যা হয়েছে।");
    } finally {
      setPublishing(false);
    }
  };

  const handleClear = () => {
    setForm(INITIAL_FORM);
    setAiPrompt("");
    setNotice(null);
    setError(null);
  };

  const specChips = useMemo(() => {
    return [form.processor, form.ram, form.storage, form.monitor]
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
  }, [form.processor, form.ram, form.storage, form.monitor]);

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-3 py-4 sm:px-6">
      {/* Top Switch Bar (replaces left sidebar switches) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
            <span>Manual Listing</span>
            <button
              type="button"
              role="switch"
              aria-checked={mode === "manual"}
              onClick={() => setMode("manual")}
              className={`relative h-6 w-11 rounded-full transition ${
                mode === "manual" ? "bg-[#f97316]" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                  mode === "manual" ? "left-5" : "left-0.5"
                }`}
              />
            </button>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
            <span>AI Listing</span>
            <button
              type="button"
              role="switch"
              aria-checked={mode === "ai"}
              onClick={() => setMode("ai")}
              className={`relative h-6 w-11 rounded-full transition ${
                mode === "ai" ? "bg-indigo-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                  mode === "ai" ? "left-5" : "left-0.5"
                }`}
              />
            </button>
          </label>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          Active: {mode === "ai" ? "AI Listing" : "Manual Listing"}
        </span>
      </div>

      {/* Main Card */}
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            className={`text-lg font-bold ${
              mode === "ai" ? "text-indigo-700" : "text-[#f97316]"
            }`}
          >
            {mode === "ai" ? "AI Product Listing" : "Add New Product"}
          </h2>
          {mode === "ai" && (
            <span className="text-xs font-medium text-indigo-600">
              Smart • Fast • Accurate
            </span>
          )}
        </div>

        {/* AI Prompt Box (only when AI Listing switch is ON) */}
        {mode === "ai" && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                Enter Product Details
              </p>
              <button
                type="button"
                onClick={handleAutoFill}
                disabled={loadingAi}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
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
                placeholder='Example: Intel i5 6th Gen, 8GB DDR4, 128GB SSD, 19" Monitor, Gaming PC...'
                className="w-full rounded-lg border border-indigo-200 bg-white px-3.5 py-2.5 pr-16 text-sm outline-none focus:border-indigo-500"
              />
              <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-slate-400">
                {aiPrompt.length}/1000
              </span>
            </div>
          </div>
        )}

        {notice && (
          <p className="rounded-lg bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700">
            {notice}
          </p>
        )}
        {error && (
          <p className="rounded-lg bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-600">
            {error}
          </p>
        )}

        {/* Single Clean Form (no duplicate form) */}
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
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setField("category", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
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
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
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
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Condition *
            </label>
            <select
              value={form.condition}
              onChange={(e) => setField("condition", e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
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
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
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
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openOverview}
            className="rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#ea580c]"
          >
            Preview &amp; Review
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Clear Form
          </button>
        </div>
      </div>

      {/* Product Listing Overview Pop-up Modal */}
      {showOverviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Product Listing Overview
                </h3>
                <p className="text-xs text-slate-500">
                  সব তথ্য ঠিক থাকলে নিচের Publish Product বাটনে চাপুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOverviewModal(false)}
                className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs text-slate-500">Product Name</span>
                  <p className="font-semibold text-slate-900">{form.name || "-"}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Category</span>
                  <p className="font-semibold text-slate-900">{form.category || "-"}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Regular Price</span>
                  <p className="font-semibold text-slate-900">
                    {form.regularPrice ? `৳${form.regularPrice}` : "-"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Special / Offer Price</span>
                  <p className="font-semibold text-slate-900">
                    {form.offerPrice ? `৳${form.offerPrice}` : "N/A"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Condition</span>
                  <p className="font-semibold text-slate-900">{form.condition || "-"}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Warranty</span>
                  <p className="font-semibold text-slate-900">{form.warranty || "-"}</p>
                </div>
              </div>

              {specChips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {specChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              )}

              <div>
                <span className="text-xs font-semibold text-slate-500">
                  Description / Specifications
                </span>
                <pre className="mt-1 whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                  {form.description || "-"}
                </pre>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowOverviewModal(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit Again
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {publishing ? "Publishing..." : "Publish Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
