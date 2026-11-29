"use client";

import { useEffect, useState } from "react";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import { Download, Lock, Sparkles, Check, LogIn, LogOut, Shield } from "lucide-react";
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

const CATEGORIES = ["All", "Obsidian", "Architectural", "Atmospheric", "Abstract"];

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
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchPurchases(session.user.id);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const currentUser = sessionData.session?.user ?? null;
    setUser(currentUser);

    const { data: items } = await supabase
      .from("collections")
      .select("*")
      .order("created_at", { ascending: false });

    if (items) setCollections(items);
    if (currentUser) await fetchPurchases(currentUser.id);
    setLoading(false);
  }

  async function fetchPurchases(userId: string) {
    const { data } = await supabase
      .from("purchases")
      .select("collection_id")
      .eq("user_id", userId);
    if (data) setPurchasedIds(data.map((p) => p.collection_id));
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!authEmail) return;
    const { error } = await supabase.auth.signInWithOtp({
      email: authEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    if (!error) setAuthSent(true);
    else alert(error.message);
  }

  async function handleDownload(item: Collection) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setDownloadingId(item.id);
    const { data, error } = await supabase.storage
      .from("vault-4k")
      .createSignedUrl(item.vault_path, 60);

    setDownloadingId(null);
    if (error || !data?.signedUrl) {
      alert("Access restricted. Ensure this edition is unlocked for your account.");
      return;
    }
    window.open(data.signedUrl, "_blank");
  }

  const filtered =
    selectedCategory === "All"
      ? collections
      : collections.filter((c) => c.category?.toLowerCase() === selectedCategory.toLowerCase());

  const isAdmin = user?.email === ADMIN_EMAIL;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-900 bg-[#09090B]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-white" />
            <span className="tracking-[0.28em] text-sm font-semibold uppercase text-white">
              AURAFORM
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-white text-black font-medium hover:bg-zinc-200 transition"
              >
                <Shield className="w-3.5 h-3.5" />
                Vault Studio
              </Link>
            )}

            {user ? (
              <button
                onClick={() => supabase.auth.signOut()}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-zinc-800 text-zinc-300 hover:border-zinc-600 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-full border border-zinc-800 text-zinc-200 hover:bg-zinc-900 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Vault Access
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 pt-16 pb-12 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-zinc-500 mb-4">
          4K Architectural &amp; OLED Visual Editions
        </p>
        <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-white max-w-2xl mx-auto leading-[1.15]">
          Precision surfaces engineered for modern displays.
        </h1>
        <p className="mt-4 text-sm text-zinc-400 max-w-lg mx-auto">
          Uncompressed 3840×2160 &amp; vertical mobile editions. Instant encrypted vault delivery.
        </p>

        {/* Category Filter */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs tracking-wide transition ${
                selectedCategory === cat
                  ? "bg-white text-black font-medium"
                  : "bg-zinc-900/80 text-zinc-400 border border-zinc-800/80 hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Grid */}
      <main className="max-w-6xl mx-auto px-5 pb-24 flex-1 w-full">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="aspect-[9/16] rounded-2xl bg-zinc-900/60 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-800 rounded-2xl">
            <Sparkles className="w-6 h-6 text-zinc-600 mx-auto mb-3" />
            <p className="text-sm text-zinc-400">No editions published in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const unlocked = item.is_free || isAdmin || purchasedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="group rounded-2xl bg-[#121216] border border-zinc-800/70 overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition"
                >
                  <div className="relative aspect-[9/14] bg-zinc-950 overflow-hidden">
                    <img
                      src={item.preview_url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                    />
                    <span className="absolute top-3 left-3 text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-zinc-300 border border-white/10">
                      {item.resolution || "4K UHD"}
                    </span>
                  </div>

                  <div className="p-5 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-widest text-zinc-500">
                          {item.category}
                        </p>
                        <h2 className="text-base font-medium text-white mt-0.5">{item.title}</h2>
                      </div>
                      <span className="text-sm font-semibold text-white">
                        {item.is_free ? "FREE" : `$${Number(item.price).toFixed(2)}`}
                      </span>
                    </div>

                    {unlocked ? (
                      <button
                        onClick={() => handleDownload(item)}
                        disabled={downloadingId === item.id}
                        className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold tracking-wide flex items-center justify-center gap-2 hover:bg-zinc-200 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === item.id ? "Decrypting..." : "Download 4K Original"}
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowAuthModal(true)}
                        className="w-full py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-medium tracking-wide flex items-center justify-center gap-2 hover:bg-zinc-800 transition"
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

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#121216] border border-zinc-800 p-6">
            <h3 className="text-lg font-medium text-white">Vault Sign In</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Enter your email to receive an instant magic sign-in link.
            </p>

            {authSent ? (
              <div className="mt-5 p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-2.5 text-xs text-emerald-400">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-600"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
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
              className="mt-4 w-full text-center text-xs text-zinc-500 hover:text-zinc-300"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} AURAFORM STUDIO. All visual editions protected.
      </footer>
    </div>
  );
}
  
