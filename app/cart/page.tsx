'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/lib/language';
import Footer from '@/components/Footer';

interface CartEntry {
  product_id: string;
  slug: string;
  name: string;
  price: number;
  condition?: string;
  image_url?: string;
  stock_quantity?: number;
  qty: number;
}

export default function CartPage() {
  const { lang } = useLanguage();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  const syncCart = (nextItems: CartEntry[]) => {
    setItems(nextItems);
    localStorage.setItem('online_cart', JSON.stringify(nextItems));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem('online_cart');
      if (raw) {
        const parsed = JSON.parse(raw);
        setItems(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      setItems([]);
    }
    setLoaded(true);
  }, []);

  const updateQty = (index: number, delta: number) => {
    const next = items.map((item, idx) => {
      if (idx !== index) return item;
      const maxStock = item.stock_quantity ? Math.max(1, Number(item.stock_quantity)) : 99;
      const updatedQty = Math.min(maxStock, Math.max(1, Number(item.qty || 1) + delta));
      return { ...item, qty: updatedQty };
    });
    syncCart(next);
  };

  const removeItem = (index: number) => {
    const next = items.filter((_, idx) => idx !== index);
    syncCart(next);
  };

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1),
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === 'bn' ? 'শপিং কার্ট ও চেকআউট' : 'Shopping Cart & Checkout'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {lang === 'bn'
              ? 'গেস্ট চেকআউট এবং কাস্টমার অ্যাকাউন্ট চেকআউট সুবিধা'
              : 'Guest checkout and customer account checkout'}
          </p>
        </div>

        {!loaded ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
            {lang === 'bn' ? 'কার্ট লোড হচ্ছে...' : 'Loading cart...'}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4">
            <p className="text-lg font-bold text-slate-800">
              {lang === 'bn' ? 'আপনার কার্টটি বর্তমানে খালি' : 'Your cart is currently empty'}
            </p>
            <Link
              href="/products"
              className="inline-block px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm"
            >
              {lang === 'bn' ? 'পণ্য দেখুন' : 'Continue Shopping'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Cart Items List (matching Wireframe 04) */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item, idx) => {
                const lineTotal = Number(item.price || 0) * Number(item.qty || 1);
                return (
                  <div
                    key={`${item.slug}-${idx}`}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0 overflow-hidden">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="w-full h-full object-contain p-1.5"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded bg-orange-500/80"></div>
                        )}
                      </div>

                      <div>
                        <Link
                          href={`/products/${item.slug}`}
                          className="font-bold text-base sm:text-lg text-slate-900 hover:text-[#0b4da2]"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                          {item.condition || 'Standard'} •{' '}
                          {lang === 'bn' ? 'একক মূল্য:' : 'Unit price:'}{' '}
                          <span className="font-semibold text-slate-700">
                            ৳ {Number(item.price || 0).toLocaleString()}
                          </span>
                        </p>

                        <div className="flex items-center gap-3 mt-3">
                          <div className="inline-flex items-center border border-slate-300 rounded-lg bg-slate-50">
                            <button
                              type="button"
                              onClick={() => updateQty(idx, -1)}
                              className="px-3 py-1 font-bold text-slate-700 hover:bg-slate-200 rounded-l-lg cursor-pointer"
                            >
                              −
                            </button>
                            <span className="px-3 py-1 text-sm font-bold text-slate-900">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(idx, 1)}
                              className="px-3 py-1 font-bold text-slate-700 hover:bg-slate-200 rounded-r-lg cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            {lang === 'bn' ? 'মুছে ফেলুন' : 'Remove item'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-left sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                      <p className="text-xs text-slate-400">
                        {lang === 'bn' ? 'সাব-টোটাল' : 'Subtotal'}
                      </p>
                      <p className="text-lg font-extrabold text-slate-900">
                        ৳ {lineTotal.toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary Box (matching Wireframe 04) */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-xl font-extrabold text-slate-900">
                {lang === 'bn' ? 'অর্ডার সামারি' : 'Order Summary'}
              </h2>

              <div className="space-y-3 text-sm border-t border-b border-slate-100 py-4">
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'bn' ? 'সাব-টোটাল' : 'Subtotal'}</span>
                  <span className="font-bold text-slate-900">
                    ৳ {subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'bn' ? 'ডিসকাউন্ট' : 'Discount'}</span>
                  <span className="font-semibold text-slate-900">৳ 0</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'bn' ? 'ডেলিভারি চার্জ' : 'Delivery'}</span>
                  <span className="font-semibold text-[#0b4da2]">
                    {lang === 'bn' ? 'চেকআউটে নির্ধারিত হবে' : 'Calculated'}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-baseline">
                <span className="font-bold text-slate-800 text-base">
                  {lang === 'bn' ? 'মোট' : 'Total'}
                </span>
                <span className="font-extrabold text-lg text-slate-900">
                  ৳ {subtotal.toLocaleString()} +{' '}
                  <span className="text-sm font-semibold text-slate-500">
                    {lang === 'bn' ? 'ডেলিভারি' : 'delivery'}
                  </span>
                </span>
              </div>

              <Link
                href="/checkout"
                className="block w-full text-center py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm sm:text-base transition shadow-sm"
              >
                {lang === 'bn' ? 'চেকআউটে এগিয়ে যান' : 'Proceed to Checkout'}
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}