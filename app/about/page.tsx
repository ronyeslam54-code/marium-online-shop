import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 text-slate-800">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
          About Us
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Marium Computer &amp; Technology
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Pouro Market, Joypurhat-এ অবস্থিত আমাদের শপ থেকে কাস্টম Desktop PC,
          ল্যাপটপ, প্রসেসর, মাদারবোর্ড, RAM, SSD ও অ্যাক্সেসরিজের খুচরা এবং
          পাইকারি সেবা দেওয়া হয়।
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <h2 className="text-sm font-bold text-slate-900">ডেলিভারি ও ওয়ারেন্টি</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              সারা বাংলাদেশে Cash on Delivery সুবিধা। ব্যবহৃত মাদারবোর্ডে ১ মাসের
              রিপ্লেসমেন্ট এবং RAM, SSD ও নতুন অ্যাক্সেসরিজে ১ বছরের ওয়ারেন্টি
              প্রযোজ্য।
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <h2 className="text-sm font-bold text-slate-900">সরাসরি যোগাযোগ</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              WhatsApp: +8801796988829
              <br />
              Telegram: @rony13246
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/category/all"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            All Products দেখুন
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Home-এ ফিরুন
          </Link>
        </div>
      </div>
    </main>
  );
}
