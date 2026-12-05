
"use client";

import { useEffect, useState } from "react";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import {
  Download,
  Lock,
  Sparkles,
  Check,
  LogIn,
  LogOut,
  Shield,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

interface Collection {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  category: string;
  resolution: string;
  preview_url: string;
  vault_path: string;
  is_free: boolean;
}

const CATEGORIES = [
  "All",
  "Obsidian",
  "Architectural",
  "Atmospheric",
  "Abstract",
];

export default function HomePage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [user, setUser] = useState<any>(null);
  const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [authEmail, setAuthEmail] = useState("");
  const [authSent, setAuthSent] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);

        if (session?.user) {
          fetchPurchases(session.user.id);
        } else {
          setPurchasedIds([]);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchData() {
    setLoading(true);

    const { data: sessionData } = await supabase.auth.getSession();
    const currentUser = sessionData.session?.user ?? null;

    setUser(currentUser);

    const { data: items, error } = await supabase
      .from("collections")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Collections loading error:", error.message);
    }

    if (items) setCollections(items);

    if (currentUser) {
      await fetchPurchases(currentUser.id);
    }

    setLoading(false);
  }

  async function fetchPurchases(userId: string) {
    const { data } = await supabase
      .from("purchases")
      .select("collection_id")
      .eq("user_id", userId);

    if (data) {
      setPurchasedIds(data.map((p) => p.collection_id));
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!authEmail) return;

    const { error } = await supabase.auth.signInWithOtp({
      email: authEmail,
      options: {
        emailRedirectTo: window.location.origin,
      },
    });

    if (!error) {
      setAuthSent(true);
    } else {
      alert(error.message);
    }
  }

  async function handleDownload(item: Collection) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    setDownloadingId(item.id);

    // Mövcud yükləmə mexanizmi saxlanılıb.
    const { data, error } = await supabase.storage
      .from("vault-4k")
      .createSignedUrl(item.vault_path, 60);

    setDownloadingId(null);

    if (error || !data?.signedUrl) {
      alert(
        "Access restricted. Ensure this edition is unlocked for your account."
      );
      return;
    }

    window.open(data.signedUrl, "_blank");
  }

  const filtered =
    selectedCategory === "All"
      ? collections
      : collections.filter(
          (c) =>
            c.category?.toLowerCase() === selectedCategory.toLowerCase()
        );

  const isAdmin = user?.email === ADMIN_EMAIL;
  const heroItems = collections.slice(0, 2);

  return (
    <div
      className="min-h-screen flex flex-col text-white"
      style={{ backgroundColor: "#4D1821" }}
    >
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#A8757D]/25 bg-[#3A1119]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-5 h-[76px] flex items-center justify-between">
          <Link href="/" className="flex items-center shrink-0">
            <img
              src="/Polish_20261130_184435768.jpg"
              alt="AURAFORM"
              className="h-10 w-auto object-contain"
            />
          </Link>

          <nav className="hidden sm:flex items-center gap-8">
            <Link
              href="#editions"
              className="text-xs tracking-wider text-[#E8D8DA] hover:text-white transition"
            >
              Editions
            </Link>

            <Link
              href="#categories"
              className="text-xs tracking-wider text-[#E8D8DA] hover:text-white transition"
            >
              Categories
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-full bg-white text-[#4D1821] font-semibold hover:bg-[#F0E5E6] transition"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vault Studio</span>
              </Link>
            )}

            {user ? (
              <button
                onClick={() => supabase.auth.signOut()}
                className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-full border border-[#A8757D]/50 text-[#F0E5E6] hover:bg-white/10 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-[#A8757D]/50 text-white hover:bg-white/10 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Vault Access
              </button>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#A8757D]/25">
        <div className="max-w-7xl mx-auto px-5 pt-16 pb-20 sm:pt-24 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="max-w-xl">
              <div className="flex items-center gap-3 mb-7">
                <span className="w-8 h-px bg-[#D7ADB3]" />
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#D9B9BE]">
                  AURAFORM / Visual Editions
                </p>
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-[68px] font-light tracking-tight leading-[1.08]">
                Architectural
                <br />
                <span className="font-semibold">4K Editions</span>
                <br />
                <span className="text-[#D9B9BE]">for Modern Screens.</span>
              </h1>

              <p className="mt-7 text-sm sm:text-base leading-7 text-[#E0C9CC] max-w-md">
                Carefully selected visual editions, crafted for modern
                displays and delivered in uncompromised 4K resolution.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="#editions"
                  className="group inline-flex items-center gap-3 bg-white text-[#4D1821] px-6 py-3.5 rounded-full text-xs font-semibold tracking-wide hover:bg-[#F0E5E6] transition"
                >
                  Explore Editions
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </Link>

                <span className="text-[10px] uppercase tracking-[0.2em] text-[#D9B9BE]">
                  3840 × 2160 / UHD
                </span>
              </div>

              <div className="mt-14 flex items-center gap-5 text-[#D9B9BE]">
                <div>
                  <p className="text-2xl font-light text-white">4K</p>
                  <p className="text-[9px] uppercase tracking-[0.2em] mt-1">
                    Resolution
                  </p>
                </div>

                <span className="h-9 w-px bg-[#A8757D]/50" />

                <div>
                  <p className="text-2xl font-light text-white">OLED</p>
                  <p className="text-[9px] uppercase tracking-[0.2em] mt-1">
                    Display ready
                  </p>
                </div>

                <span className="h-9 w-px bg-[#A8757D]/50" />

                <div>
                  <p className="text-2xl font-light text-white">Digital</p>
                  <p className="text-[9px] uppercase tracking-[0.2em] mt-1">
                    Editions
                  </p>
                </div>
              </div>
            </div>

            {/* HERO PRODUCT PREVIEWS */}
            <div className="relative max-w-xl w-full mx-auto">
              <div className="absolute inset-8 bg-[#8E4653]/20 blur-3xl rounded-full" />

              {heroItems.length > 0 ? (
                <div className="relative grid grid-cols-2 gap-4 items-center">
                  {heroItems.map((item, index) => (
                    <Link
                      key={item.id}
                      href={`/collections/${item.slug}`}
                      className={`relative block overflow-hidden rounded-2xl border border-[#C18B93]/30 bg-[#38121A] shadow-2xl ${
                        index === 1 ? "mt-12" : "mb-12"
                      }`}
                    >
                      <div className="aspect-[4/5] overflow-hidden">
                        <img
                          src={item.preview_url}
                          alt={item.title}
                          className="w-full h-full object-cover hover:scale-[1.04] transition duration-700"
                        />
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                        <p className="text-[9px] uppercase tracking-[0.2em] text-white/70">
                          {item.category}
                        </p>
                        <p className="text-sm font-medium text-white mt-1">
                          {item.title}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="relative aspect-[5/4] rounded-2xl border border-[#A8757D]/40 bg-[#3A1119] flex flex-col items-center justify-center text-center p-8">
                  <Sparkles className="w-8 h-8 text-[#D9B9BE] mb-4" />
                  <p className="text-sm tracking-widest uppercase text-white">
                    AURAFORM
                  </p>
                  <p className="text-xs text-[#D9B9BE] mt-2">
                    Visual Editions
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* EDITIONS */}
      <main
        id="editions"
        className="max-w-7xl mx-auto px-5 pt-16 pb-24 flex-1 w-full scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-9">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#D9B9BE] mb-3">
              The Collection
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-white">
              Editions<span className="text-[#D9B9BE]">.</span>
            </h2>
          </div>

          <p className="text-xs text-[#D9B9BE] max-w-xs leading-6">
            A curated collection of visual works for your digital space.
          </p>
        </div>

        {/* CATEGORY FILTER */}
        <div
          id="categories"
          className="flex flex-wrap items-center gap-2 mb-10 scroll-mt-28"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-[11px] tracking-wide transition border ${
                selectedCategory === cat
                  ? "bg-white text-[#4D1821] border-white font-semibold"
                  : "bg-[#3A1119]/60 text-[#E0C9CC] border-[#A8757D]/35 hover:border-[#D9B9BE] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* PRODUCT GRID */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="aspect-[4/5] rounded-2xl bg-[#3A1119] border border-[#A8757D]/20 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-[#A8757D]/40 rounded-2xl bg-[#3A1119]/30">
            <Sparkles className="w-7 h-7 text-[#D9B9BE] mx-auto mb-4" />
            <p className="text-sm text-white">
              No editions published in this category yet.
            </p>
            <p className="text-xs text-[#D9B9BE] mt-2">
              New visual editions will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const unlocked =
                item.is_free ||
                isAdmin ||
                purchasedIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="group rounded-2xl bg-[#3A1119] border border-[#A8757D]/30 overflow-hidden flex flex-col hover:border-[#D9B9BE]/70 hover:-translate-y-1 transition duration-300"
                >
                  {/* CLICKABLE PRODUCT IMAGE */}
                  <Link
                    href={`/collections/${item.slug}`}
                    className="relative block aspect-[4/5] w-full bg-[#2B0D14] overflow-hidden"
                  >
                    <img
                      src={item.preview_url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-700"
                    />

                    <span className="absolute top-4 left-4 text-[9px] uppercase tracking-[0.18em] px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20">
                      {item.resolution || "4K UHD"}
                    </span>

                    <span className="absolute bottom-4 right-4 rounded-full bg-white text-[#4D1821] px-4 py-2 text-[10px] font-semibold">
                      View Edition ↗
                    </span>
                  </Link>

                  <div className="p-5 flex flex-col gap-4 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.2em] text-[#D9B9BE] mb-2">
                          {item.category || "Edition"}
                        </p>

                        {/* CLICKABLE PRODUCT TITLE */}
                        <Link
                          href={`/collections/${item.slug}`}
                          className="text-base font-medium text-white truncate block hover:text-[#D9B9BE] transition"
                        >
                          {item.title}
                        </Link>

                        <p className="text-[10px] text-[#C9A6AC] mt-2 tracking-wide">
                          {item.resolution || "4K UHD"}
                        </p>
                      </div>

                      <span className="shrink-0 text-sm font-semibold text-white">
                        {item.is_free
                          ? "FREE"
                          : `$${Number(item.price).toFixed(2)}`}
                      </span>
                    </div>

                    {unlocked ? (
                      <button
                        onClick={() => handleDownload(item)}
                        disabled={downloadingId === item.id}
                        className="w-full py-3 rounded-xl bg-white text-[#4D1821] text-xs font-semibold tracking-wide flex items-center justify-center gap-2 hover:bg-[#F0E5E6] transition disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === item.id
                          ? "Preparing download..."
                          : "Download 4K Original"}
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAuthModal(true)}
                        className="w-full py-3 rounded-xl bg-[#521D27] border border-[#A8757D]/50 text-white text-xs font-medium tracking-wide flex items-center justify-center gap-2 hover:bg-[#61232F] transition"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Unlock Full 4K Edition
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* AUTH MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#3A1119] border border-[#A8757D]/40 p-6 shadow-2xl">
            <h3 className="text-lg font-medium text-white">
              Vault Sign In
            </h3>

            <p className="text-xs text-[#D9B9BE] mt-2 leading-5">
              Enter your email to receive an instant magic sign-in link.
            </p>

            {authSent ? (
              <div className="mt-5 p-4 rounded-xl bg-[#4D1821] border border-[#A8757D]/40 flex items-center gap-2.5 text-xs text-[#F0D8DC]">
                <Check className="w-4 h-4 shrink-0" />
                Magic link sent! Check your inbox to unlock your vault.
              </div>
            ) : (
              <form onSubmit={handleMagicLink} className="mt-5 space-y-3">
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#270B11] border border-[#A8757D]/40 text-sm text-white placeholder:text-[#A8757D] focus:outline-none focus:border-[#E0C9CC]"
                />

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-white text-[#4D1821] text-xs font-semibold hover:bg-[#F0E5E6] transition"
                >
                  Send Magic Link
                </button>
              </form>
            )}

            <button
              onClick={() => {
                setShowAuthModal(false);
                setAuthSent(false);
              }}
              className="mt-5 w-full text-center text-xs text-[#C9A6AC] hover:text-white transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="border-t border-[#A8757D]/30 bg-[#3A1119]/60 py-9">
        <div className="max-w-7xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <img
            src="/Polish_20261130_184435768.jpg"
            alt="AURAFORM"
            className="h-8 w-auto object-contain opacity-80"
          />

          <p className="text-[10px] text-[#C9A6AC] tracking-wide text-center">
  © {new Date().getFullYear()} AURAFORM. All rights reserved.
</p>
</div>
</footer>
</div>
);
}
