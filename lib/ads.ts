// বিজ্ঞাপনের সেটিং। .env.local-এ বসাও (README / PROJECT_GUIDE দেখো):
//   NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
//   NEXT_PUBLIC_AD_SLOT_MIDDLE=...  _BOTTOM=...
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";

export const AD_SLOTS = {
  middle: process.env.NEXT_PUBLIC_AD_SLOT_MIDDLE ?? "",
  bottom: process.env.NEXT_PUBLIC_AD_SLOT_BOTTOM ?? "",
} as const;

export type AdPlace = keyof typeof AD_SLOTS;

export const ADS_ENABLED = ADSENSE_CLIENT !== "";

/** বিজ্ঞাপন ছাড়া জায়গাগুলো শুধু `npm run dev`-এ দাগ দিয়ে দেখানো হয়। */
export const SHOW_AD_PREVIEW = !ADS_ENABLED && process.env.NODE_ENV === "development";

/** লগইন, অ্যাকাউন্ট, অ্যাডমিন আর পরীক্ষার পাতায় বিজ্ঞাপন নয়। */
export const NO_AD_PATHS = ["/login", "/account", "/admin", "/job-exam", "/mock-test"];
