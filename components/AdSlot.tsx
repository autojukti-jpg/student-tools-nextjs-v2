"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  AD_SLOTS,
  ADSENSE_CLIENT,
  NO_AD_PATHS,
  SHOW_AD_PREVIEW,
  type AdPlace,
} from "@/lib/ads";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

function GoogleAd({ slot }: { slot: string }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    if (!ref.current || ref.current.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // ad blocker থাকলে সাইট যেমন আছে তেমনই চলবে
    }
  }, []);
  return (
    <ins
      ref={ref}
      className="adsbygoogle block"
      data-ad-client={ADSENSE_CLIENT}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}

/** বিজ্ঞাপনের জায়গা। উচ্চতা আগে থেকে ধরা থাকে, তাই বিজ্ঞাপন এলে পাতা লাফায় না। */
export default function AdSlot({ place }: { place: AdPlace }) {
  const path = usePathname();
  if (NO_AD_PATHS.some((p) => path.startsWith(p))) return null;
  const slot = AD_SLOTS[place];
  const live = Boolean(ADSENSE_CLIENT && slot);
  if (!live && !SHOW_AD_PREVIEW) return null;
  return (
    <aside aria-label="বিজ্ঞাপন" className="ad-slot my-8 print:hidden">
      <p className="mb-1 text-center text-[12px] text-muted">বিজ্ঞাপন</p>
      {live ? (
        <GoogleAd key={`${path}-${place}`} slot={slot} />
      ) : (
        <div className="flex h-full min-h-[inherit] items-center justify-center rounded-2xl border-2 border-dashed border-navy/25 bg-white/40 text-[13px] text-muted">
          বিজ্ঞাপনের জায়গা ({place})
        </div>
      )}
    </aside>
  );
}
