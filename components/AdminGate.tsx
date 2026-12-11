"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ADMIN_EMAIL } from "@/lib/config";

/**
 * অ্যাডমিন পাতা শুধু অ্যাডমিন লগইন করলে দেখায়।
 * এটা শুধু UI-র দরজা — আসল তালা ডাটাবেসের RLS (supabase/security-rls.sql)।
 */
export default function AdminGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "no">("loading");

  useEffect(() => {
    const check = (email?: string) =>
      setState(email?.toLowerCase() === ADMIN_EMAIL ? "ok" : "no");
    supabase.auth.getUser().then(({ data }) => check(data.user?.email));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION") check(session?.user?.email);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (state === "ok") return <>{children}</>;
  return (
    <div className="glass mx-auto my-10 max-w-[480px] rounded-[20px] p-8 text-center">
      {state === "loading" ? (
        <p className="text-muted">যাচাই করা হচ্ছে…</p>
      ) : (
        <>
          <h1 className="text-[24px] font-bold">এই পাতা শুধু অ্যাডমিনের জন্য</h1>
          <p className="mt-2 text-[15px] text-muted">অ্যাডমিন ইমেইল দিয়ে লগইন করো।</p>
          <Link href="/login" className="mt-5 inline-block rounded-full bg-navy px-6 py-3 font-bold text-white">
            লগইন করো
          </Link>
        </>
      )}
    </div>
  );
}
