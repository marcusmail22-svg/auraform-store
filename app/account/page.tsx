
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import {
  User,
  Crown,
  CalendarDays,
  ShieldCheck,
  ArrowLeft,
  LogOut,
  RefreshCw,
} from "lucide-react";

interface Subscription {
  id: string;
  plan: string;
  billing_period: string;
  status: string;
  starts_at: string;
  ends_at: string;
}

interface AccountData {
  success: boolean;
  currentPlan: string;
  currentSubscription: Subscription | null;
  upcomingSubscriptions: Subscription[];
}

export default function AccountPage() {
  const [email, setEmail] = useState("");
  const [account, setAccount] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !data.session) {
        setAccount(null);
        setEmail("");
        setError("Please sign in to view your account.");
        return;
      }

      setEmail(data.session.user.email ?? "");

      const response = await fetch("/api/subscriptions/me", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load account information."
        );
      }

      setAccount(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();

    const { data: listener } =
      supabase.auth.onAuthStateChange(() => {
        loadAccount();
      });

    return () => listener.subscription.unsubscribe();
  }, [loadAccount]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  const current = account?.currentSubscription;

  return (
    <main
      className="min-h-screen text-white px-5 py-10 sm:py-16"
      style={{ backgroundColor: "#4D1821" }}
    >
      <div className="max-w-4xl mx-auto">

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-[#D9B9BE] hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Editions
        </Link>

        <div className="mt-10 mb-10">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#D9B9BE] mb-3">
            AURAFORM / Personal Space
          </p>

          <h1 className="text-3xl sm:text-5xl font-light tracking-tight">
            My Account<span className="text-[#D9B9BE]">.</span>
          </h1>

          <p className="text-sm text-[#E0C9CC] mt-4">
            Manage your account and subscription.
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-[#3A1119] border border-[#A8757D]/30 p-10 text-center">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#D9B9BE]" />
            <p className="text-xs text-[#D9B9BE] mt-4">
              Loading your account...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-[#3A1119] border border-[#A8757D]/30 p-8 text-center">
            <ShieldCheck className="w-7 h-7 mx-auto text-[#D9B9BE]" />
            <p className="text-sm text-white mt-4">{error}</p>

            <Link
              href="/login"
              className="inline-flex mt-6 px-6 py-3 rounded-full bg-white text-[#4D1821] text-xs font-semibold"
            >
              Sign In
            </Link>
          </div>
        ) : account ? (
          <>
            <section className="rounded-2xl bg-[#3A1119] border border-[#A8757D]/30 p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#521D27] flex items-center justify-center">
                  <User className="w-5 h-5 text-[#E0C9CC]" />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9B9BE]">
                    Account Email
                  </p>
                  <p className="text-sm text-white mt-1 break-all">
                    {email}
                  </p>
                </div>
              </div>
            </section>

            <section className="mt-6 rounded-2xl bg-[#3A1119] border border-[#A8757D]/30 p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9B9BE]">
                    Your Subscription
                  </p>

                  <h2 className="text-3xl font-light mt-3 capitalize">
                    {account.currentPlan}
                  </h2>
                </div>

                <div className="w-12 h-12 rounded-full bg-[#521D27] flex items-center justify-center">
                  <Crown className="w-6 h-6 text-[#E0C9CC]" />
                </div>
              </div>

              <div className="h-px bg-[#A8757D]/25 my-6" />

              {current ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-[#D9B9BE]">
                      Subscription Status
                    </p>
                    <p className="text-sm mt-2 capitalize text-white">
                      {current.status}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-[#D9B9BE]">
                      Billing Period
                    </p>
                    <p className="text-sm mt-2 capitalize text-white">
                      {current.billing_period}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-[#D9B9BE]">
                      Start Date
                    </p>
                    <p className="text-sm mt-2 text-white">
                      {formatDate(current.starts_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.15em] text-[#D9B9BE]">
                      Expiration Date
                    </p>
                    <p className="text-sm mt-2 text-white">
                      {formatDate(current.ends_at)}
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-[#E0C9CC]">
                    You are currently using the Free plan.
                  </p>
                  <p className="text-xs text-[#C9A6AC] mt-2">
                    Upgrade your plan to unlock additional benefits.
                  </p>
                </div>
              )}
            </section>

            {account.upcomingSubscriptions.length > 0 && (
              <section className="mt-6 rounded-2xl bg-[#3A1119] border border-[#A8757D]/30 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-5">
                  <CalendarDays className="w-5 h-5 text-[#D9B9BE]" />
                  <h2 className="text-sm font-medium">
                    Upcoming Subscriptions
                  </h2>
                </div>

                {account.upcomingSubscriptions.map((subscription) => (
                  <div
                    key={subscription.id}
                    className="py-4 border-t border-[#A8757D]/20"
                  >
                    <p className="text-lg capitalize">
                      {subscription.plan}
                    </p>
                    <p className="text-xs text-[#D9B9BE] mt-2">
                      Starts: {formatDate(subscription.starts_at)}
                    </p>
                    <p className="text-xs text-[#D9B9BE] mt-1">
                      Ends: {formatDate(subscription.ends_at)}
                    </p>
                  </div>
                ))}
              </section>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <button
                onClick={loadAccount}
                className="inline-flex items-center gap-2 text-xs text-[#E0C9CC] hover:text-white transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Account
              </button>

              <button
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#A8757D]/50 text-xs text-white hover:bg-white/10 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
                      
