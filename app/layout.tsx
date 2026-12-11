import type { Metadata } from "next";
// ফন্ট নিজের সার্ভার থেকেই যায় (Google Fonts-এ অনুরোধ লাগে না, build-ও অফলাইনে চলে)।
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import Script from "next/script";
import BottomNav from "@/components/BottomNav";
import AdSlot from "@/components/AdSlot";
import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/ads";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AiChat from "@/components/AiChat";
import ScrollReveal from "@/components/ScrollReveal";
import "./globals.css";

// ব্রাউজার-লেভেল সুরক্ষা। GitHub Pages-এ header সেট করা যায় না, তাই meta tag।
// বিজ্ঞাপন চালু থাকলে Google-এর অনেক ডোমেইন লাগে, তাই তখন নিয়ম একটু ঢিলা।
const dev = process.env.NODE_ENV === "development";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${ADS_ENABLED ? " https:" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https: wss:${dev ? " ws:" : ""}`,
  `frame-src ${ADS_ENABLED ? "https:" : "'none'"}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export const metadata: Metadata = {
  title: "Student Tools — বাংলাদেশি শিক্ষার্থীদের ফ্রি টুল",
  description:
    "চাকরির বিজ্ঞপ্তি, স্কলারশিপ, CGPA ক্যালকুলেটর, CV Maker, রেজাল্ট চেকার আর জব পরীক্ষার প্রস্তুতি — বাংলাদেশি শিক্ষার্থীদের জন্য সব এক জায়গায়, সম্পূর্ণ ফ্রি।",
};

export const viewport = { themeColor: "#173b70", viewportFit: "cover" as const };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" data-scroll-behavior="smooth">
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className="font-bangla antialiased">
        <a href="#content" className="skip-link">মূল লেখায় যাও</a>
        <div aria-hidden="true" className="blobs">
          <div className="blob blob-a" />
          <div className="blob blob-b" />
          <div className="blob blob-c" />
        </div>
        <Header />
        <div className="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6">
          <main id="content">{children}</main>
          <AdSlot place="bottom" />
          <Footer />
        </div>
        <p className="relative z-10 px-4 pb-[96px] text-center text-[13.5px] text-muted md:pb-8">
          Student Tools — Next.js সংস্করণ (পরীক্ষামূলক)। লাইভ সাইট এখনো পুরোনো
          সংস্করণেই চলছে।
        </p>
        <BottomNav />
        <AiChat />
        <ScrollReveal />
        {ADS_ENABLED && (
          <Script
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            strategy="afterInteractive"
            crossOrigin="anonymous"
          />
        )}
      </body>
    </html>
  );
}
