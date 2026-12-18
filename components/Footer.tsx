"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Footer() {
  const [year, setYear] = useState<number>(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand Info */}
        <div>
          <h3 className="text-lg font-bold text-sky-400">
            Marium Computer &amp; Technology
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Your trusted destination for genuine PC components, custom builds,
            laptops, and IT servicing in Joypurhat.
          </p>
        </div>

        {/* Contact & Address */}
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
            Contact &amp; Address
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>Pouro Market, Joypurhat</li>
            <li>
              Phone:{" "}
              <a
                href="tel:+8801873885519"
                className="text-sky-400 hover:underline"
              >
                +8801873885519
              </a>
            </li>
            <li>
              WhatsApp:{" "}
              <a
                href="https://wa.me/8801873885519"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                +8801873885519
              </a>
            </li>
          </ul>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
            Quick Links
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <Link href="/" className="hover:text-sky-400">
                Home
              </Link>
            </li>
            <li>
              <Link href="/products" className="hover:text-sky-400">
                All Products
              </Link>
            </li>
            <li>
              <Link
                href="/category/full-pc-build"
                className="hover:text-sky-400"
              >
                Full PC Build
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-sky-400">
                Shopping Cart
              </Link>
            </li>
          </ul>
        </div>

        {/* Delivery & Warranty */}
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
            Service &amp; Policy
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>Nationwide Cash on Delivery (via Steadfast Courier)</li>
            <li>Local Pickup available for Monitors &amp; Full PCs</li>
            <li>Official / Shop Warranty Support</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 bg-slate-950 py-4 text-center text-xs text-slate-500">
        &copy; {year} Marium Computer &amp; Technology. All rights reserved.
      </div>
    </footer>
  );
}