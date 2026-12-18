import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export interface ReviewItem {
  id: string;
  product_id: string;
  product_name?: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  source: "admin" | "real";
  created_at: string;
}

interface ReviewStore {
  counter: number;
  reviews: ReviewItem[];
}

const STORE_PATH = path.join(process.cwd(), ".mct-reviews-store.json");

function readStore(): ReviewStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as ReviewStore;
      return {
        counter: Number(parsed.counter || 0),
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      };
    }
  } catch {}
  return { counter: 0, reviews: [] };
}

function writeStore(store: ReviewStore) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {}
}

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("product_id");
  const source = req.nextUrl.searchParams.get("source");
  const store = readStore();

  let list = [...store.reviews];
  if (productId) {
    list = list.filter((r) => String(r.product_id) === String(productId));
  }
  if (source === "admin" || source === "real") {
    list = list.filter((r) => r.source === source);
  }

  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return NextResponse.json({ reviews: list });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    product_id: string;
    product_name?: string;
    reviewer_name?: string;
    rating?: number;
    comment?: string;
    source?: "admin" | "real";
    unknown_number_mode?: "sequence" | "random";
  };

  const productId = String(body.product_id || "").trim();
  const comment = String(body.comment || "").trim();
  if (!productId || !comment) {
    return NextResponse.json({ error: "product_id and comment required" }, { status: 400 });
  }

  const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
  const source: "admin" | "real" = body.source === "admin" ? "admin" : "real";

  const store = readStore();
  let reviewerName = String(body.reviewer_name || "").trim();

  if (source === "admin") {
    store.counter += 1;
    const usedNums = new Set(
      store.reviews
        .map((r) => {
          const m = /^Unknown User (\d+)$/i.exec(r.reviewer_name);
          return m ? Number(m[1]) : null;
        })
        .filter((n): n is number => n !== null)
    );

    let num = store.counter;
    if (body.unknown_number_mode === "random") {
      let tries = 0;
      do {
        num = Math.floor(Math.random() * 90) + 10; // যেমন 10-99 (Unknown User 47, 52)
        tries += 1;
      } while (usedNums.has(num) && tries < 30);
    }
    reviewerName = `Unknown User ${num}`;
  } else if (!reviewerName) {
    reviewerName = "Customer";
  }

  const item: ReviewItem = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    product_id: productId,
    product_name: body.product_name || "",
    reviewer_name: reviewerName,
    rating,
    comment,
    source,
    created_at: new Date().toISOString(),
  };

  store.reviews.unshift(item);
  writeStore(store);

  return NextResponse.json({ review: item }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const store = readStore();
  const before = store.reviews.length;
  store.reviews = store.reviews.filter((r) => r.id !== id);
  writeStore(store);

  return NextResponse.json({ deleted: before !== store.reviews.length, id });
}
