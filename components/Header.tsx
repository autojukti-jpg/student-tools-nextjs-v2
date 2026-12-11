"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SocialIcons from "@/components/SocialIcons";
import {
  books,
  courses,
  foreignScholarships,
  jobs,
  scholarships,
} from "@/lib/site-data";

// ---------------------------------------------------------------------------
// সাইট-জুড়ে খোঁজা (search) — Header-এর লাইভ ড্রপডাউন আর /search পেজ,
// দুটোই এই একই ফাংশন ব্যবহার করে, যাতে ফলাফল সব জায়গায় একরকম থাকে।
// ডেটা শুধু @/lib/site-data থেকে আসে — এখানে কোনো নতুন তথ্য বানানো হয়নি।
// ---------------------------------------------------------------------------

export type SearchKind = "tool" | "job" | "scholarship" | "course" | "book";

export interface SearchHit {
  kind: SearchKind;
  title: string;
  meta: string;
  href: string;
  /** বাইরের লিংক (bdjobs, Class Central, Drive…) নতুন ট্যাবে খোলে। */
  external: boolean;
}

export const KIND_LABEL: Record<SearchKind, string> = {
  tool: "টুল",
  job: "চাকরি",
  scholarship: "স্কলারশিপ",
  course: "কোর্স",
  book: "বই",
};

export interface ToolEntry {
  title: string;
  desc: string;
  href: string;
  /** বাংলা + ইংরেজি কীওয়ার্ড — এগুলো দিয়েও টুলটা খুঁজে পাওয়া যায়। */
  keywords: string;
}

export const TOOLS: ToolEntry[] = [
  {
    title: "CGPA ক্যালকুলেটর",
    desc: "ডিপ্লোমার সিজিপিএ হিসাব করো",
    href: "/cgpa-calculator",
    keywords:
      "cgpa সিজিপিএ জিপিএ gpa calculator ক্যালকুলেটর ডিপ্লোমা diploma bteb result রেজাল্ট",
  },
  {
    title: "CV Maker",
    desc: "চাকরির জন্য সুন্দর সিভি বানাও",
    href: "/cv-maker",
    keywords: "cv maker সিভি resume রেজুমে বায়োডাটা biodata চাকরি job",
  },
  {
    title: "রেজাল্ট চেকার",
    desc: "SSC, HSC, ডিপ্লোমা ও NU রেজাল্ট দেখো",
    href: "/result",
    keywords:
      "result রেজাল্ট ssc hsc diploma bteb nu checker চেকার পরীক্ষা marksheet মার্কশিট",
  },
  {
    title: "চাকরির বিজ্ঞপ্তি",
    desc: "সরকারি ও বেসরকারি চাকরির বিজ্ঞপ্তি",
    href: "/jobs",
    keywords:
      "job jobs চাকরি circular বিজ্ঞপ্তি bdjobs সরকারি বেসরকারি bank ব্যাংক নিয়োগ",
  },
  {
    title: "স্কলারশিপ",
    desc: "দেশি ও বিদেশি স্কলারশিপ",
    href: "/scholarships",
    keywords:
      "scholarship স্কলারশিপ stipend উপবৃত্তি chevening mext daad erasmus pmeat বিদেশি",
  },
  {
    title: "জব পরীক্ষা",
    desc: "BCS, ব্যাংকসহ চাকরি পরীক্ষার মডেল টেস্ট",
    href: "/job-exam",
    keywords:
      "exam পরীক্ষা bcs bank ব্যাংক mcq model test মডেল টেস্ট প্রস্তুতি job চাকরি ntrca primary প্রাইমারি",
  },
  {
    title: "রুটিন মেকার",
    desc: "পড়াশোনার রুটিন বানাও",
    href: "/routine",
    keywords:
      "routine রুটিন timetable সময়সূচি class ক্লাস study পড়াশোনা planner প্ল্যানার",
  },
  {
    title: "ফ্রি কোর্স",
    desc: "Harvard, Google-সহ ফ্রি অনলাইন কোর্স",
    href: "/courses",
    keywords:
      "course courses কোর্স free ফ্রি class central coursera harvard google python পাইথন english ইংরেজি",
  },
];

