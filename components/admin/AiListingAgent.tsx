"use client";

import React, { useState } from "react";

export type SpecRow = { key: string; value: string };

export type ProductListingFormState = {
  name: string;
  name_en: string;
  name_bn: string;
  slug: string;
  sku: string;
  brand: string;
  model: string;
  category: string;
  condition: "New" | "Used" | "Refurbished";
  warranty: string;
  regular_price: string;
  offer_price: string;
  selling_price: string;
  purchase_cost: string;
  stock_qty: string;
  quick_overview: string[];
  specifications: SpecRow[];
  description: string;
  images: string[];
  source_url: string;
  missing_fields: string[];
};

const EMPTY_FORM: ProductListingFormState = {
  name: "",
  name_en: "",
  name_bn: "",
  slug: "",
  sku: "",
  brand: "",
  model: "",
  category: "",
  condition: "New",
  warranty: "",
  regular_price: "",
  offer_price: "",
  selling_price: "",
  purchase_cost: "",
  stock_qty: "",
  quick_overview: [],
  specifications: [{ key: "Brand", value: "" }],
  description: "",
  images: [],
  source_url: "",
  missing_fields: [],
};

export default function AiListingAgent({
  onSubmitListing,
}: {
  onSubmitListing?: (data: ProductListingFormState) => Promise<void> | void;
}) {
  const [sourceInput, setSourceInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [form, setForm] = useState<ProductListingFormState>(EMPTY_FORM);

  const isMissing = (field: string) => form.missing_fields.includes(field);
  const fieldRing = (field: string) =>
    isMissing(field)
      ? "border-amber-500 ring-2 ring-amber-400/70 bg-amber-50/40"
      : "border-slate-300 focus:border-orange-500";

  async function runAutoFill() {
    const trimmed = sourceInput.trim();
    if (!trimmed) {
      setErrorMsg("একটি প্রোডাক্ট URL অথবা কপি করা ডেসক্রিপশন/স্পেকস দিন।");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setWarningMsg(null);
    setStatusMsg(null);

    const isUrl = /^https?:\/\//i.test(trimmed);

    try {
      const res = await fetch("/api/ai-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isUrl ? { url: trimmed } : { text: trimmed }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "AI Auto-Fill ব্যর্থ হয়েছে।");
      }

      const d = json.draft;
      setForm({
        name: d.name || "",
        name_en: d.name_en || "",
        name_bn: d.name_bn || "",
        slug: d.slug || "",
        sku: d.sku || "",
        brand: d.brand || "",
        model: d.model || "",
        category: d.category || "",
        condition: d.condition || "New",
        warranty: d.warranty || "",
        regular_price: d.regular_price != null ? String(d.regular_price) : "",
        offer_price: d.offer_price != null ? String(d.offer_price) : "",
        selling_price: d.selling_price != null ? String(d.selling_price) : "",
        purchase_cost: d.purchase_cost != null ? String(d.purchase_cost) : "",
        stock_qty: d.stock_qty != null ? String(d.stock_qty) : "",
        quick_overview: Array.isArray(d.quick_overview) ? d.quick_overview : [],
        specifications:
          Array.isArray(d.specifications) && d.specifications.length > 0
            ? d.specifications
            : [{ key: "Brand", value: d.brand || "" }],
        description: d.description || "",
        images: Array.isArray(d.images) ? d.images : [],
        source_url: d.source_url || (isUrl ? trimmed : ""),
        missing_fields: Array.isArray(d.missing_fields) ? d.missing_fields : [],
      });

      if (json.warning) setWarningMsg(json.warning);
      setStatusMsg(
        `Auto-Fill সম্পন্ন। ${
          (d.missing_fields?.length || 0) > 0
            ? `রিভিউ লাগবে: ${d.missing_fields.join(", ")}`
            : "সব গুরুত্বপূর্ণ ফিল্ড মিলেছে।"
        }`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "ত্রুটি ঘটেছে।");
    } finally {
      setLoading(false);
    }
  }

  async function handleListingSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!form.name.trim() || !form.selling_price.trim()) {
      setErrorMsg("Listing করার আগে Title এবং Selling Price দিন।");
      return;
    }

    setSubmitting(true);
    try {
      if (onSubmitListing) {
        await onSubmitListing(form);
      }
      setStatusMsg("লিস্টিং সফলভাবে সাবমিট হয়েছে।");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "লিস্টিং সেভ করা যায়নি।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleListingSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-2 rounded-lg border border-orange-200 bg-orange-50/50 p-4">
        <label className="block text-sm font-semibold text-slate-800">
          AI Listing Agent (Paste URL or specs and press Enter to Auto-Fill)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                runAutoFill();
              }
            }}
            placeholder="Paste product link or specs and press Enter..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
          />
          <button
            type="button"
            onClick={runAutoFill}
            disabled={loading}
            className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            {loading ? "Reading..." : "Auto-Fill"}
          </button>
        </div>
        {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}
        {warningMsg && <p className="text-xs font-medium text-amber-700">{warningMsg}</p>}
        {statusMsg && <p className="text-xs font-medium text-emerald-700">{statusMsg}</p>}
      </div>

      {form.missing_fields.length > 0 && (
        <div className="rounded-lg border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong></strong> {form.missing_fields.join(", ")}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Title / Product Name</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${fieldRing("name")}`}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">SKU / Product ID</label>
          <input
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${fieldRing("sku")}`}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
          <input
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${fieldRing("category")}`}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Warranty</label>
          <input
            value={form.warranty}
            onChange={(e) => setForm({ ...form, warranty: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${fieldRing("warranty")}`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {(
          [
            ["regular_price", "Regular Price"],
            ["offer_price", "Offer Price"],
            ["selling_price", "Selling Price"],
            ["purchase_cost", "Buying Cost"],
            ["stock_qty", "Stock Qty"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
            <input
              type="number"
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${fieldRing(key)}`}
            />
          </div>
        ))}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          Quick Overview (One point per line)
        </label>
        <textarea
          rows={5}
          value={form.quick_overview.join("\n")}
          onChange={(e) =>
            setForm({
              ...form,
              quick_overview: e.target.value.split("\n").map((s) => s.trimStart()),
            })
          }
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">Specifications Table</label>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                specifications: [...form.specifications, { key: "", value: "" }],
              })
            }
            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
          >
            + Add Row
          </button>
        </div>
        <div className="space-y-2">
          {form.specifications.map((row, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2">
              <input
                value={row.key}
                onChange={(e) => {
                  const next = [...form.specifications];
                  next[idx] = { ...next[idx], key: e.target.value };
                  setForm({ ...form, specifications: next });
                }}
                placeholder="Paste product link or specs and press Enter..."
                className="col-span-5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                value={row.value}
                onChange={(e) => {
                  const next = [...form.specifications];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setForm({ ...form, specifications: next });
                }}
                placeholder="Paste product link or specs and press Enter..."
                className="col-span-6 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    specifications: form.specifications.filter((_, i) => i !== idx),
                  })
                }
                className="col-span-1 rounded-lg border border-red-200 text-xs text-red-600 hover:bg-red-50"
              >
                X
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          Description / Details
        </label>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="min-h-[260px] w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-orange-500"
        />
      </div>

      <div className="flex items-center justify-end gap-3 border-t pt-4">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting ? "Listing..." : "Listing"}
        </button>
      </div>
    </form>
  );
}