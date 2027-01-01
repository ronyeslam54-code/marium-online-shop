import { createClient } from "@supabase/supabase-js";
import type { ProductListingFormState } from "./AiListingAgent";

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL বা NEXT_PUBLIC_SUPABASE_ANON_KEY সেট করা নেই।");
  }
  return createClient(url, key);
}

function toNumberOrNull(v: string): number | null {
  const n = Number(String(v ?? "").trim());
  return Number.isFinite(n) && String(v ?? "").trim() !== "" ? n : null;
}

export async function saveProductListingToSupabase(data: ProductListingFormState) {
  const supabase = getBrowserSupabase();

  const sellingPrice =
    toNumberOrNull(data.selling_price) ??
    toNumberOrNull(data.offer_price) ??
    toNumberOrNull(data.regular_price) ??
    0;

  const purchaseCost = toNumberOrNull(data.purchase_cost);
  const stockQty = Math.max(0, Math.round(toNumberOrNull(data.stock_qty) ?? 0));
  const regularPrice = toNumberOrNull(data.regular_price);
  const offerPrice = toNumberOrNull(data.offer_price);

  const cleanSpecs = (data.specifications || []).filter(
    (r) => r.key.trim() && r.value.trim()
  );
  const cleanOverview = (data.quick_overview || [])
    .map((x) => x.trim())
    .filter(Boolean);

  const slugBase =
    data.slug.trim() ||
    data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") ||
    `product-${Date.now()}`;

  const payload = {
    name: data.name.trim(),
    name_en: (data.name_en || data.name).trim(),
    name_bn: data.name_bn.trim() || null,
    slug: `${slugBase}-${Math.floor(1000 + Math.random() * 9000)}`,
    sku: data.sku.trim() || null,
    brand: data.brand.trim() || null,
    model: data.model.trim() || null,
    category: data.category.trim() || null,
    condition: data.condition || "New",
    warranty: data.warranty.trim() || null,
    warranty_en: data.warranty.trim() || null,
    regular_price: regularPrice,
    compare_at_price: regularPrice,
    offer_price: offerPrice,
    selling_price: sellingPrice,
    price: sellingPrice,
    purchase_cost: purchaseCost,
    cost_price: purchaseCost,
    stock_qty: stockQty,
    stock_quantity: stockQty,
    quick_overview: cleanOverview,
    specifications: cleanSpecs,
    description: data.description.trim(),
    description_en: data.description.trim(),
    image_url: data.images[0] || null,
    images: data.images,
    source_url: data.source_url.trim() || null,
    missing_fields: data.missing_fields || [],
    ai_review_status:
      (data.missing_fields?.length || 0) > 0 ? "needs_review" : "verified",
    is_active: true,
  };

  const { data: inserted, error } = await supabase
    .from("products")
    .insert(payload)
    .select("id, slug, name")
    .single();

  if (error) throw new Error(error.message);
  return inserted;
}