export interface GroupedResults {
  tools: SearchHit[];
  jobs: SearchHit[];
  scholarships: SearchHit[];
  courses: SearchHit[];
  books: SearchHit[];
}

/** site-data-র কোনো ফিল্ড string, { html } অবজেক্ট বা null — যাই হোক,
 *  খোঁজার মতো সাধারণ টেক্সট বের করে দেয়। */
function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "html" in value) {
    const html = (value as { html: unknown }).html;
    if (typeof html === "string") return html.replace(/<[^>]*>/g, " ");
  }
  return "";
}

function matches(query: string, ...parts: unknown[]): boolean {
  return parts
    .map((p) => textOf(p))
    .join(" ")
    .toLowerCase()
    .includes(query);
}

/** বাংলা/ইংরেজি — যেকোনো ভাষায় লেখা খোঁজা শব্দ title, org, desc
 *  আর `search` ফিল্ডের সাথে case-insensitive ভাবে মেলানো হয়। */
export function searchSite(rawQuery: string): GroupedResults {
  const empty: GroupedResults = {
    tools: [],
    jobs: [],
    scholarships: [],
    courses: [],
    books: [],
  };
  const q = rawQuery.trim().toLowerCase();
  if (!q) return empty;

  const tools: SearchHit[] = TOOLS.filter((t) =>
    matches(q, t.title, t.desc, t.keywords)
  ).map((t) => ({
    kind: "tool" as const,
    title: t.title,
    meta: t.desc,
    href: t.href,
    external: false,
  }));

  const jobHits: SearchHit[] = jobs
    .filter((j) => matches(q, j.title, j.org, j.desc))
    .map((j) => ({
      kind: "job" as const,
      title: j.title ?? j.bookmark?.title ?? "চাকরি",
      meta: j.org ?? "চাকরি",
      href: j.links?.[0]?.href ?? j.bookmark?.url ?? "/jobs",
      external: Boolean(j.links?.[0]?.href ?? j.bookmark?.url),
    }));

  const domestic = scholarships
    .filter((s) => matches(q, s.title, s.name, s.place, s.org, s.desc))
    .map((s) => ({
      kind: "scholarship" as const,
      title: s.title ?? s.name ?? "স্কলারশিপ",
      meta: s.org ?? "স্কলারশিপ",
      href: s.links?.[0]?.href ?? s.url ?? "/scholarships",
      external: Boolean(s.links?.[0]?.href ?? s.url),
    }));

  const foreign = foreignScholarships
    .filter((s) => matches(q, s.name, s.place, s.org, s.desc))
    .map((s) => ({
      kind: "scholarship" as const,
      // বিদেশি স্কলারশিপের নাম `name` ফিল্ডে থাকে, `title`-এ নয়।
      title: s.name ?? s.title ?? "স্কলারশিপ",
      meta: s.place
        ? `বিদেশি স্কলারশিপ · ${s.place}`
        : "বিদেশি স্কলারশিপ",
      href: s.url ?? "/scholarships",
      external: Boolean(s.url),
    }));

  const courseHits: SearchHit[] = courses
    .filter((c) => matches(q, c.title, c.org, c.desc, c.search))
    .map((c) => ({
      kind: "course" as const,
      title: c.title,
      meta: c.org ?? "ফ্রি কোর্স",
      href: c.url,
      external: true,
    }));

  const bookHits: SearchHit[] = books
    .filter((b) => matches(q, b.title, b.search, b.desc, b.meta))
    .map((b) => ({
      kind: "book" as const,
      title: b.title,
      meta: b.meta ?? "বই",
      href: b.url,
      external: true,
    }));

  return {
    tools,
    jobs: jobHits,
    scholarships: [...domestic, ...foreign],
    courses: courseHits,
    books: bookHits,
  };
}

