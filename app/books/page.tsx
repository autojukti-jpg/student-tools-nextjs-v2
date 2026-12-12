"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { books as localBooks, type BookItem } from "@/lib/site-data";
import { supabase } from "@/lib/supabase";
import { asset } from "@/lib/asset";

// শ্রেণির Bangla নাম — `bclass` ফিল্ড থেকে চিপ তৈরি হয়।
const CLASS_LABELS: Record<string, string> = {
  ssc: "SSC · নবম-দশম",
  hsc: "HSC · একাদশ-দ্বাদশ",
};

function isBookItem(v: unknown): v is BookItem {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.title === "string" && typeof o.url === "string";
}

const bn = (n: number) => n.toLocaleString("bn-BD");

const BOOK_PRICE = 49;
const NAGAD_NUMBER = "01830460159";

interface ShopBook {
  id: string;
  title: string;
  author: string;
  pages: number;
  cover: string;
}

const SHOP_BOOKS: ShopBook[] = [
  {
    id: "kritrim-buddhimatta",
    title: "কৃত্রিম বুদ্ধিমত্তা — AI-এর সম্পূর্ণ বই",
    author: "Md Azizul Haq",
    pages: 105,
    cover: "/book-covers/ai-book-cover.png",
  },
  {
    id: "takar-monostotto",
    title: "টাকার মনস্তত্ত্ব",
    author: "Piyas Roy",
    pages: 88,
    cover: "/book-covers/money-book-cover.png",
  },
  {
    id: "ai-revolution",
    title: "AI Revolution – ভবিষ্যৎ পৃথিবী",
    author: "Md Shahriar Hossain Emon",
    pages: 308,
    cover: "/book-covers/ai-revolution-cover.png",
  },
  {
    id: "python-programming",
    title: "Python Programming: শূন্য থেকে প্রোগ্রামিং শেখা",
    author: "Md Shahriar Hossain Emon",
    pages: 311,
    cover: "/book-covers/python-book-cover.png",
  },
  {
    id: "java-programming",
    title: "Java Programming: শূন্য থেকে Java শেখা",
    author: "Md Shahriar Hossain Emon",
    pages: 332,
    cover: "/book-covers/java-book-cover.png",
  },
  {
    id: "ai-automation-notes",
    title: "AI Automation Notes",
    author: "Md Azizul Haq",
    pages: 13,
    cover: "/book-covers/ai-automation-notes-cover.png",
  },
  {
    id: "ccna-guide",
    title: "CCNA সম্পূর্ণ গাইড",
    author: "Md Shahriar Hossain Emon",
    pages: 100,
    cover: "/book-covers/ccna-cover.png",
  },
];

