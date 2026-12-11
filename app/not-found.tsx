import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-[84px] font-extrabold leading-none text-navy">404</p>
      <h1 className="mt-3 text-[26px] font-bold">পাতাটা পাওয়া যায়নি</h1>
      <p className="mt-2 text-muted">লিংকটা ভুল হতে পারে, অথবা পাতাটা সরানো হয়েছে।</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-navy px-7 py-3 font-bold text-white">
        হোমে ফিরে যাও
      </Link>
    </div>
  );
}
