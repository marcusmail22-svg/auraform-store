"use client";

import { useEffect, useState } from "react";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import { Upload, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";

const CATEGORIES = ["Obsidian", "Architectural", "Atmospheric", "Abstract"];

export default function AdminStudioPage() {
  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("4.99");
  const [category, setCategory] = useState("Obsidian");
  const [resolution, setResolution] = useState("3840x2160 / 4K UHD");
  const [isFree, setIsFree] = useState(false);

  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [vaultFile, setVaultFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setCheckingAuth(false);
    });
  }, []);

  function generateSlug(text: string) {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slug) setSlug(generateSlug(val));
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);

    if (!user || user.email !== ADMIN_EMAIL) {
      setStatusMessage({
        type: "error",
        text: "Unauthorized: Only the admin account can publish editions.",
      });
      return;
    }

    if (!previewFile || !vaultFile) {
      setStatusMessage({
        type: "error",
        text: "Please select both a preview image and a 4K vault file.",
      });
      return;
    }

    setUploading(true);

    try {
      const cleanSlug = slug || generateSlug(title) || `edition-${Date.now()}`;
      const timestamp = Date.now();

      const previewExt = previewFile.name.split(".").pop() || "jpg";
      const previewPath = `${cleanSlug}-${timestamp}.${previewExt}`;

      const vaultExt = vaultFile.name.split(".").pop() || "png";
      const vaultPath = `${cleanSlug}-${timestamp}.${vaultExt}`;

      // 1. Upload preview to public bucket
      const { error: previewErr } = await supabase.storage
        .from("previews")
        .upload(previewPath, previewFile, { upsert: false });

      if (previewErr) throw new Error(`Preview upload failed: ${previewErr.message}`);

      const { data: publicUrlData } = supabase.storage
        .from("previews")
        .getPublicUrl(previewPath);

      // 2. Upload 4K original to private vault-4k bucket
      const { error: vaultErr } = await supabase.storage
        .from("vault-4k")
        .upload(vaultPath, vaultFile, { upsert: false });

      if (vaultErr) throw new Error(`4K vault upload failed: ${vaultErr.message}`);

      // 3. Insert record into collections table
      const { error: dbErr } = await supabase.from("collections").insert({
        title,
        slug: cleanSlug,
        description,
        price: isFree ? 0 : parseFloat(price) || 0,
        category,
        resolution,
        preview_url: publicUrlData.publicUrl,
        vault_path: vaultPath,
        is_free: isFree,
      });

      if (dbErr) throw new Error(`Database insert failed: ${dbErr.message}`);

      setStatusMessage({
        type: "success",
        text: `"${title}" published to AURAFORM store and secured in 4K Vault.`,
      });

      setTitle("");
      setSlug("");
      setDescription("");
      setPreviewFile(null);
      setVaultFile(null);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err.message || "Unexpected error occurred.",
      });
    } finally {
      setUploading(false);
    }
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-zinc-500">
        Verifying session...
      </div>
    );
  }

  if (!user || user.email !== ADMIN_EMAIL) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm text-zinc-300 mb-4">
          Admin access required. Please sign in with the authorized studio email on the home page.
        </p>
        <Link
          href="/"
          className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold"
        >
          Return to Store
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-2xl mx-auto px-5 py-10">
      <div className="flex items-center justify-between mb-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Storefront
        </Link>
        <span className="text-[11px] uppercase tracking-[0.25em] text-zinc-500">
          AURAFORM STUDIO
        </span>
      </div>

      <h1 className="text-2xl font-light text-white mb-1">Publish 4K Edition</h1>
      <p className="text-xs text-zinc-400 mb-8">
        Upload public preview and encrypted 4K master directly to Supabase storage.
      </p>

      {statusMessage && (
        <div
          className={`mb-6 p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
            statusMessage.type === "success"
              ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
              : "bg-red-950/40 border-red-800/60 text-red-300"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={handlePublish} className="space-y-5 bg-[#121216] border border-zinc-800/80 p-6 rounded-2xl">
        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Edition Title</label>
          <input
            type="text"
            required
            placeholder="Monolith No. 04"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Resolution</label>
            <input
              type="text"
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Price (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={isFree}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white disabled:opacity-40 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-zinc-300 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900"
            />
            Free / Sample Edition
          </label>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Description</label>
          <textarea
            rows={2}
            placeholder="Minimalist dark architectural surface rendered in 4K."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
            <label className="block text-xs font-medium text-zinc-200 mb-1">
              1. Preview Image (Public)
            </label>
            <p className="text-[11px] text-zinc-500 mb-2.5">Shown in store grid</p>
            <input
              type="file"
              accept="image/*"
              required
              onChange={(e) => setPreviewFile(e.target.files?.[0] || null)}
              className="text-xs text-zinc-400 w-full"
            />
          </div>

          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
            <label className="block text-xs font-medium text-zinc-200 mb-1">
              2. 4K Master File (Private Vault)
            </label>
            <p className="text-[11px] text-zinc-500 mb-2.5">Full resolution image or .zip</p>
            <input
              type="file"
              required
              onChange={(e) => setVaultFile(e.target.files?.[0] || null)}
              className="text-xs text-zinc-400 w-full"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="w-full py-3 rounded-xl bg-white text-black text-xs font-semibold tracking-wide flex items-center justify-center gap-2 hover:bg-zinc-200 disabled:opacity-50 transition"
        >
          <Upload className="w-4 h-4" />
          {uploading ? "Uploading to Vault..." : "Publish Edition"}
        </button>
      </form>
    </div>
  );
}
