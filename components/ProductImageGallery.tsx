"use client";

import { useState } from "react";

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
}

export default function ProductImageGallery({
  images,
  productName,
}: ProductImageGalleryProps) {
  const validImages = Array.from(
    new Set(
      (images || []).filter(
        (img): img is string => typeof img === "string" && img.trim().length > 0
      )
    )
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [fillMode, setFillMode] = useState<"contain" | "cover">("cover");

  if (validImages.length === 0) {
    return (
      <div className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-[#050d1a]">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-[#0b57d0] dark:bg-sky-500/15 dark:text-sky-400">
          🖥
        </div>
        <p className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-300">
          {productName}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Marium Computer &amp; Technology
        </p>
      </div>
    );
  }

  const safeIndex = currentIndex >= validImages.length ? 0 : currentIndex;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? validImages.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === validImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#050d1a] sm:aspect-[4/3]">
        <img
          src={validImages[safeIndex]}
          alt={`${productName} - Image ${safeIndex + 1}`}
          onLoad={(e) => {
            const img = e.currentTarget;
            const ratio = img.naturalWidth / (img.naturalHeight || 1);
            setFillMode(ratio >= 0.7 && ratio <= 1.75 ? "cover" : "contain");
          }}
          className={`h-full w-full transition-all duration-300 group-hover:scale-[1.03] ${
            fillMode === "cover" ? "object-cover" : "object-contain p-1"
          }`}
        />

        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white/95 text-xl font-bold text-slate-900 shadow-md transition hover:bg-white"
            >
              &#8249;
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white/95 text-xl font-bold text-slate-900 shadow-md transition hover:bg-white"
            >
              &#8250;
            </button>

            <div className="absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
              {safeIndex + 1} / {validImages.length}
            </div>
          </>
        )}
      </div>

      {validImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {validImages.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-white transition sm:h-20 sm:w-20 ${
                safeIndex === idx
                  ? "border-[#f97316] ring-2 ring-orange-200"
                  : "border-slate-200 opacity-75 hover:border-slate-400 hover:opacity-100"
              }`}
            >
              <img
                src={imgUrl}
                alt={`${productName} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
