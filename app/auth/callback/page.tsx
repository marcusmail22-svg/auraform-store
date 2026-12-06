
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage("Verification failed. Please try signing in again.");
        return;
      }

      if (data.session) {
        setMessage("Verification successful. Redirecting...");
        router.replace("/");
        return;
      }

      setMessage(
        "Your verification link may have expired. Please try signing in again."
      );
    }

    verifySession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session && active) {
          setMessage("Verification successful. Redirecting...");
          router.replace("/");
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <main className="min-h-screen bg-[#09090B] text-white flex items-center justify-center px-5">
      <div className="text-center max-w-md">
        <h1 className="text-2xl tracking-[0.2em] font-semibold mb-5">
          AURAFORM
        </h1>
        <p className="text-zinc-400">{message}</p>
      </div>
    </main>
  );
}
