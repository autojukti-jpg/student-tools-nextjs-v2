"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "হোম", icon: "M3 11.5 12 4l9 7.5M6 10v10h12V10" },
  { href: "/jobs", label: "চাকরি", icon: "M4 8h16v11H4zM9 8V5h6v3M4 13h16" },
  { href: "/scholarships", label: "বৃত্তি", icon: "M12 4 2 9l10 5 10-5zM6 12v5c3 3 9 3 12 0v-5" },
  { href: "/result", label: "রেজাল্ট", icon: "M6 3h9l4 4v14H6zM9 13l2 2 4-4" },
  { href: "/cv-maker", label: "CV", icon: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3" },
];

/** মোবাইলে বুড়ো আঙুলের নাগালে প্রধান পাতাগুলো। */
export default function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="প্রধান মেনু"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-[520px] grid-cols-5">
        {ITEMS.map((it) => {
          const on = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`flex h-[62px] flex-col items-center justify-center gap-0.5 text-[12.5px] font-semibold ${on ? "text-accent" : "text-muted"}`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${on ? "bg-accent/12" : ""}`}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={it.icon} />
                  </svg>
                </span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
