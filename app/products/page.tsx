'use client';

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Footer from '../../components/Footer';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../lib/language';

interface Product {
  id: string;
  name_bn: string;
  name_en: string;
  slug: string;
  selling_price: number;
  compare_at_price: number | null;
  condition: string;
  stock_quantity: number;
  brand: string | null;
  category_id: string | null;
  is_featured: boolean;
  is_on_sale: boolean;
  product_images?: { storage_path: string; sort_order: number }[];
}

interface Category {
  id: string;
  name_bn: string;
  name_en: string;
  slug: string;
}

function ProductsContent() {
  const { lang } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [conditionFilter, setConditionFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, conditionFilter, sortBy]);

  const fetchCategories = async () => {
    const { data } = await supabase
      .from('categories')
      .select('id, name_bn, name_en, slug')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    if (data) setCategories(data);
  };

  const fetchProducts = async () => {
    setLoading(true);

    let query = supabase
      .from('products')
      .select(
        `id, name_bn, name_en, slug, selling_price, compare_at_price, condition, stock_quantity, brand, category_id, is_featured, is_on_sale, product_images ( storage_path, sort_order )`
      )
      .eq('is_active', true);

    if (selectedCategory) {
      const cat = categories.find((c) => c.slug === selectedCategory);
      if (cat) query = query.eq('category_id', cat.id);
    }

    if (conditionFilter !== 'all') {
      query = query.eq('condition', conditionFilter);
    }

    if (sortBy === 'price_low') {
      query = query.order('selling_price', { ascending: true });
    } else if (sortBy === 'price_high') {
      query = query.order('selling_price', { ascending: false });
    } else if (sortBy === 'popular') {
      query = query.order('is_featured', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;
    if (!error && data) setProducts(data as Product[]);
    setLoading(false);
  };

  const filteredProducts = products.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name_bn.toLowerCase().includes(q) ||
      p.name_en.toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q)
    );
  });

  const getProductName = (p: Product) => (lang === 'bn' ? p.name_bn : p.name_en);
  const getConditionLabel = (c: string) => {
    if (lang === 'bn') {
      if (c === 'new') return 'নতুন';
      if (c === 'used') return 'ইউজড';
      return 'রিকন্ডিশন্ড';
    }
    if (c === 'new') return 'New';
    if (c === 'used') return 'Used';
    return 'Reconditioned';
  };

  const addToCart = (product: Product) => {
    if (product.stock_quantity <= 0) {
      alert(lang === 'bn' ? 'দুঃখিত, পণ্যটি স্টকে নেই!' : 'Sorry, out of stock!');
      return;
    }

    const cart = JSON.parse(localStorage.getItem('online_cart') || '[]');
    const existing = cart.find((item: any) => item.id === product.id);

    const firstImage =
      product.product_images && product.product_images.length > 0
        ? product.product_images.sort((a, b) => a.sort_order - b.sort_order)[0].storage_path
        : '';

    if (existing) {
      if (existing.qty + 1 > product.stock_quantity) {
        alert(lang === 'bn' ? 'স্টকে এর বেশি পণ্য নেই!' : 'Not enough stock!');
        return;
      }
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        slug: product.slug,
        name_bn: product.name_bn,
        name_en: product.name_en,
        selling_price: product.selling_price,
        condition: product.condition,
        image: firstImage,
        qty: 1,
        stock_quantity: product.stock_quantity,
      });
    }

    localStorage.setItem('online_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    alert(
      lang === 'bn'
        ? `${getProductName(product)} কার্টে যোগ করা হয়েছে!`
        : `${getProductName(product)} added to cart!`
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setConditionFilter('all');
    setSortBy('newest');
    router.push('/products');
  };

  return (
    <main className="min-h-screen bg-[#F7F8F9] flex flex-col">

      <div className="max-w-7xl mx-auto px-4 py-6 w-full flex-1">
        {/* Page Title + Breadcrumb */}
        <div className="mb-4 text-sm text-[#68717A]">
          <Link href="/" className="hover:text-[#F07824]">
            {lang === 'bn' ? 'হোম' : 'Home'}
          </Link>{' '}
          / <span className="text-[#20252B] font-semibold">{lang === 'bn' ? 'সব পণ্য' : 'All Products'}</span>
        </div>

        <h1 className="text-2xl font-bold text-[#20252B] mb-4">
          {lang === 'bn' ? 'সব পণ্য' : 'All Products'}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3">
            <div className="bg-white border border-[#E4E7EA] rounded-xl p-4 space-y-4 sticky top-36">
              <div>
                <label className="block text-sm font-bold text-[#20252B] mb-2">
                  {lang === 'bn' ? 'সার্চ' : 'Search'}
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === 'bn' ? 'পণ্যের নাম লিখুন...' : 'Type product name...'}
                  className="w-full border border-[#E4E7EA] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#F07824]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#20252B] mb-2">
                  {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full border border-[#E4E7EA] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#F07824]"
                >
                  <option value="">{lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {lang === 'bn' ? c.name_bn : c.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#20252B] mb-2">
                  {lang === 'bn' ? 'কন্ডিশন' : 'Condition'}
                </label>
                <select
                  value={conditionFilter}
                  onChange={(e) => setConditionFilter(e.target.value)}
                  className="w-full border border-[#E4E7EA] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#F07824]"
                >
                  <option value="all">{lang === 'bn' ? 'সব' : 'All'}</option>
                  <option value="new">{lang === 'bn' ? 'নতুন' : 'New'}</option>
                  <option value="used">{lang === 'bn' ? 'ইউজড' : 'Used'}</option>
                  <option value="reconditioned">{lang === 'bn' ? 'রিকন্ডিশন্ড' : 'Reconditioned'}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#20252B] mb-2">
                  {lang === 'bn' ? 'সাজান' : 'Sort By'}
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full border border-[#E4E7EA] rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#F07824]"
                >
                  <option value="newest">{lang === 'bn' ? 'নতুন আগে' : 'Newest First'}</option>
                  <option value="price_low">{lang === 'bn' ? 'কম দাম আগে' : 'Price Low-High'}</option>
                  <option value="price_high">{lang === 'bn' ? 'বেশি দাম আগে' : 'Price High-Low'}</option>
                  <option value="popular">{lang === 'bn' ? 'জনপ্রিয়' : 'Popular'}</option>
                </select>
              </div>

              <button
                onClick={clearFilters}
                className="w-full text-sm text-[#F07824] hover:underline font-semibold"
              >
                {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            </div>
          </aside>

          {/* Products Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="text-center py-16 text-[#68717A]">
                {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#E4E7EA] rounded-xl p-10 text-center text-[#68717A]">
                {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found.'}
              </div>
            ) : (
              <>
                <div className="mb-3 text-sm text-[#68717A]">
                  {lang === 'bn'
                    ? `${filteredProducts.length} টি পণ্য পাওয়া গেছে`
                    : `${filteredProducts.length} products found`}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.map((p) => {
                    const imagePath =
                      p.product_images && p.product_images.length > 0
                        ? p.product_images.sort((a, b) => a.sort_order - b.sort_order)[0].storage_path
                        : '';
                    const hasDiscount =
                      p.compare_at_price && p.compare_at_price > p.selling_price;

                    return (
                      <div
                        key={p.id}
                        className="bg-white border border-[#E4E7EA] rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition"
                      >
                        <Link href={`/products/${p.slug}`} className="block">
                          <div className="h-40 bg-[#F7F8F9] rounded-lg flex items-center justify-center mb-3 overflow-hidden relative">
                            {imagePath ? (
                              <img
                                src={imagePath}
                                alt={getProductName(p)}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="text-5xl">🖥️</span>
                            )}
                            {hasDiscount && (
                              <span className="absolute top-2 left-2 bg-[#C43D3D] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                                SALE
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-sm text-[#20252B] line-clamp-2 mb-1">
                            {getProductName(p)}
                          </h3>
                          <p className="text-xs text-[#68717A] mb-2">
                            {getConditionLabel(p.condition)} •{' '}
                            {p.stock_quantity > 0
                              ? lang === 'bn'
                                ? 'স্টকে আছে'
                                : 'In Stock'
                              : lang === 'bn'
                              ? 'স্টক আউট'
                              : 'Out of Stock'}
                          </p>
                        </Link>

                        <div>
                          <div className="flex items-baseline gap-2 mb-3">
                            <span className="text-lg font-extrabold text-[#F07824]">
                              ৳ {Number(p.selling_price).toLocaleString()}
                            </span>
                            {hasDiscount && (
                              <span className="text-xs text-gray-400 line-through">
                                ৳ {Number(p.compare_at_price).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => addToCart(p)}
                            disabled={p.stock_quantity <= 0}
                            className={`w-full py-2 rounded-lg font-bold text-sm transition ${
                              p.stock_quantity > 0
                                ? 'bg-[#F07824] hover:bg-[#D96516] text-white'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            }`}
                          >
                            🛒 {lang === 'bn' ? 'কার্টে যোগ করুন' : 'Add to Cart'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F7F8F9] flex items-center justify-center text-[#68717A]">
          Loading...
        </main>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}