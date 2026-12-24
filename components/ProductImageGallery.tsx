"use client";

import { useEffect, useMemo, useState } from "react";

interface ProductImageGalleryProps {
  images?: (string | null | undefined)[] | string | null;
  fallback?: string | null;
  name?: string;
}

export default function ProductImageGallery({
  images,
  fallback,
  name = "Product",
}: ProductImageGalleryProps) {
  const list = useMemo(() => {
    const arr: string[] = [];
    if (Array.isArray(images)) {
      for (const u of images) {
        if (typeof u === "string" && u.trim()) arr.push(u.trim());
      }
    } else if (typeof images === "string" && images.trim()) {
      arr.push(images.trim());
    }
    if (typeof fallback === "string" && fallback.trim()) {
      arr.push(fallback.trim());
    }
    return Array.from(new Set(arr));
  }, [images, fallback]);

  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    setIdx(0);
  }, [list.length]);

  if (list.length === 0) {
    return (
      <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400">
        No Image
      </div>
    );
  }

  const current = list[Math.min(idx, list.length - 1)];

  return (
    <div className="w-full space-y-3">
      <div className="relative flex h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 sm:h-[460px]">
        <img
          src={current}
          alt={name}
          onClick={() => setZoom(true)}
          className="h-full w-full cursor-zoom-in object-contain transition-transform duration-300"
        />

        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setIdx((p) => (p - 1 + list.length) % list.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-3 py-2 text-xl font-bold text-white hover:bg-black/75"
              aria-label="Previous image"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setIdx((p) => (p + 1) % list.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-3 py-2 text-xl font-bold text-white hover:bg-black/75"
              aria-label="Next image"
            >
              ›
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-white">
              {idx + 1} / {list.length}
            </span>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {list.map((url, i) => (
            <button
              key={`${url}-${i}`}
              type="button"
              onClick={() => setIdx(i)}
              className={`relative h-20 overflow-hidden rounded-xl border-2 bg-white p-1 transition ${
                i === idx
                  ? "border-[#f97316] ring-2 ring-orange-200"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <img
                src={url}
                alt={`${name} ${i + 1}`}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}

      {zoom && (
        <div
          onClick={() => setZoom(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
        >
          <img
            src={current}
            alt={name}
            className="max-h-[90vh] max-w-[92vw] rounded-xl bg-white object-contain p-2"
          />
          <button
            type="button"
            onClick={() => setZoom(false)}
            className="absolute right-5 top-5 rounded-full bg-white/20 px-3 py-1 text-lg font-bold text-white hover:bg-white/30"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
