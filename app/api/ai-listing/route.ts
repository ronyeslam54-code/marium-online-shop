import { NextRequest, NextResponse } from "next/server";

type SpecItem = { key: string; value: string };

type ListingDraft = {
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
  regular_price: number | null;
  offer_price: number | null;
  selling_price: number | null;
  purchase_cost: number | null;
  stock_qty: number | null;
  quick_overview: string[];
  specifications: SpecItem[];
  description: string;
  images: string[];
  source_url: string | null;
  missing_fields: string[];
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function extractImagesFromHtml(html: string, baseUrl: string): string[] {
  const found = new Set<string>();
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = imgRegex.exec(html)) !== null) {
    const raw = match[1]?.trim();
    if (!raw || raw.startsWith("data:") || raw.includes("sprite") || raw.includes("icon")) {
      continue;
    }
    try {
      const absolute = new URL(raw, baseUrl).toString();
      if (/^https?:\/\//i.test(absolute)) {
        found.add(absolute);
      }
    } catch {
      // ignore invalid URLs
    }
  }
  return Array.from(found).slice(0, 8);
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(tr|p|div|li|h1|h2|h3|h4|br)>/gi, "\n")
    .replace(/<t[dh][^>]*>/gi, " : ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 18000);
}

async function fetchSourcePage(url: string): Promise<{ text: string; images: string[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      throw new Error(`Source fetch failed (${res.status})`);
    }
    const html = await res.text();
    return {
      text: htmlToPlainText(html),
      images: extractImagesFromHtml(html, url),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sourceUrl = typeof body?.url === "string" ? body.url.trim() : "";
    const rawText = typeof body?.text === "string" ? body.text.trim() : "";

    if (!sourceUrl && !rawText) {
      return NextResponse.json(
        { error: "à¦¦à§Ÿà¦¾ à¦•à¦°à§‡ à¦à¦•à¦Ÿà¦¿ à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ URL à¦…à¦¥à¦¬à¦¾ à¦Ÿà§‡à¦•à§à¦¸à¦Ÿ/à¦¸à§à¦ªà§‡à¦•à¦¸ à¦¦à¦¿à¦¨à¥¤" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY à¦¸à§‡à¦Ÿ à¦•à¦°à¦¾ à¦¨à§‡à¦‡ (.env.local / Vercel env à¦šà§‡à¦• à¦•à¦°à§à¦¨)à¥¤" },
        { status: 500 }
      );
    }

    let fetchedText = "";
    let fetchedImages: string[] = [];
    let fetchWarning: string | null = null;

    if (sourceUrl) {
      try {
        const fetched = await fetchSourcePage(sourceUrl);
        fetchedText = fetched.text;
        fetchedImages = fetched.images;
      } catch (err) {
        fetchWarning = err instanceof Error ? err.message : "URL à¦¥à§‡à¦•à§‡ à¦¡à§‡à¦Ÿà¦¾ à¦†à¦¨à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿";
      }
    }

    const combinedSource = [
      sourceUrl ? `SOURCE_URL: ${sourceUrl}` : "",
      fetchWarning ? `FETCH_NOTE: ${fetchWarning}` : "",
      rawText ? `USER_TEXT:\n${rawText}` : "",
      fetchedText ? `PAGE_TEXT:\n${fetchedText}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const prompt = `
You are an e-commerce product listing parser for Marium Computer & Technology (Bangladesh).
Extract structured product data from the source below and return ONLY valid JSON matching this schema:
{
  "name": "string",
  "name_en": "string",
  "name_bn": "string",
  "sku": "string",
  "brand": "string",
  "model": "string",
  "category": "string",
  "condition": "New" | "Used" | "Refurbished",
  "warranty": "string",
  "regular_price": number | null,
  "offer_price": number | null,
  "selling_price": number | null,
  "purchase_cost": null,
  "stock_qty": number | null,
  "quick_overview": ["string"],
  "specifications": [{"key": "string", "value": "string"}],
  "description": "string"
}

Rules:
- Never invent prices or stock counts; use null if not explicitly present.
- Always keep purchase_cost as null (internal shop cost must be reviewed manually).
- Populate specifications with clean key/value rows (Brand, Model, Processor, RAM, Storage, etc.).
- Keep quick_overview to 5-8 concise bullet items.
- Write description in clear, structured English/Bangla suitable for a computer store product page.

SOURCE:
${combinedSource}
`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        { error: `Gemini API error: ${errText.slice(0, 300)}` },
        { status: 502 }
      );
    }

    const geminiJson = await geminiRes.json();
    const rawJsonText =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(rawJsonText);

    const name = String(parsed.name || parsed.name_en || "").trim();
    const images: string[] = Array.isArray(parsed.images) && parsed.images.length > 0
      ? parsed.images.filter((u: unknown): u is string => typeof u === "string")
      : fetchedImages;

    const draft: ListingDraft = {
      name,
      name_en: String(parsed.name_en || name).trim(),
      name_bn: String(parsed.name_bn || "").trim(),
      slug: slugify(name || parsed.model || "product"),
      sku: String(parsed.sku || "").trim(),
      brand: String(parsed.brand || "").trim(),
      model: String(parsed.model || "").trim(),
      category: String(parsed.category || "").trim(),
      condition:
        parsed.condition === "Used" || parsed.condition === "Refurbished"
          ? parsed.condition
          : "New",
      warranty: String(parsed.warranty || "").trim(),
      regular_price:
        typeof parsed.regular_price === "number" ? parsed.regular_price : null,
      offer_price:
        typeof parsed.offer_price === "number" ? parsed.offer_price : null,
      selling_price:
        typeof parsed.selling_price === "number"
          ? parsed.selling_price
          : typeof parsed.offer_price === "number"
          ? parsed.offer_price
          : typeof parsed.regular_price === "number"
          ? parsed.regular_price
          : null,
      purchase_cost: null,
      stock_qty: typeof parsed.stock_qty === "number" ? parsed.stock_qty : null,
      quick_overview: Array.isArray(parsed.quick_overview)
        ? parsed.quick_overview.map((x: unknown) => String(x).trim()).filter(Boolean)
        : [],
      specifications: Array.isArray(parsed.specifications)
        ? parsed.specifications
            .map((row: { key?: unknown; value?: unknown }) => ({
              key: String(row?.key ?? "").trim(),
              value: String(row?.value ?? "").trim(),
            }))
            .filter((row: SpecItem) => row.key && row.value)
        : [],
      description: String(parsed.description || "").trim(),
      images,
      source_url: sourceUrl || null,
      missing_fields: [],
    };

    const requiredChecks: Array<[keyof ListingDraft, boolean]> = [
      ["name", !draft.name],
      ["category", !draft.category],
      ["sku", !draft.sku],
      ["warranty", !draft.warranty],
      ["selling_price", draft.selling_price === null],
      ["purchase_cost", draft.purchase_cost === null],
      ["stock_qty", draft.stock_qty === null],
      ["images", draft.images.length === 0],
    ];

    draft.missing_fields = requiredChecks
      .filter(([, isMissing]) => isMissing)
      .map(([field]) => String(field));

    return NextResponse.json({
      draft,
      warning: fetchWarning,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}