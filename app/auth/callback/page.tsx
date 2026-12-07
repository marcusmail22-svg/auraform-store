
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your account...");

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const next = params.get("next");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!active) return;

        if (error) {
          setMessage(
            "Verification failed. Please request a new link and try again."
          );
          return;
        }

        if (next === "/reset-password") {
          setMessage("Verification successful. Redirecting...");
          router.replace("/reset-password");
          return;
        }

        setMessage("Verification successful. Redirecting...");
        router.replace("/");
        return;
      }

      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setMessage(
          "This link may have expired. Please request a new link."
        );
        return;
      }

      if (next === "/reset-password") {
        router.replace("/reset-password");
        return;
      }

      router.replace("/");
    }

    handleCallback();

    return () => {
      active = false;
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
