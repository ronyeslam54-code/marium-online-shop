"use client";

import React, { useMemo, useState } from "react";

type AiListingFields = {
  title: string;
  sku: string;
  category: string;
  warranty: string;
  regularPrice: string;
  offerPrice: string;
  sellingPrice: string;
  buyingCost: string;
  stockQty: string;
  processor: string;
  ram: string;
  storage: string;
  monitor: string;
  motherboard: string;
  coolingFan: string;
  powerSupply: string;
  casing: string;
  shortDescription: string;
  quickOverview: string;
  imageUrl: string;
};

const INITIAL_STATE: AiListingFields = {
  title: "",
  sku: "",
  category: "Desktop PC",
  warranty: "No official warranty",
  regularPrice: "",
  offerPrice: "",
  sellingPrice: "",
  buyingCost: "",
  stockQty: "1",
  processor: "",
  ram: "",
  storage: "",
  monitor: "",
  motherboard: "",
  coolingFan: "",
  powerSupply: "",
  casing: "",
  shortDescription: "",
  quickOverview: "",
  imageUrl: "",
};

export default function AiProductListingUI({
  onSubmitProduct,
}: {
  onSubmitProduct?: (data: AiListingFields) => Promise<void> | void;
}) {
  const [prompt, setPrompt] = useState("");
  const [form, setForm] = useState<AiListingFields>(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showManualExtra, setShowManualExtra] = useState(false);

  const updateField = (key: keyof AiListingFields, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAutoFill = async () => {
    if (!prompt.trim()) {
      setErrorMsg("আগে প্রোডাক্টের ডিটেইলস বা লিংক লিখুন।");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/ai-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      const d = data?.data ?? data ?? {};
      setForm((prev) => ({
        ...prev,
        title: d.title ?? d.name ?? prev.title,
        category: d.category ?? prev.category,
        warranty: d.warranty ?? prev.warranty,
        sellingPrice:
          d.selling_price !== undefined ? String(d.selling_price) : prev.sellingPrice,
        regularPrice:
          d.regular_price !== undefined ? String(d.regular_price) : prev.regularPrice,
        offerPrice:
          d.offer_price !== undefined ? String(d.offer_price) : prev.offerPrice,
        processor: d.processor ?? d.cpu ?? prev.processor,
        ram: d.ram ?? prev.ram,
        storage: d.storage ?? d.ssd ?? prev.storage,
        monitor: d.monitor ?? prev.monitor,
        motherboard: d.motherboard ?? prev.motherboard,
        coolingFan: d.cooling_fan ?? d.cooler ?? prev.coolingFan,
        powerSupply: d.power_supply ?? d.psu ?? prev.powerSupply,
        casing: d.casing ?? d.case ?? prev.casing,
        shortDescription:
          d.short_description ?? d.description ?? prev.shortDescription,
        quickOverview: Array.isArray(d.quick_overview)
          ? d.quick_overview.join("\n")
          : d.quick_overview ?? prev.quickOverview,
        imageUrl: d.image_url ?? prev.imageUrl,
      }));

      setStatusMsg("Auto-Fill সম্পন্ন হয়েছে। প্রয়োজন হলে SKU, Buying Cost ও ছবি যুক্ত করুন।");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Auto-Fill ব্যর্থ হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (onSubmitProduct) {
        await onSubmitProduct(form);
      }
      setStatusMsg("প্রোডাক্ট সাবমিট হয়েছে।");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "সাবমিট করতে সমস্যা হয়েছে।");
    } finally {
      setSubmitting(false);
    }
  };

  const badges = useMemo(() => {
    return [form.processor, form.ram, form.storage, form.monitor]
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 4);
  }, [form.processor, form.ram, form.storage, form.monitor]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-lg font-bold text-white shadow-sm">
            ✦
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">AI Product Listing</h1>
            <p className="text-sm text-slate-500">
              Just give the product details, and let AI fill everything automatically!
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
          <span className="rounded-full bg-indigo-50 px-3 py-1">⚡ Smart</span>
          <span className="rounded-full bg-indigo-50 px-3 py-1">Fast</span>
          <span className="rounded-full bg-indigo-50 px-3 py-1">Accurate</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 px-5 py-3.5 text-white">
          <div>
            <div className="flex items-center gap-2 text-base font-semibold">
              <span>🪄</span>
              <span>Enter Product Details</span>
            </div>
            <p className="text-xs text-blue-100">
              Write product name, specs, or any details in the box below...
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowManualExtra((v) => !v)}
              className="rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-100"
            >
              ✎ Manual Add
            </button>
            <button
              type="button"
              onClick={handleAutoFill}
              disabled={loading}
              className="rounded-lg bg-gradient-to-r from-blue-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white ring-2 ring-amber-300/80 transition hover:brightness-105 disabled:opacity-60"
            >
              {loading ? "Filling..." : "✦ Auto Fill with AI"}
            </button>
          </div>
        </div>

        <div className="p-4">
          <div className="relative">
            <textarea
              rows={3}
              maxLength={1000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleAutoFill();
                }
              }}
              placeholder='Example: Intel i5 6th Gen, 8GB DDR4, 128GB SSD, 19" Monitor, Gaming PC...'
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 pb-8 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white"
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3.5 text-xs text-slate-400">
              {prompt.length}/1000
            </span>
          </div>

          {statusMsg && (
            <p className="mt-2.5 text-xs font-medium text-emerald-700">{statusMsg}</p>
          )}
          {errorMsg && (
            <p className="mt-2.5 text-xs font-medium text-rose-600">{errorMsg}</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
              ✓
            </span>
            <h2 className="text-base font-semibold text-slate-900">
              Auto Filled Product Information
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            ✓ Specs ready for review
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          <SpecRow label="Product Title" icon="🏷️" value={form.title} onChange={(v) => updateField("title", v)} />
          <SpecRow label="Motherboard" icon="🧩" value={form.motherboard} onChange={(v) => updateField("motherboard", v)} />
          <SpecRow label="Processor" icon="⚙️" value={form.processor} onChange={(v) => updateField("processor", v)} />
          <SpecRow label="Cooling Fan" icon="❄️" value={form.coolingFan} onChange={(v) => updateField("coolingFan", v)} />
          <SpecRow label="RAM" icon="💾" value={form.ram} onChange={(v) => updateField("ram", v)} />
          <SpecRow label="Power Supply" icon="⚡" value={form.powerSupply} onChange={(v) => updateField("powerSupply", v)} />
          <SpecRow label="Storage" icon="💽" value={form.storage} onChange={(v) => updateField("storage", v)} />
          <SpecRow label="Casing" icon="🖥️" value={form.casing} onChange={(v) => updateField("casing", v)} />
          <SpecRow label="Monitor" icon="🖵" value={form.monitor} onChange={(v) => updateField("monitor", v)} />
          <SpecRow
            label="Short Description"
            icon="☰"
            multiline
            value={form.shortDescription}
            onChange={(v) => updateField("shortDescription", v)}
          />
        </div>

        {showManualExtra && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 md:grid-cols-5">
            <MiniField label="SKU" value={form.sku} onChange={(v) => updateField("sku", v)} />
            <MiniField label="Category" value={form.category} onChange={(v) => updateField("category", v)} />
            <MiniField label="Selling Price" value={form.sellingPrice} onChange={(v) => updateField("sellingPrice", v)} />
            <MiniField label="Buying Cost" value={form.buyingCost} onChange={(v) => updateField("buyingCost", v)} />
            <MiniField label="Stock Qty" value={form.stockQty} onChange={(v) => updateField("stockQty", v)} />
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-700">
          <span>◎</span>
          <span>Product Preview</span>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-xs text-slate-500">
              {form.imageUrl ? (
                <img
                  src={form.imageUrl}
                  alt={form.title || "Product preview"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>PC Preview</span>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900">
                {form.title || "Intel Core i5 6th Gen Desktop PC"}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(badges.length ? badges : ["i5 6th Gen", "8GB RAM", "128GB SSD", '19" Monitor']).map(
                  (tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <span>✓</span>
            <span>{submitting ? "Submitting..." : "Submit Product"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function SpecRow({
  label,
  icon,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  icon: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex w-36 shrink-0 items-center gap-2 pt-2 text-sm font-medium text-slate-700">
        <span className="text-indigo-600">{icon}</span>
        <span>{label}</span>
      </div>
      {multiline ? (
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500"
        />
      )}
    </div>
  );
}

function MiniField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500"
      />
    </div>
  );
}
