import { Suspense } from "react";
import ProductDetailClient from "./ProductDetailClient";

const DEMO_SLUGS = [
  "intel-core-i5-6th-gen-processor",
  "gigabyte-h110-motherboard",
  "8gb-ddr4-2666mhz-desktop-ram",
  "samsung-128gb-sata-ssd",
  "amd-ryzen-5-3400g-processor",
  "22-inch-full-hd-ips-monitor",
  "core-i5-office-study-full-pc-build",
  "gaming-mechanical-keyboard-rgb-mouse-combo",
];

export function generateStaticParams() {
  return DEMO_SLUGS.map((slug) => ({ slug }));
}

async function SlugLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProductDetailClient slug={slug} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-10 text-sm font-semibold text-slate-500">
          Loading product details...
        </div>
      }
    >
      <SlugLoader params={params} />
    </Suspense>
  );
}