"use client";

interface LocationMapModalProps {
  compact?: boolean;
}

const EXACT_MAPS_URL =
  "https://www.google.com/maps/search/puro+market+joypurhat/@25.1027774,89.02598,17.53z?entry=ttu&g_ep=EgoyMDI2MTIxNS4wIKXMDSoASAFQAw%3D%3D";

export default function LocationMapModal({
  compact = false,
}: LocationMapModalProps) {
  return (
    <a
      href={EXACT_MAPS_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Open Pouro Market, Joypurhat in Google Maps"
      className={
        compact
          ? "inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#0b57d0] transition hover:bg-blue-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
          : "inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-300 transition hover:bg-sky-500/25"
      }
    >
      <span>🗺</span>
      <span>Map</span>
    </a>
  );
}