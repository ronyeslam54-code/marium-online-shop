"use client";

import React, { useMemo, useState } from "react";

export type ProductListingPayload = {
  mode: "ai" | "manual";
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
  category: "Desktop PC",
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
  const [viewMode, setViewMode] = useState<"ai" | "manual">("ai");
  const [prompt, setPrompt] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [loadingAi, setLoadingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const setField = (key: keyof typeof INITIAL_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAutoFill = async () => {
    if (!prompt.trim()) {
      setErrorMsg("আগে প্রোডাক্টের নাম বা স্পেসিফিকেশন লিখুন।");
      return;
    }
    setLoadingAi(true);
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
      const processor = d.processor ?? d.cpu ?? "";
      const ram = d.ram ?? "";
      const storage = d.storage ?? d.ssd ?? "";
      const monitor = d.monitor ?? "";
      const motherboard = d.motherboard ?? "";
      const coolingFan = d.cooling_fan ?? d.cooler ?? "";
      const powerSupply = d.power_supply ?? d.psu ?? "";
      const casing = d.casing ?? d.case ?? "";
      const shortDesc =
        d.short_description ??
        d.description ??
        [processor, ram, storage, motherboard, monitor].filter(Boolean).join(", ");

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
        ram: ram || prev.ram,
        storage: storage || prev.storage,
        monitor: monitor || prev.monitor,
        motherboard: motherboard || prev.motherboard,
        coolingFan: coolingFan || prev.coolingFan,
        powerSupply: powerSupply || prev.powerSupply,
        casing: casing || prev.casing,
        description: shortDesc || prev.description,
      }));

      setStatusMsg("All fields are filled automatically!");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Auto-Fill ব্যর্থ হয়েছে।");
    } finally {
      setLoadingAi(false);
    }
  };

  const handleClear = () => {
    setForm(INITIAL_FORM);
    setPrompt("");
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleSubmit = async () => {
    const combinedDesc =
      form.description ||
      [
        form.processor && `Processor: ${form.processor}`,
        form.motherboard && `Motherboard: ${form.motherboard}`,
        form.ram && `RAM: ${form.ram}`,
        form.coolingFan && `Cooling Fan: ${form.coolingFan}`,
        form.storage && `Storage: ${form.storage}`,
        form.powerSupply && `Power Supply: ${form.powerSupply}`,
        form.monitor && `Monitor: ${form.monitor}`,
        form.casing && `Casing: ${form.casing}`,
      ]
        .filter(Boolean)
        .join("\n");

    if (!form.name.trim()) {
      setErrorMsg("Product Title / Name আবশ্যক।");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      if (onSaveProduct) {
        await onSaveProduct({
          mode: viewMode,
          ...form,
          description: combinedDesc,
          ...(viewMode === "ai" ? { aiPrompt: prompt } : {}),
        });
      }
      setStatusMsg("Product submitted successfully.");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Submit করতে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  const previewBadges = useMemo(() => {
    return [form.processor, form.ram, form.storage, form.monitor]
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
  }, [form.processor, form.ram, form.storage, form.monitor]);

  if (viewMode === "manual") {
    return (
      <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          <div className="flex shrink-0 gap-2 md:w-28 md:flex-col">
            <button
              type="button"
              onClick={() => setViewMode("manual")}
              className="rounded-lg bg-[#f97316] px-3 py-3 text-center text-xs font-semibold text-white shadow-sm"
            >
              Manual Listing
            </button>
            <button
              type="button"
              onClick={() => setViewMode("ai")}
              className="rounded-lg bg-slate-100 px-3 py-3 text-center text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              AI Listing
            </button>
          </div>

          <div className="flex-1 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-[#f97316]">Add New Product</h2>

            {statusMsg && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {statusMsg}
              </p>
            )}
            {errorMsg && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                {errorMsg}
              </p>
            )}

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

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ea580c] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Product"}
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
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 py-4 sm:px-6">
      {/* Header (matches reference screenshot 2) */}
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

        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
          <span>⚡ Smart</span>
          <span>•</span>
          <span>Fast</span>
          <span>•</span>
          <span>Accurate</span>
        </div>
      </div>

      {/* Blue/Indigo Prompt Banner */}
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
              onClick={() => setViewMode("manual")}
              className="rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-100"
            >
              ✎ Manual Add
            </button>
            <button
              type="button"
              onClick={handleAutoFill}
              disabled={loadingAi}
              className="rounded-lg bg-gradient-to-r from-blue-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white ring-2 ring-amber-300/90 hover:brightness-105 disabled:opacity-60"
            >
              {loadingAi ? "Filling..." : "✦ Auto Fill with AI"}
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
              className="w-full rounded-xl border border-indigo-200 bg-white p-3.5 pb-8 text-sm text-slate-800 outline-none focus:border-indigo-500"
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

      {/* Auto Filled Product Information (2-Column Grid) */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
              ✓
            </span>
            <h2 className="text-base font-semibold text-slate-900">
              Auto Filled Product Information
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            ✓ All fields are filled automatically!
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          <SpecRow label="Product Title" icon="🏷️" value={form.name} onChange={(v) => setField("name", v)} />
          <SpecRow label="Motherboard" icon="🧩" value={form.motherboard} onChange={(v) => setField("motherboard", v)} />
          <SpecRow label="Processor" icon="⚙️" value={form.processor} onChange={(v) => setField("processor", v)} />
          <SpecRow label="Cooling Fan" icon="❄️" value={form.coolingFan} onChange={(v) => setField("coolingFan", v)} />
          <SpecRow label="RAM" icon="💾" value={form.ram} onChange={(v) => setField("ram", v)} />
          <SpecRow label="Power Supply" icon="⚡" value={form.powerSupply} onChange={(v) => setField("powerSupply", v)} />
          <SpecRow label="Storage" icon="💽" value={form.storage} onChange={(v) => setField("storage", v)} />
          <SpecRow label="Casing" icon="🖥️" value={form.casing} onChange={(v) => setField("casing", v)} />
          <SpecRow label="Monitor" icon="🖵" value={form.monitor} onChange={(v) => setField("monitor", v)} />
          <SpecRow
            label="Short Description"
            icon="☰"
            multiline
            value={form.description}
            onChange={(v) => setField("description", v)}
          />
        </div>
      </div>

      {/* Product Preview + Submit Product */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-700">
          <span>◎</span>
          <span>Product Preview</span>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs font-medium text-slate-500">
              PC Preview
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-900">
                {form.name || "Intel Core i5 6th Gen Desktop PC"}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(previewBadges.length
                  ? previewBadges
                  : ["i5 6th Gen", "8GB RAM", "128GB SSD", '19" Monitor']
                ).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-600 disabled:opacity-60"
          >
            <span>✓</span>
            <span>{saving ? "Submitting..." : "Submit Product"}</span>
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