export default function BooksPage() {
  const [items, setItems] = useState<BookItem[]>(localBooks);
  const [bclass, setBclass] = useState<string>("all");
  const [query, setQuery] = useState("");

  // বই কেনার ফর্মের অবস্থা
  const [selectedBook, setSelectedBook] = useState<ShopBook | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [orderState, setOrderState] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [orderMessage, setOrderMessage] = useState("");

  // লাইভ ডেটা — না পেলে local fallback-ই থাকে।
  useEffect(() => {
    let cancelled = false;
    supabase
      .from("content_items")
      .select("category, sort_order, data")
      .eq("category", "books")
      .order("sort_order", { ascending: true })
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
        const live = data.map((r) => r.data).filter(isBookItem);
        if (live.length > 0) setItems(live);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const classes = useMemo(() => {
    const seen: string[] = [];
    for (const b of items) {
      if (b.bclass && !seen.includes(b.bclass)) seen.push(b.bclass);
    }
    return seen;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((b) => {
      if (bclass !== "all" && b.bclass !== bclass) return false;
      if (!q) return true;
      const hay = `${b.title} ${b.search ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, bclass, query]);

  function openOrder(book: ShopBook) {
    setSelectedBook(book);
    setOrderState("idle");
    setOrderMessage("");
  }

  function closeOrder() {
    if (orderState === "sending") return;
    setSelectedBook(null);
  }

  async function submitOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedBook || orderState === "sending") return;

    const name = buyerName.trim();
    const email = buyerEmail.trim().toLowerCase();
    const txn = transactionId.trim();

    if (!name || !email || !txn) {
      setOrderState("error");
      setOrderMessage("সব ঘর পূরণ করো — নাম, ইমেইল আর লেনদেনের নম্বর লাগবে।");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setOrderState("error");
      setOrderMessage("ইমেইল ঠিকানাটা ঠিকমতো লেখো।");
      return;
    }

    setOrderState("sending");
    setOrderMessage("");

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id ?? null;

      const { error } = await supabase.from("book_orders").insert({
        book_title: selectedBook.title,
        buyer_name: name,
        buyer_email: email,
        amount: BOOK_PRICE,
        payment_method: "nagad",
        transaction_id: txn,
        status: "test",
        user_id: userId,
      });

      if (error) throw error;

      setOrderState("success");
      setOrderMessage(
        "ধন্যবাদ! তোমার টেস্ট অর্ডার জমা হয়েছে। পেমেন্ট যাচাই হলে বইটি তোমার ইমেইলে পাঠানো হবে।",
      );
      setBuyerName("");
      setBuyerEmail("");
      setTransactionId("");
    } catch {
      setOrderState("error");
      setOrderMessage(
        "দুঃখিত, অর্ডার জমা দেওয়া যায়নি। একটু পরে আবার চেষ্টা করো, অথবা সাপোর্ট টিমের সাথে কথা বলো (autojukti@gmail.com)।",
      );
    }
  }

  return (
    <div className="pb-10 pt-10">
      <Link href="/" className="text-sm font-bold text-accent">
        ← হোমে ফিরে যাও
      </Link>

      {/* AutoJukti বই — টেস্ট দোকান */}
      <section aria-label="AutoJukti বই">
        <h1 className="mt-4 text-[clamp(30px,5vw,44px)] font-bold leading-tight">
          AutoJukti বই
        </h1>
        <p className="mt-2 max-w-[640px] text-[17px] leading-[1.6] text-muted">
          AutoJukti-র নিজের লেখা বাংলা বই — প্রতিটি বই মাত্র ৳{bn(BOOK_PRICE)}।
          পেমেন্ট যাচাই হলে বইটি তোমার ইমেইলে পাঠিয়ে দেওয়া হবে।
        </p>

        <div
          role="alert"
          className="mt-5 rounded-[16px] border border-amber-300 bg-amber-50 px-5 py-4 text-[16px] font-bold text-amber-900"
        >
          🧪 টেস্ট চলছে — এখনো বিক্রি শুরু হয়নি। এখন অর্ডার করলে সেটি শুধু
          পরীক্ষার জন্য জমা হবে, আসল বিক্রি শুরুর আগে টাকা পাঠিও না।
        </div>

        <div className="glass mt-5 rounded-[20px] p-5 sm:p-6">
          <h2 className="text-[18px] font-bold">কীভাবে কিনবে</h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted">
            <li>পছন্দের বইয়ে “কিনুন” চাপো।</li>
            <li>
              নগদ নম্বরে ৳{bn(BOOK_PRICE)} পাঠাও:{" "}
              <b className="text-navy" dir="ltr">
                {NAGAD_NUMBER}
              </b>{" "}
              (নগদ)
            </li>
            <li>
              ফর্মে তোমার নাম, ইমেইল আর নগদের লেনদেনের নম্বর (Transaction ID)
              দিয়ে জমা দাও।
            </li>
            <li>
              পেমেন্ট যাচাই হলে ধন্যবাদ বার্তা, ইনভয়েস আর বইয়ের PDF তোমার
              ইমেইলে যাবে।
            </li>
          </ol>
          <p className="mt-3 text-[15px] font-bold text-muted">
            বিকাশ শীঘ্রই আসছে।
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHOP_BOOKS.map((book) => (
            <article
              key={book.id}
              className="glass flex flex-col rounded-[20px] p-5"
            >
              <img
                src={asset(book.cover)}
                alt={book.title}
                width={1241}
                height={1754}
                loading="lazy"
                className="mx-auto aspect-[3/4] w-full max-w-[220px] rounded-[14px] object-cover"
              />
              <h2 className="mt-4 text-[19px] font-bold leading-snug">
                {book.title}
              </h2>
              <p className="mt-1.5 text-[15px] text-muted">
                লেখক: {book.author}
              </p>
              <p className="mt-1 text-[15px] text-muted">
                {bn(book.pages)} পৃষ্ঠা
              </p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-[22px] font-extrabold text-navy">
                  ৳{bn(BOOK_PRICE)}
                </span>
                <button
                  type="button"
                  onClick={() => openOrder(book)}
                  className="rounded-full bg-navy px-6 py-2.5 text-[15px] font-bold text-white"
                >
                  কিনুন
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* NCTB বই */}
      <h2 className="mt-14 text-[clamp(30px,5vw,44px)] font-bold leading-tight">
        NCTB বই
      </h2>
      <p className="mt-2 max-w-[640px] text-[17px] leading-[1.6] text-muted">
        NCTB-র অফিসিয়াল পাঠ্যবই — SSC (নবম-দশম) আর HSC (একাদশ-দ্বাদশ)
        শ্রেণির বইগুলো ফ্রি ডাউনলোড করো।
      </p>

      {/* খোঁজা */}
      <div className="glass mt-8 rounded-[20px] p-5 sm:p-6">
        <label htmlFor="book-search" className="block text-[15px] font-bold">
          বই খোঁজো
        </label>
        <input
          id="book-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="যেমন: গণিত, English, রসায়ন…"
          className="mt-2 w-full rounded-xl border border-navy/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-ink outline-none focus:border-accent"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBclass("all")}
            className={`rounded-full px-4 py-2 text-[14px] font-bold ${
              bclass === "all"
                ? "bg-navy text-white"
                : "border border-navy/20 bg-white/75 text-navy"
            }`}
          >
            সব ({bn(items.length)})
          </button>
          {classes.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setBclass(c)}
              className={`rounded-full px-4 py-2 text-[14px] font-bold ${
                bclass === c
                  ? "bg-navy text-white"
                  : "border border-navy/20 bg-white/75 text-navy"
              }`}
            >
              {CLASS_LABELS[c] ?? c.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-[15px] font-bold text-muted">
        {filtered.length > 0
          ? `${bn(filtered.length)}টি বই পাওয়া গেছে`
          : "কোনো বই পাওয়া যায়নি"}
      </p>

      {filtered.length === 0 ? (
        <div className="glass mt-4 rounded-[20px] p-8 text-center">
          <p className="text-[17px] text-muted">
            এই খোঁজে কোনো বই মিললো না — অন্য শ্রেণি বা খোঁজার শব্দ বদলে দেখো।
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <article
              key={b.url}
              className="glass flex flex-col rounded-[20px] p-6"
            >
              {b.meta && (
                <span className="self-start rounded-full bg-navy/10 px-3 py-1 text-[13px] font-bold text-navy">
                  {b.meta}
                </span>
              )}
              <h3 className="mt-3 text-[19px] font-bold leading-snug">
                {b.title}
              </h3>
              {b.desc && (
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted">
                  {b.desc}
                </p>
              )}
              <a
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block self-start rounded-full bg-navy px-5 py-2.5 text-[15px] font-bold text-white"
              >
                {b.linkText ?? "⬇ ডাউনলোড"}
              </a>
            </article>
          ))}
        </div>
      )}

      {/* অর্ডার ফর্ম */}
      {selectedBook && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="বই কেনার ফর্ম"
          onClick={closeOrder}
        >
          <div
            className="glass max-h-[92vh] w-full max-w-[480px] overflow-y-auto rounded-[20px] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-[20px] font-bold leading-snug">
                {selectedBook.title}
              </h2>
              <button
                type="button"
                onClick={closeOrder}
                aria-label="বন্ধ করো"
                className="flex-none rounded-full border border-navy/20 bg-white/75 px-3 py-1 text-[15px] font-bold text-navy"
              >
                ✕
              </button>
            </div>
            <p className="mt-1.5 text-[15px] text-muted">
              {bn(selectedBook.pages)} পৃষ্ঠা · দাম ৳{bn(BOOK_PRICE)}
            </p>

            <div className="mt-4 rounded-[14px] border border-amber-300 bg-amber-50 px-4 py-3 text-[14.5px] font-bold text-amber-900">
              🧪 টেস্ট চলছে — এখনো বিক্রি শুরু হয়নি।
            </div>

            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              নগদ নম্বরে ৳{bn(BOOK_PRICE)} পাঠাও:{" "}
              <b className="text-navy" dir="ltr">
                {NAGAD_NUMBER}
              </b>{" "}
              (নগদ)। বিকাশ শীঘ্রই আসছে। তারপর নিচের ফর্মটি পূরণ করো।
            </p>

            <form onSubmit={submitOrder} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="buyer-name"
                  className="block text-[15px] font-bold"
                >
                  তোমার নাম
                </label>
                <input
                  id="buyer-name"
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="যেমন: মোহাম্মদ রাহিম"
                  autoComplete="name"
                  className="mt-1.5 w-full rounded-xl border border-navy/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-ink outline-none focus:border-accent"
                />
              </div>
              <div>
                <label
                  htmlFor="buyer-email"
                  className="block text-[15px] font-bold"
                >
                  তোমার ইমেইল
                </label>
                <input
                  id="buyer-email"
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="যেমন: rahim@example.com"
                  autoComplete="email"
                  className="mt-1.5 w-full rounded-xl border border-navy/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-ink outline-none focus:border-accent"
                />
                <p className="mt-1 text-[13px] text-muted">
                  এই ইমেইলেই বইটি পাঠানো হবে।
                </p>
              </div>
              <div>
                <label
                  htmlFor="transaction-id"
                  className="block text-[15px] font-bold"
                >
                  নগদের লেনদেনের নম্বর (Transaction ID)
                </label>
                <input
                  id="transaction-id"
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="টাকা পাঠানোর পর পাওয়া নম্বরটি লেখো"
                  className="mt-1.5 w-full rounded-xl border border-navy/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-ink outline-none focus:border-accent"
                />
              </div>

              {orderMessage && (
                <p
                  role="status"
                  className={`rounded-[14px] px-4 py-3 text-[15px] font-bold ${
                    orderState === "success"
                      ? "border border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border border-red-300 bg-red-50 text-red-900"
                  }`}
                >
                  {orderMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={orderState === "sending"}
                className="w-full rounded-full bg-navy px-6 py-3 text-[16px] font-bold text-white disabled:opacity-60"
              >
                {orderState === "sending"
                  ? "জমা হচ্ছে…"
                  : `অর্ডার জমা দাও — ৳${bn(BOOK_PRICE)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
