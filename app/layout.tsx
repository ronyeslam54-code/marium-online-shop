import { Analytics } from "@vercel/analytics/next";
import SupportChatMount from "@/components/SupportChatMount";
import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "Marium Computer & Technology | Joypurhat",
  description:
    "Reliable computer hardware, custom desktop PC builds, diagnostics, and IT servicing in Pouro Market, Joypurhat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body className="min-h-screen bg-[#f4f6f9] text-slate-900 antialiased transition-colors duration-200 dark:bg-[#050d1a] dark:text-slate-100 overflow-x-clip">
        <div className="mct-pc-bg" aria-hidden="true" />
        <ThemeProvider>
          <Header />
          {children}
          <Footer />
        </ThemeProvider>
        <SupportChatMount />
        <Analytics />
      </body>
    </html>
  );
}



