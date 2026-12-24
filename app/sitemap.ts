import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://marium-online-shop.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/category/all",
    "/category/desktop-pc",
    "/category/processor",
    "/category/motherboard",
    "/category/ram",
    "/category/ssd",
    "/category/casing",
    "/category/monitor",
    "/category/graphics-card",
    "/category/full-pc-build",
    "/category/laptop",
    "/category/accessories",
  ];

  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));
}