/** লাইভ ড্রপডাউনের জন্য: টুল → চাকরি → স্কলারশিপ → কোর্স → বই,
 *  এই অগ্রাধিকারে সর্বোচ্চ `limit`টি ফলাফল। */
export function flatSearchResults(
  rawQuery: string,
  limit = 8
): SearchHit[] {
  const g = searchSite(rawQuery);
  return [...g.tools, ...g.jobs, ...g.scholarships, ...g.courses, ...g.books].slice(
    0,
    limit
  );
}

// ---------------------------------------------------------------------------
// Header-এর সার্চ বাক্স — ডেস্কটপ আর মোবাইলে একই কম্পোনেন্ট দুই জায়গায় বসে।
// ---------------------------------------------------------------------------

function SearchBox({ id }: { id: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // টাইপ করার ~200ms পর খোঁজা চালাও (প্রতিটা অক্ষরে নয়)।
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value.trim()), 200);
    return () => clearTimeout(t);
  }, [value]);

  const results = useMemo(
    () => (debounced ? flatSearchResults(debounced, 8) : []),
    [debounced]
  );

  // বাইরে ক্লিক করলে ড্রপডাউন বন্ধ করো।
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open ]);

  const goSearch = (query: string) => {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    inputRef.current?.blur();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const openHit = (hit: SearchHit) => {
    setOpen(false);
    if (hit.external) {
      window.open(hit.href, "_blank", "noopener,noreferrer");
    } else {
      router.push(hit.href);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length > 0) {
        setOpen(true);
        setActive((a) => (a + 1) % results.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length > 0) {
        setOpen(true);
        setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const hit = active >= 0 ? results[active] : undefined;
      if (hit) openHit(hit);
      else goSearch(value);
    }
  };

  const itemClass = (i: number) =>
    `flex items-start gap-2.5 px-4 py-3 text-left ${
      i === active ? "bg-accent/10" : "hover:bg-accent/10"
    }`;

  const itemInner = (hit: SearchHit) => (
    <>
      <span className="mt-0.5 shrink-0 rounded-full bg-accent/10 px-2.5 py-0.5 text-[12px] font-bold text-accent">
        {KIND_LABEL[hit.kind]}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold text-ink">
          {hit.title}
        </span>
        <span className="block truncate text-[13px] text-muted">
          {hit.meta}
        </span>
      </span>
    </>
  );

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          goSearch(value);
        }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute z-10 left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="16.5" y1="16.5" x2="21" y2="21" />
        </svg>
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={value}
          autoComplete="off"
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            if (value.trim()) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="খুঁজুন — চাকরি, স্কলারশিপ, CGPA…"
          aria-label="সাইটে খুঁজুন"
          aria-controls={`${id}-listbox`}
          className="w-full rounded-full border border-white/70 bg-white/80 py-2.5 pl-10 pr-9 text-[15px] font-medium text-ink shadow-[0_6px_18px_rgba(23,59,112,0.08)] outline-none backdrop-blur placeholder:text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
        {value && (
          <button
            type="button"
            aria-label="খোঁজা মুছে ফেলো"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-1 text-[15px] leading-none text-muted hover:text-ink"
          >
            ✕
          </button>
        )}
      </form>

      {open && debounced.length > 0 && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          style={{ animation: "dropdown-in 160ms ease-out" }}
          className="glass absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl"
        >
          {results.length === 0 ? (
            <button
              type="button"
              onClick={() => goSearch(value)}
              className="block w-full px-4 py-3 text-left text-[14.5px] text-muted hover:bg-accent/10"
            >
              “{debounced}” দিয়ে কিছু পাওয়া যায়নি — সব ফলাফল দেখতে এখানে
              চাপ দাও
            </button>
          ) : (
            <>
              <ul>
                {results.map((hit, i) =>
                  hit.external ? (
                    <li key={`${hit.kind}-${hit.href}`} role="option" aria-selected={i === active}>
                      <a
                        href={hit.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpen(false)}
                        className={itemClass(i)}
                      >
                        {itemInner(hit)}
                      </a>
                    </li>
                  ) : (
                    <li key={`${hit.kind}-${hit.href}`} role="option" aria-selected={i === active}>
                      <Link
                        href={hit.href}
                        onClick={() => setOpen(false)}
                        className={itemClass(i)}
                      >
                        {itemInner(hit)}
                      </Link>
                    </li>
                  )
                )}
              </ul>
              <button
                type="button"
                onClick={() => goSearch(value)}
                className="block w-full border-t border-white/60 bg-white/50 px-4 py-2.5 text-left text-[14px] font-bold text-accent hover:bg-white/70"
              >
                “{debounced}”-এর সব ফলাফল দেখো →
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------

const NAV = [
  { label: "হোম", href: "/" },
  { label: "সিজিপিএ", href: "/cgpa-calculator" },
  { label: "চাকরি", href: "/jobs" },
  { label: "স্কলারশিপ", href: "/scholarships" },
  { label: "রেজাল্ট", href: "/result" },
  { label: "পরীক্ষা", href: "/job-exam" },
];

// মোবাইল/ছোট ল্যাপটপের মেনুতে বাকি সব পাতা।
const MORE = [
  { label: "CV Maker", href: "/cv-maker" },
  { label: "CV Analyzer", href: "/cv-analyzer" },
  { label: "ভর্তি তথ্য", href: "/admission" },
  { label: "রুটিন", href: "/routine" },
  { label: "ফ্রি কোর্স", href: "/courses" },
  { label: "বই", href: "/books" },
  { label: "মক টেস্ট", href: "/mock-test" },
  { label: "স্কলারশিপ অ্যালার্ট", href: "/scholarship-alerts" },
  { label: "যোগাযোগ", href: "/contact" },
  { label: "About", href: "/about" },
];

export default function Header() {
  const path = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  // কোন পাতায় মেনু খোলা হয়েছিল — পাতা বদলালে নিজে থেকেই বন্ধ।
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const menu = menuAt === path;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMenuAt(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const isOn = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 print:hidden ${
        scrolled || menu ? "border-b border-white/70 bg-[#e6e9f8]/90 shadow-[0_8px_24px_rgba(23,59,112,0.08)] backdrop-blur-lg" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto max-w-[1180px] px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 font-display text-[18px] font-extrabold sm:text-xl"
          >
            <span className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-navy text-[19px] text-white">
              S
            </span>
            Student Tools
          </Link>
          <nav className="hidden gap-1 text-[15.5px] font-semibold lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isOn(item.href) ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 transition-colors ${isOn(item.href) ? "bg-white/85 text-navy shadow-sm" : "text-[#2a3352] hover:bg-white/60"}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden min-w-0 max-w-[260px] flex-1 md:block">
            <SearchBox id="site-search-desktop" />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={signedIn ? "/account" : "/login"}
              className="inline-block rounded-full bg-navy px-4 py-2.5 text-[14.5px] font-bold text-white sm:px-5"
            >
              {signedIn ? "অ্যাকাউন্ট" : "লগইন"}
            </Link>
            <button
              type="button"
              onClick={() => setMenuAt(menu ? null : path)}
              aria-expanded={menu}
              aria-controls="site-menu"
              aria-label={menu ? "মেনু বন্ধ করো" : "সব মেনু খোলো"}
              className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-navy/15 bg-white/80 text-navy"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" aria-hidden="true">
                <path d={menu ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
              </svg>
            </button>
          </div>
        </div>
        <div className="mt-3 md:hidden">
          <SearchBox id="site-search-mobile" />
        </div>
        {menu && (
          <nav id="site-menu" aria-label="সব পাতা" className="menu-in mt-3 max-h-[60vh] overflow-y-auto rounded-2xl bg-white/90 p-3 shadow-lg">
            <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4">
              {[...NAV, ...MORE].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuAt(null)}
                    className={`block rounded-xl px-3 py-3 text-[15px] font-semibold ${isOn(item.href) ? "bg-accent/10 text-accent" : "text-navy hover:bg-navy/5"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-center border-t border-navy/10 pt-3">
              <SocialIcons size={36} />
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
