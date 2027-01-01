"use client";

import { ChangeEvent, DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdminLiveChatTab from "@/components/AdminLiveChatTab";
import AdminReviewsTab from "@/components/AdminReviewsTab";
import AiListingAgent from "@/components/admin/AiListingAgent";
import { saveProductListingToSupabase } from "@/components/admin/saveProductListing";

const ADMIN_PIN = "1234";

interface OrderItem {
  id?: string | number;
  name: string;
  category?: string;
  price: number;
  cost_price?: number;
  qty: number;
}

interface OrderRow {
  id?: string | number;
  order_code: string;
  customer_name: string;
  phone: string;
  address: string;
  delivery_area?: string;
  items?: OrderItem[];
  subtotal?: number;
  delivery_charge?: number;
  total: number;
  status: string;
  note?: string | null;
  created_at?: string;
  profit_recorded?: boolean;
}

interface ProductRow {
  id: string | number;
  name: string;
  slug?: string;
  category?: string;
  price: number;
  regular_price?: number;
  offer_price?: number | null;
  cost_price?: number;
  stock_qty?: number;
  condition?: string;
  warranty?: string;
  image_url?: string;
  images?: string[];
  description?: string;
}

interface SoldRow {
  id?: string | number;
  order_code: string;
  product_name: string;
  category?: string;
  qty: number;
  cost_price: number;
  sell_price: number;
  profit: number;
  sold_at: string;
}

type AdminTab = "overview" | "orders" | "listing" | "sold" | "chat" | "reviews" | "items";

const CATEGORIES = [
  "Processor",
  "Motherboard",
  "RAM",
  "SSD",
  "Monitor",
  "Graphics Card",
  "Full PC Build",
  "Laptop",
  "Accessories",
  "Combo Package",
];

const CONDITIONS = ["Used", "New", "Reconditioned"];
const STATUS_OPTIONS = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [listingMode, setListingMode] = useState<"manual" | "ai">("manual");
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [soldItems, setSoldItems] = useState<SoldRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingMeta, setEditingMeta] = useState<{ cost_price: number; stock_qty: number }>({
    cost_price: 0,
    stock_qty: 1,
  });
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Processor");
  const [regularPrice, setRegularPrice] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [condition, setCondition] = useState("Used");
  const [warranty, setWarranty] = useState("");
  const [description, setDescription] = useState("");
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.sessionStorage.getItem("mct_admin_ok") === "1") {
      setAuthorized(true);
    }
  }, []);

  useEffect(() => {
    if (authorized) {
      void fetchAllData();
    }
  }, [authorized]);

  function handleLogin(e: FormEvent) {
    if (e) e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setAuthorized(true);
      setPinError("");
      window.sessionStorage.setItem("mct_admin_ok", "1");
    } else {
      setPinError("ভুল পিন দিয়েছেন, আবার চেষ্টা করুন।");
    }
  }

  function handleLogout() {
    setAuthorized(false);
    window.sessionStorage.removeItem("mct_admin_ok");
  }

  function saveSoldLocal(nextSold: SoldRow[]) {
    setSoldItems(nextSold);
    try {
      window.localStorage.setItem("mct_sold_items", JSON.stringify(nextSold));
    } catch {}
  }

  async function fetchAllData() {
    setLoading(true);
    setStatusMsg(null);
    try {
      const [apiOrdersRes, directOrdersRes, productsRes, soldRes] = await Promise.all([
        fetch("/api/admin/orders", { cache: "no-store" })
          .then(async (r) => (r.ok ? await r.json() : null))
          .catch(() => null),
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("sold_items").select("*").order("sold_at", { ascending: false }),
      ]);

      const apiOrders: OrderRow[] = Array.isArray(apiOrdersRes?.orders)
        ? (apiOrdersRes.orders as OrderRow[])
        : [];
      const dbOrders: OrderRow[] =
        !directOrdersRes.error && Array.isArray(directOrdersRes.data)
          ? (directOrdersRes.data as OrderRow[])
          : [];

      let localOrders: OrderRow[] = [];
      try {
        const localRaw = window.localStorage.getItem("mct_orders");
        if (localRaw) {
          const parsed = JSON.parse(localRaw);
          if (Array.isArray(parsed)) localOrders = parsed as OrderRow[];
        }
      } catch {}

      const mergedMap = new Map<string, OrderRow>();
      for (const row of [...apiOrders, ...dbOrders, ...localOrders]) {
        const key = String(row.order_code || row.id || Math.random());
        if (!mergedMap.has(key)) mergedMap.set(key, row);
      }
      const mergedOrders = Array.from(mergedMap.values()).sort((a, b) => {
        const ta = new Date(String(a.created_at || 0)).getTime();
        const tb = new Date(String(b.created_at || 0)).getTime();
        return tb - ta;
      });
      setOrders(mergedOrders);

      if (!productsRes.error && Array.isArray(productsRes.data)) {
        setProducts(productsRes.data as ProductRow[]);
      } else if (productsRes.error) {
        console.error("products fetch error:", productsRes.error);
        setStatusMsg(`Products লোড হয়নি: ${productsRes.error.message}`);
      }

      if (!soldRes.error && Array.isArray(soldRes.data) && soldRes.data.length > 0) {
        setSoldItems(soldRes.data as SoldRow[]);
      } else {
        const localSold = window.localStorage.getItem("mct_sold_items");
        if (localSold) {
          const parsed = JSON.parse(localSold);
          if (Array.isArray(parsed)) setSoldItems(parsed as SoldRow[]);
        }
      }
    } catch {
      setStatusMsg("ডাটা লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }

  function readFiles(files: FileList | File[]) {
    const arr = Array.from(files).filter((f) =>
      ["image/jpeg", "image/png", "image/webp"].includes(f.type)
    );
    for (const file of arr) {
      if (file.size > 5 * 1024 * 1024) {
        setStatusMsg(`${file.name} ৫MB-এর বড়, বাদ দেওয়া হয়েছে।`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImagePreviews((prev) => [...prev, reader.result as string].slice(0, 8));
        }
      };
      reader.readAsDataURL(file);
    }
  }

  function onFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files) readFiles(e.target.files);
    e.target.value = "";
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    if (e) e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) readFiles(e.dataTransfer.files);
  }

  function clearForm() {
    setEditingId(null);
    setEditingMeta({ cost_price: 0, stock_qty: 1 });
    setName("");
    setCategory("Processor");
    setRegularPrice("");
    setOfferPrice("");
    setCondition("Used");
    setWarranty("");
    setDescription("");
    setImagePreviews([]);
  }

  function startEditProduct(p: ProductRow) {
    setActiveTab("listing");
    setEditingId(p.id);
    setEditingMeta({
      cost_price: Number(p.cost_price ?? 0),
      stock_qty: Number(p.stock_qty ?? 1),
    });
    setName(p.name);
    setCategory(p.category || "Processor");
    setRegularPrice(String(p.regular_price ?? p.price ?? 0));
    setOfferPrice(p.offer_price !== undefined && p.offer_price !== null ? String(p.offer_price) : "");
    setCondition(p.condition || "Used");
    setWarranty(p.warranty || "");
    setDescription(p.description || "");
    const imgs =
      Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : p.image_url
          ? [p.image_url]
          : [];
    setImagePreviews(imgs);
  }

  function findCostForItem(item: OrderItem): number {
    if (typeof item.cost_price === "number" && item.cost_price > 0) return item.cost_price;
    const matched = products.find(
      (p) =>
        (item.id !== undefined && String(p.id) === String(item.id)) ||
        p.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );
    return Number(matched?.cost_price ?? 0);
  }

  async function recordSoldAndReduceStock(order: OrderRow) {
    if (order.profit_recorded) return;
    const orderItems = order.items || [];
    const newSoldEntries: SoldRow[] = orderItems.map((it) => {
      const unitCost = findCostForItem(it);
      const unitSell = Number(it.price || 0);
      const qty = Math.max(1, Number(it.qty || 1));
      return {
        order_code: order.order_code,
        product_name: it.name,
        category: it.category || "General",
        qty,
        cost_price: unitCost,
        sell_price: unitSell,
        profit: (unitSell - unitCost) * qty,
        sold_at: new Date().toISOString(),
      };
    });

    if (newSoldEntries.length > 0) {
      saveSoldLocal([...newSoldEntries, ...soldItems]);
      try {
        await supabase.from("sold_items").insert(newSoldEntries);
      } catch {}
    }

    setProducts((prev) =>
      prev.map((p) => {
        const match = orderItems.find(
          (it) =>
            (it.id !== undefined && String(it.id) === String(p.id)) ||
            p.name.trim().toLowerCase() === it.name.trim().toLowerCase()
        );
        if (!match) return p;
        const nextStock = Math.max(0, Number(p.stock_qty ?? 1) - Math.max(1, Number(match.qty || 1)));
        void supabase.from("products").update({ stock_qty: nextStock }).eq("id", p.id);
        return { ...p, stock_qty: nextStock };
      })
    );
  }

  async function handleStatusChange(orderCode: string, newStatus: string) {
    const target = orders.find((o) => o.order_code === orderCode);
    const shouldRecordSold = newStatus === "Delivered" && target && !target.profit_recorded;

    setOrders((prev) =>
      prev.map((o) =>
        o.order_code === orderCode
          ? { ...o, status: newStatus, profit_recorded: o.profit_recorded || newStatus === "Delivered" }
          : o
      )
    );

    try {
      await supabase
        .from("orders")
        .update({
          status: newStatus,
          ...(newStatus === "Delivered" ? { profit_recorded: true } : {}),
        })
        .eq("order_code", orderCode);
    } catch {}

    if (shouldRecordSold && target) {
      await recordSoldAndReduceStock(target);
      setStatusMsg(`অর্ডার ${orderCode} Delivered হয়েছে—স্টক কমেছে ও Sold লগে যুক্ত হয়েছে।`);
    } else {
      setStatusMsg(`অর্ডার ${orderCode}-এর স্ট্যাটাস "${newStatus}" করা হয়েছে।`);
    }
  }

  async function handleDeleteOrder(orderCode: string) {
    if (!window.confirm(`অর্ডার ${orderCode} ডিলিট করতে চান?`)) return;
    setOrders((prev) => prev.filter((o) => o.order_code !== orderCode));
    try {
      await supabase.from("orders").delete().eq("order_code", orderCode);
    } catch {}
  }

  async function uploadDataUrlToBucket(dataUrl: string, index: number): Promise<string> {
    if (!dataUrl.startsWith("data:")) return dataUrl;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const stamp = Date.now();
    const rand = Math.random().toString(36).slice(2, 8);
    const filePath = `products/${stamp}-${index}-${rand}.${ext}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(filePath, blob, { contentType: blob.type || "image/jpeg", upsert: false });

    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from("product-images").getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function handleSaveProduct(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!name.trim() || !regularPrice) return;
    setSavingProduct(true);
    setStatusMsg(null);

    const regNum = Number(regularPrice);
    const offNum = offerPrice.trim() !== "" ? Number(offerPrice) : null;
    const effectivePrice = offNum !== null && !Number.isNaN(offNum) && offNum > 0 ? offNum : regNum;

    let uploadedUrls: string[] = [];
    try {
      uploadedUrls = await Promise.all(
        (imagePreviews || []).map((src: string, idx: number) => uploadDataUrlToBucket(src, idx))
      );
    } catch (err: any) {
      setStatusMsg(`ছবি আপলোড ব্যর্থ: ${err?.message || "Storage error"}`);
      setSavingProduct(false);
      return;
    }

    const payload: Record<string, unknown> = {
      name: name.trim(),
      category,
      regular_price: regNum,
      offer_price: offNum,
      price: effectivePrice,
      condition,
      warranty: warranty.trim() || null,
      image_url: uploadedUrls[0] || null,
      images: uploadedUrls,
      description: description.trim() || null,
    };

    if (editingId === null) {
      payload.cost_price = 0;
      payload.stock_qty = 1;
    }

    try {
      if (editingId !== null) {
        const { data, error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId)
          .select()
          .single();
        if (error) {
          setStatusMsg(`আপডেট ব্যর্থ: ${error.message}`);
        } else if (data) {
          setProducts((prev) => prev.map((p) => (p.id === editingId ? (data as ProductRow) : p)));
          setStatusMsg("প্রোডাক্ট আপডেট হয়েছে!");
          clearForm();
        }
      } else {
        const slug =
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") +
          "-" +
          Date.now().toString().slice(-4);
        const { data, error } = await supabase
          .from("products")
          .insert({ ...payload, slug })
          .select()
          .single();
        if (error) {
          setStatusMsg(`আপলোড ব্যর্থ: ${error.message}`);
        } else if (data) {
          setProducts((prev) => [data as ProductRow, ...prev]);
          setStatusMsg("নতুন প্রোডাক্ট সংরক্ষণ হয়েছে!");
          clearForm();
        }
      }
    } catch (err: any) {
      setStatusMsg(`আপলোড ব্যর্থ: ${err?.message || "Supabase connection error"}`);
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleStockAdjust(id: string | number, delta: number) {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextQty = Math.max(0, Number(p.stock_qty ?? 0) + delta);
        void supabase.from("products").update({ stock_qty: nextQty }).eq("id", id);
        return { ...p, stock_qty: nextQty };
      })
    );
  }

  async function handleDeleteProduct(id: string | number, prodName: string) {
    if (!window.confirm(`"${prodName}" ডিলিট করতে চান?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      setStatusMsg(`ডিলিট ব্যর্থ: ${error.message}`);
    } else {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setStatusMsg(`"${prodName}" ডিলিট করা হয়েছে।`);
    }
  }

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== "Cancelled");
    const totalSales = activeOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const totalDelivery = activeOrders.reduce((sum, o) => sum + Number(o.delivery_charge || 0), 0);
    const pendingCount = orders.filter((o) => (o.status || "Pending") === "Pending").length;
    const outOfStockCount = products.filter((p) => Number(p.stock_qty ?? 0) <= 0).length;

    const profitByProduct = new Map<string, { name: string; qty: number; profit: number; revenue: number }>();
    let totalProfit = 0;
    for (const s of soldItems) {
      const p = Number(s.profit || 0);
      totalProfit += p;
      const prev = profitByProduct.get(s.product_name) || {
        name: s.product_name,
        qty: 0,
        profit: 0,
        revenue: 0,
      };
      prev.qty += Number(s.qty || 1);
      prev.profit += p;
      prev.revenue += Number(s.sell_price || 0) * Number(s.qty || 1);
      profitByProduct.set(s.product_name, prev);
    }

    return {
      totalProfit,
      totalSales,
      totalDelivery,
      pendingCount,
      outOfStockCount,
      profitBreakdown: Array.from(profitByProduct.values()).sort((a, b) => b.profit - a.profit),
    };
  }, [orders, products, soldItems]);

  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7f9] px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h1 className="text-xl font-extrabold text-slate-900">Admin Panel Login</h1>
          <p className="mt-1 text-xs text-slate-500">Marium Computer &amp; Technology · Joypurhat</p>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter Admin PIN"
            className="mt-4 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm"
            required
          />
          {pinError && <p className="mt-2 text-xs font-bold text-rose-600">{pinError}</p>}
          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-[#f97316] py-2.5 text-sm font-extrabold text-white hover:bg-[#ea580c]"
          >
            Login
          </button>
        </form>
      </main>
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredProducts = products.filter((p) =>
    `${p.name} ${p.category ?? ""}`.toLowerCase().includes(q)
  );
  const filteredOrders = orders.filter((o) =>
    `${o.order_code} ${o.customer_name} ${o.phone} ${o.address}`.toLowerCase().includes(q)
  );
  const filteredSold = soldItems.filter((s) =>
    `${s.order_code} ${s.product_name} ${s.category ?? ""}`.toLowerCase().includes(q)
  );

  const navItems: { id: AdminTab; label: string; badge?: number }[] = [
    { id: "overview", label: "Dashboard" },
    { id: "orders", label: "Orders", badge: orders.length },
    { id: "listing", label: "Product Listing" },
    { id: "items", label: "Total Items", badge: products.length },
    { id: "sold", label: "Sold Items", badge: soldItems.length },
    { id: "chat", label: "Live Chat" },
    { id: "reviews", label: "Reviews" },
  ];

  return (
    <div className="flex min-h-screen bg-[#f6f7f9] text-slate-900">
      <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4">
        <div>
          <div className="mb-5 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#f97316] text-lg font-black text-[#f97316]">
                M
              </div>
              <div>
                <p className="text-sm font-black leading-tight text-[#f97316]">Marium</p>
                <p className="text-[11px] font-bold leading-tight text-slate-700">
                  Computer &amp; Technology
                </p>
              </div>
            </div>
            <p className="mt-2 text-[10px] text-slate-400">Your Trusted Tech Partner</p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "bg-[#f97316] text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              onClick={handleLogout}
              className="mt-2 flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
            >
              Logout
            </button>
          </nav>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="rounded-xl bg-amber-50/70 p-3 text-center">
            <p className="text-[11px] font-extrabold text-[#f97316]">Need Help?</p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-700">Call: 01873885519</p>
            <Link
              href="/"
              className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-[#f97316] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#ea580c]"
            >
              Visit Shop
            </Link>
          </div>
          <p className="text-center text-[10px] text-slate-400">
            © 2026 Marium Computer &amp; Technology
          </p>
        </div>
      </aside>

      <main className="flex-1 space-y-5 p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Admin Dashboard</h1>
            <p className="text-xs text-slate-500">Marium Computer &amp; Technology · Joypurhat</p>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order / product..."
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs"
            />
            <button
              onClick={() => void fetchAllData()}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
            <Link
              href="/"
              className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#ea580c]"
            >
              View Shop
            </Link>
          </div>
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-xl font-black text-[#f97316]">
                ৳
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Net Profit (Sold)</p>
                <p className="text-xl font-black text-slate-900">
                  ৳{metrics.totalProfit.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-xl font-black text-[#f97316]">
                🛒
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Sales</p>
                <p className="text-xl font-black text-slate-900">
                  ৳{metrics.totalSales.toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-400">
                  Delivery: ৳{metrics.totalDelivery.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-xl font-black text-[#f97316]">
                ⏱
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Pending Orders</p>
                <p className="text-xl font-black text-[#f97316]">{metrics.pendingCount}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-xl font-black text-[#f97316]">
                📦
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Out of Stock</p>
                <p className="text-xl font-black text-[#f97316]">{metrics.outOfStockCount}</p>
              </div>
            </div>
          </div>
        )}

{!["live_chat","chat"].includes(String(activeTab)) && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2">
          {[
            { id: "overview" as AdminTab, label: "Profit & Overview" },
            { id: "orders" as AdminTab, label: `Orders (${orders.length})` },
            { id: "listing" as AdminTab, label: "Product Listing" },
            { id: "items" as AdminTab, label: "Total Items" },
            { id: "sold" as AdminTab, label: `Sold (${soldItems.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                activeTab === t.id
                  ? "bg-[#f97316] text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
)}

        {statusMsg && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-slate-800">
            {statusMsg}
          </div>
        )}

        {activeTab === "overview" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-base font-extrabold text-slate-900">Product Profit Breakdown</h2>
            {metrics.profitBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500">এখনো কোনো Sold রেকর্ডের প্রফিট হিসাব নেই।</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {metrics.profitBreakdown.map((row) => (
                  <div key={row.name} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{row.name}</p>
                      <p className="text-slate-500">Qty: {row.qty} · Revenue: ৳{row.revenue.toLocaleString()}</p>
                    </div>
                    <span className="font-extrabold text-emerald-600">
                      +৳{row.profit.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "orders" && (
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                কোনো অর্ডার পাওয়া যায়নি।
              </div>
            ) : (
              filteredOrders.map((o) => (
                <div
                  key={o.order_code}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="text-sm font-black text-slate-900">
                      #{o.order_code} · {o.customer_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {o.phone} · {o.address}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#f97316]">
                      Total: ৳{Number(o.total || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={o.status}
                      onChange={(e) => void handleStatusChange(o.order_code, e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => void handleDeleteOrder(o.order_code)}
                      className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {(activeTab === "listing") && (
          <div className="space-y-5">
            {/* Top Switch Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-slate-800">
                  <span>Manual Listing</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={listingMode === "manual"}
                    onClick={() => setListingMode("manual")}
                    className={`relative h-6 w-11 rounded-full transition ${listingMode === "manual" ? "bg-[#f97316]" : "bg-slate-300"}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${listingMode === "manual" ? "left-5" : "left-0.5"}`} />
                  </button>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-slate-800">
                  <span>AI Listing</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={listingMode === "ai"}
                    onClick={() => setListingMode("ai")}
                    className={`relative h-6 w-11 rounded-full transition ${listingMode === "ai" ? "bg-[#f97316]" : "bg-slate-300"}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${listingMode === "ai" ? "left-5" : "left-0.5"}`} />
                  </button>
                </label>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#ea580c]">
                Active: {listingMode === "ai" ? "AI Listing" : "Manual Listing"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {listingMode === "manual" ? (<form
                onSubmit={handleSaveProduct}
                className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#f97316]">
                    {editingId !== null ? "Edit Product" : "Add New Product"}
                  </h2>
                  {editingId !== null && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-[#f97316]">
                      Editing #{editingId} (Stock: {editingMeta.stock_qty})
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Intel Core i5 2nd Gen Processor"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Regular Price (৳) *
                    </label>
                    <input
                      type="number"
                      required
                      value={regularPrice}
                      onChange={(e) => setRegularPrice(e.target.value)}
                      placeholder="4500"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Special / Offer Price (৳)
                    </label>
                    <input
                      type="number"
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      placeholder="4200 (Optional)"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Condition *
                    </label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                    >
                      {CONDITIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Warranty (Manual)
                    </label>
                    <input
                      type="text"
                      value={warranty}
                      onChange={(e) => setWarranty(e.target.value)}
                      placeholder="e.g. 15 Days / 1 Month Replacement"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Product Description / Specifications
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Intel Core i5 2nd Gen, 4 Cores, 4 Threads, LGA 1155..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPublishModal(true)}
                    disabled={savingProduct}
                    className="rounded-xl bg-[#f97316] px-6 py-2.5 text-sm font-extrabold text-white hover:bg-[#ea580c] disabled:opacity-60"
                  >
                    {savingProduct
                      ? "Saving..."
                      : editingId !== null
                        ? "Update Product"
                        : "Preview & Review"}
                  </button>
                  <button
                    type="button"
                    onClick={clearForm}
                    className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Clear Form
                  </button>
                </div>

              </form>
            ) : (
              <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-5 lg:col-span-7">
              <div className="mb-2 flex items-center justify-between">
              </div>
              <AiListingAgent onSubmitListing={async (data) => { await saveProductListingToSupabase(data); }} />
            </div>
            )}

                          {showPublishModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">Product Listing Overview</h3>
                      <p className="text-xs text-slate-500">সব তথ্য ঠিক থাকলে নিচের Publish Product বাটনে চাপুন।</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPublishModal(false)}
                      className="rounded-lg px-2.5 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <span className="text-xs text-slate-500">Product Name</span>
                      <p className="font-bold text-slate-900">{name || "-"}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Category</span>
                      <p className="font-bold text-slate-900">{category || "-"}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Regular Price</span>
                      <p className="font-bold text-slate-900">{regularPrice ? `৳${regularPrice}` : "-"}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Special / Offer Price</span>
                      <p className="font-bold text-slate-900">{offerPrice ? `৳${offerPrice}` : "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Condition</span>
                      <p className="font-bold text-slate-900">{condition || "-"}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Warranty</span>
                      <p className="font-bold text-slate-900">{warranty || "-"}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-xs font-bold text-slate-500">Description / Specifications</span>
                    <pre className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                      {description || "-"}
                    </pre>
                  </div>
                  <div className="mt-5 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowPublishModal(false)}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Edit Again
                    </button>
                    <button
                      type="button"
                      disabled={savingProduct}
                      onClick={async () => {
                        await handleSaveProduct();
                        setShowPublishModal(false);
                      }}
                      className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {savingProduct ? "Publishing..." : "Publish Product"}
                    </button>
                  </div>
                </div>
              </div>
            )}
<div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
                <h2 className="mb-3 text-base font-extrabold text-[#f97316]">Product Images</h2>
                <div
                  onDragOver={(e) => {
                    if (e) e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={onDrop}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                    isDragging ? "border-[#f97316] bg-amber-50/70" : "border-amber-200 bg-amber-50/30"
                  }`}
                >
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-2xl text-[#f97316]">
                    ☁
                  </div>
                  <p className="text-sm font-bold text-slate-800">Drag &amp; Drop Images Here</p>
                  <p className="text-xs text-slate-400">or</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 rounded-xl bg-[#f97316] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#ea580c]"
                  >
                    Browse Files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={onFileInputChange}
                    className="hidden"
                  />
                </div>

                {imagePreviews.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {imagePreviews.map((src, idx) => (
                      <div key={idx} className="relative overflow-hidden rounded-lg border">
                        <img src={src} alt={`preview-${idx}`} className="h-16 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setImagePreviews((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute right-1 top-1 rounded bg-black/70 px-1.5 text-[10px] text-white"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {filteredProducts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.category || "General"} · ৳{Number(p.price || 0).toLocaleString()} · Stock:{" "}
                      {Number(p.stock_qty ?? 0)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleStockAdjust(p.id, -1)}
                      className="h-8 w-8 rounded-lg border text-sm font-bold"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStockAdjust(p.id, 1)}
                      className="h-8 w-8 rounded-lg border text-sm font-bold"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      className="rounded-lg border px-3 py-1.5 text-xs font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id, p.name)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(activeTab === "listing") && (
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                AI Listing Agent (Auto-Fill & Review)
              </h2>
              <span className="text-xs text-slate-500">
                Human-in-the-loop: মিসিং ফিল্ড বক্স হয়ে থাকবে
              </span>
            </div>
            <AiListingAgent
              onSubmitListing={async (data) => {
                await saveProductListingToSupabase(data);
              }}
            />
          </div>
        )}

        {activeTab === "chat" && <AdminLiveChatTab />}
        {activeTab === "reviews" && <AdminReviewsTab />}

        {activeTab === "items" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Total Items ({filteredProducts.length})
              </h3>
              <p className="text-xs text-slate-500">
                প্রতিটি প্রোডাক্টের ছবি ও সম্পূর্ণ বিবরণ
              </p>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                কোনো আইটেম পাওয়া যায়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((p) => {
                  const imgSrc =
                    (Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : null) ||
                    p.image_url ||
                    "";
                  const priceToShow =
                    p.offer_price !== null && p.offer_price !== undefined && Number(p.offer_price) > 0
                      ? Number(p.offer_price)
                      : Number(p.price ?? p.regular_price ?? 0);

                  return (
                    <div
                      key={p.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="h-44 w-full bg-slate-100">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                            No Image
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-slate-900">{p.name}</h4>
                          <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-[#f97316]">
                            {p.condition || "Used"}
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-slate-500">
                          Category: {p.category || "General"}
                        </p>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-black text-[#f97316]">
                            ৳{priceToShow.toLocaleString()}
                          </span>
                          {p.regular_price &&
                            Number(p.regular_price) > priceToShow && (
                              <span className="text-xs text-slate-400 line-through">
                                ৳{Number(p.regular_price).toLocaleString()}
                              </span>
                            )}
                          <span
                            className={`ml-auto rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              Number(p.stock_qty ?? 0) > 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-600"
                            }`}
                          >
                            Stock: {Number(p.stock_qty ?? 0)}
                          </span>
                        </div>

                        {p.warranty && (
                          <p className="text-[11px] text-slate-500">
                            <span className="font-bold">Warranty:</span> {p.warranty}
                          </p>
                        )}

                        {p.description && (
                          <p className="line-clamp-3 text-xs text-slate-600">
                            {p.description}
                          </p>
                        )}

                        <div className="mt-auto flex items-center gap-2 pt-3">
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(p.id, p.name)}
                            className="flex-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "sold" && (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {filteredSold.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">এখনো কোনো Sold রেকর্ড নেই।</p>
            ) : (
              filteredSold.map((s, idx) => (
                <div
                  key={`${s.order_code}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{s.product_name}</p>
                    <p className="text-xs text-slate-500">
                      Order: {s.order_code} · Qty: {s.qty} · Sell: ৳{Number(s.sell_price).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-600">
                    Profit: +৳{Number(s.profit || 0).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}





