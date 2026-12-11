"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { itemsOf } from "@/lib/content";
import { jobs, scholarships, type JobItem } from "@/lib/site-data";

type Row = { title: string; org: string; at: number; href: string };

function toRows(list: JobItem[], href: string): Row[] {
  return list.flatMap((j) => {
    const at = j.deadline ? Date.parse(j.deadline) : NaN;
    return j.title && !Number.isNaN(at)
      ? [{ title: j.title, org: (j.org ?? "").split(" · ")[0], at, href }]
      : [];
  });
}

const bn = (n: number) => n.toLocaleString("bn-BD");

/** হোমপেজে সবচেয়ে কাছের ডেডলাইনগুলো — পেরিয়ে গেলে নিজে থেকেই সরে যায়। */
export default function DeadlineBoard() {
  const [all, setAll] = useState<Row[]>(() => [
    ...toRows(jobs, "/jobs"),
    ...toRows(scholarships, "/scholarships"),
  ]);
  // সার্ভারে বানানো HTML আর ব্রাউজারের সময় আলাদা হয়, তাই সময় মাউন্টের পরে ধরি।
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const every = setInterval(tick, 60_000);
    supabase
      .from("content_items")
      .select("category, data")
      .in("category", ["jobs", "scholarships"])
      .then(({ data, error }) => {
        if (error || !data?.length) return;
        const pick = (cat: string) =>
          data.filter((r) => r.category === cat).flatMap((r) => itemsOf(r.data)) as JobItem[];
        const live = [
          ...toRows(pick("jobs"), "/jobs"),
          ...toRows(pick("scholarships"), "/scholarships"),
        ];
        if (live.length) setAll(live);
      });
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);

  const rows = now === null ? [] : all.filter((r) => r.at > now).sort((a, b) => a.at - b.at).slice(0, 4);

  return (
    <div className="board animate-hero-delay-2 rounded-[26px] bg-navy p-5 text-left text-white sm:p-6">
      <h2 className="text-[19px] font-bold">সামনের ডেডলাইন</h2>
      {now !== null && rows.length === 0 && (
        <p className="mt-4 text-[15px] text-white/80">এই মুহূর্তে চলমান কোনো ডেডলাইন নেই।</p>
      )}
      <ul className="mt-2 min-h-[296px] divide-y divide-white/15">
        {rows.map((r, i) => {
          const days = Math.floor((r.at - (now ?? 0)) / 86_400_000);
          return (
            <li key={`${r.title}-${r.at}`} className="board-row" style={{ animationDelay: `${i * 90}ms` }}>
              <Link href={r.href} className="flex min-h-[74px] items-center gap-3.5 py-2.5">
                <span className={`flex h-[54px] w-[54px] flex-none flex-col items-center justify-center rounded-2xl leading-none ${days <= 3 ? "bg-[#ffd166] text-ink" : "bg-white/12"}`}>
                  <b className="font-display text-[21px]">{days > 0 ? bn(days) : "আজ"}</b>
                  {days > 0 && <span className="mt-0.5 text-[11px]">দিন</span>}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-[14.5px] font-semibold leading-snug">{r.title}</span>
                  <span className="block truncate text-[13px] text-white/70">{r.org}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
