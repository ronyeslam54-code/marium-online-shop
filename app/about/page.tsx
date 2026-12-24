import Link from "next/link";

export const metadata = {
  title: "About Us | Marium Computer & Technology",
  description:
    "Marium Computer & Technology - Pouro Market, Joypurhat. New, Used & Reconditioned computer hardware with Cash on Delivery all over Bangladesh.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0b57d0]">About Us</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Marium Computer &amp; Technology-তে আপনাকে স্বাগতম
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
          আপনার প্রযুক্তির নির্ভরযোগ্য ঠিকানা - Pouro Market, Joypurhat
        </p>

        <div className="mt-6 space-y-4 text-sm leading-7 text-slate-700 dark:text-slate-300 sm:text-base">
          <p>
            আমরা কম্পিউটার ও প্রযুক্তিপণ্য নিয়ে কাজ করি। আমাদের লক্ষ্য হলো গ্রাহকদের কাছে ভালো মানের কম্পিউটার পণ্য সঠিক দামে এবং সহজে পৌঁছে দেওয়া।
          </p>
          <p>
            আমাদের এখানে পাবেন <strong>Desktop Computer</strong>, <strong>Processor</strong>, <strong>Motherboard</strong>, <strong>RAM</strong>, <strong>SSD</strong>, <strong>HDD</strong>, <strong>Graphics Card</strong>, <strong>Monitor</strong>, <strong>Power Supply</strong>, <strong>Casing</strong>, <strong>Keyboard</strong>, <strong>Mouse</strong>, <strong>Headphone</strong>, <strong>Speaker</strong>, <strong>Networking Products</strong> এবং বিভিন্ন ধরনের কম্পিউটার <strong>Accessories</strong>।
          </p>
          <p>
            আমরা <strong>নতুন (New)</strong>, <strong>ব্যবহৃত (Used)</strong> এবং <strong>রিকন্ডিশন্ড (Reconditioned)</strong> পণ্য বিক্রি করি। প্রতিটি পণ্যের নির্দিষ্ট মূল্য, প্রয়োজনীয় তথ্য এবং প্রযোজ্য ক্ষেত্রে ওয়ারেন্টি উল্লেখ করা থাকে।
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/50">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">আমাদের বিশেষ সুবিধা</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
              <li>সাশ্রয়ী ও নির্দিষ্ট নতুন ও ব্যবহৃত কম্পিউটার পণ্যের সংগ্রহ।</li>
              <li>সারা বাংলাদেশে পণ্য অর্ডারের সুবিধা।</li>
              <li>Cash on Delivery সুবিধা।</li>
              <li>অর্ডার নিশ্চিত করার আগে ফোনে যোগাযোগ।</li>
              <li>পণ্যের বিস্তারিত তথ্য ও প্রয়োজনীয় সহযোগিতা।</li>
              <li>গ্রাহকের সন্তুষ্টি ও বিশ্বাসকে সর্বোচ্চ গুরুত্ব।</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/50">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">আমাদের ডেলিভারি ব্যবস্থা</h2>
            <p className="mt-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
              আমরা সারা বাংলাদেশ থেকে অনলাইনে অর্ডার গ্রহণ করি। অর্ডার পাওয়ার পর আপনার দেওয়া মোবাইল নম্বরে যোগাযোগ করে অর্ডার নিশ্চিত করা হয়। এরপর কুরিয়ারের মাধ্যমে আপনার ঠিকানায় পণ্য পাঠানো হয়।
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50/70 p-6 dark:border-sky-900/50 dark:bg-sky-950/30">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">আমাদের অঙ্গীকার</h2>
          <p className="mt-2 text-sm leading-7 text-slate-700 dark:text-slate-300">
            আমরা বিশ্বাস করি, একটি ভালো ব্যবসার ভিত্তি হলো গ্রাহকের বিশ্বাস। তাই সঠিক তথ্য, স্বচ্ছ মূল্য এবং আন্তরিক সেবার মাধ্যমে গ্রাহকদের পাশে থাকতে চাই। আপনার প্রয়োজনের কম্পিউটার পণ্যটি খুঁজে পেতে Marium Computer &amp; Technology-এর সঙ্গে থাকুন।
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/category/all-products" className="rounded-lg bg-[#0b57d0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              All Products দেখুন
            </Link>
            <a href="https://wa.me/8801796988829" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              WhatsApp Support (+8801796988829)
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}