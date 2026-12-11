# Student Tools — প্রজেক্ট গাইড (মানুষ ও AI সহকারী দুজনের জন্য)

সর্বশেষ আপডেট: ২০২৬-১২-১১

## ১. নিজের কম্পিউটারে চালানো (local server)
1. https://nodejs.org থেকে Node.js (LTS, ২০.৯ বা নতুন) install করো।
2. zip খুলে Windows-এ `start-local.bat` ডাবল-ক্লিক করো (Mac/Linux: `sh start-local.sh`)।
3. ব্রাউজারে: http://localhost:3000/student-tools-nextjs/
4. মোবাইলে দেখতে: ফোন ও ল্যাপটপ একই Wi-Fi-তে রেখে `http://<ল্যাপটপের-IP>:3000/student-tools-nextjs/`।
   dev mode-এ ফোন থেকে বাটন কাজ না করলে `next.config.ts`-এ `allowedDevOrigins: ["<ল্যাপটপের-IP>"]` যোগ করো।

## ২. কোন ফাইল কোথায়
| কাজ | ফাইল |
|---|---|
| পাতাগুলো | `app/<পাতার নাম>/page.tsx` |
| header, মেনু, সার্চ | `components/Header.tsx` |
| মোবাইলের নিচের মেনু | `components/BottomNav.tsx` |
| হোমের ডেডলাইন বোর্ড | `components/DeadlineBoard.tsx` |
| রং, animation | `app/globals.css`, `components/ScrollReveal.tsx` |
| AI চ্যাট | `components/AiChat.tsx` |
| MCQ পরীক্ষা | `components/ExamRunner.tsx`, `public/exam-data.json` |
| basePath, অ্যাডমিন ইমেইল | `lib/config.ts` |
| বিজ্ঞাপন | `lib/ads.ts`, `components/AdSlot.tsx` |
| ডাটাবেস সুরক্ষা | `supabase/security-rls.sql` |
| অফলাইন তথ্য (backup) | `lib/site-data.ts` |

## ৩. এই দফায় যা ঠিক হলো
**Bug**
- চাকরি, স্কলারশিপ ও অ্যালার্ট পাতা `content_items`-এর একক-আইটেম row পড়ত না, তাই সবসময় পুরনো তথ্য দেখাত।
- লম্বা অংশ স্ক্রল-animation-এ অদৃশ্য থেকে যেতে পারত।
- ছোট স্ক্রিনে কোনো মেনু ছিল না।
- পরীক্ষার timer ট্যাব বদলালে/ফোন লক করলে পিছিয়ে পড়ত।
- Google লগইনের ফেরত-লিংকে basePath ছিল না।
- CV জমা সবসময় `user_id: null` যেত, তাই "আমার অ্যাকাউন্ট"-এ দেখাত না।
- হোমের সার্চ বাক্সে Enter/"খুঁজো" কাজ করত না।
- লিংক ছাড়া সার্চ-ফলাফল ভুল ঠিকানায় (basePath ছাড়া) খুলত।
- স্কলারশিপ সাইনআপ ব্যর্থ হলেও বলত পরে জানানো হবে।
- পুরনো তারিখের হিসাব থেকে static পাতায় hydration error।

**সুরক্ষা**
- `/admin` পাতাগুলো এখন শুধু অ্যাডমিন লগইনে খোলে (আগে সবার জন্য খোলা ছিল)।
- `supabase/security-rls.sql` — ডাটাবেসের আসল তালা (**নিজে চালাতে হবে**)।
- CSP ও referrer meta, বাইরের লিংক যাচাই, নতুন অ্যাকাউন্টে ৮ অক্ষরের পাসওয়ার্ড (UI-তে)।

**ডিজাইন**
- মোবাইলে নিচের মেনু ও হামবার্গার মেনু, sticky header, ডেডলাইন বোর্ড, হালকা animation,
  404 পাতা, কীবোর্ড focus, reduced-motion সমর্থন। ফন্ট এখন নিজের সার্ভার থেকে।

## ৪. বিজ্ঞাপন
- জায়গা: হোমের মাঝে, চাকরি/স্কলারশিপ পাতার মাঝে (middle), আর প্রতিটি পাতার নিচে (bottom)।
- লগইন, অ্যাকাউন্ট, অ্যাডমিন ও পরীক্ষার পাতায় বিজ্ঞাপন নেই।
- `npm run dev`-এ দাগ-দেওয়া বাক্স দেখা যায়; আসল সাইটে ID না বসানো পর্যন্ত কিছুই দেখায় না।
- চালু করতে: AdSense অনুমোদন নাও (নিজের ডোমেইন লাগবে) → `.env.example` কপি করে `.env.local` বানাও →
  ID বসাও → আবার build করো → ডোমেইনের root-এ `ads.txt` রাখো (`public/ads.txt`, root ডোমেইনে হলে)।
- GitHub Actions দিয়ে deploy করলে এই মানগুলো workflow-এর build ধাপে `env:` হিসেবে দিতে হবে।
- নিজের বিজ্ঞাপনে কখনো নিজে ক্লিক করো না।

## ৫. এখনো বাকি / সীমাবদ্ধতা
- **RLS SQL না চালানো পর্যন্ত** ডাটাবেস আগের মতোই থাকবে।
- n8n webhook-এর URL ব্রাউজারের কোডে দেখা যায় (static export-এ লুকানো যায় না)। n8n-এ rate limit দাও,
  অথবা Vercel-এ গিয়ে server route বানাও।
- "ইমেইল confirm", পাসওয়ার্ডের ন্যূনতম দৈর্ঘ্য, CAPTCHA — Supabase Dashboard-এ চালু করতে হবে।
- CSP-তে `'unsafe-inline'` আছে (Next.js static export-এর জন্য)।
- রেজাল্ট, CV, AI চ্যাটের বাইরের সার্ভার এই দফায় পরীক্ষা করা হয়নি।

## ৬. AI সহকারীর জন্য নিয়ম
- আগে `AGENTS.md` পড়ো (Next.js 16-এর নিয়ম আলাদা হতে পারে)।
- `public/`-এর ফাইল সবসময় `asset()` দিয়ে নাও।
- তথ্য, দাম, রিভিউ বা ফলাফল বানিয়ে লিখবে না।
- ব্যবহারকারীর দেখা লেখায় n8n বা অন্য backend টুলের নাম থাকবে না।
- রোল/রেজিস্ট্রেশন নম্বর কখনো log বা সংরক্ষণ করবে না।
- বদলের পরে `npx tsc --noEmit` ও `npm run build` চালাও।
