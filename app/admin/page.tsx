
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import {
  Upload,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

const CATEGORIES = [
  "Obsidian",
  "Architectural",
  "Atmospheric",
  "Abstract",
];

const inputClass =
  "w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-zinc-600";

export default function AdminStudioPage() {
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("4.99");
  const [category, setCategory] = useState("Obsidian");
  const [resolution, setResolution] = useState("3840x2160 / 4K UHD");
  const [color, setColor] = useState("");
  const [device, setDevice] = useState("");
  const [seoTags, setSeoTags] = useState("");
  const [isFree, setIsFree] = useState(false);

  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [vaultFile, setVaultFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [uploading, setUploading] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => {
        setUser(data.session?.user ?? null);
        setCheckingAuth(false);
      })
      .catch(() => {
        setUser(null);
        setCheckingAuth(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  function generateSlug(text: string) {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function fileExtension(file: File, fallback: string) {
    const ext = file.name.split(".").pop()?.toLowerCase() || fallback;
    return /^[a-z0-9]{1,10}$/.test(ext) ? ext : fallback;
  }

  async function handlePublish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (uploading) return;
    setStatusMessage(null);

    if (!user || user.email !== ADMIN_EMAIL) {
      setStatusMessage({
        type: "error",
        text: "Unauthorized: Admin sign-in required.",
      });
      return;
    }

    if (!previewFile || !vaultFile) {
      setStatusMessage({
        type: "error",
        text: "Please select both files.",
      });
      return;
    }

    const cleanTitle = title.trim();
    const cleanColor = color.trim();
    const cleanDevice = device.trim();
    const cleanResolution = resolution.trim();
    const numericPrice = Number(price);

    if (!cleanTitle || !cleanColor || !cleanDevice || !cleanResolution) {
      setStatusMessage({
        type: "error",
        text: "Title, color, device and resolution are required.",
      });
      return;
    }

    if (!isFree && (!Number.isFinite(numericPrice) || numericPrice < 0)) {
      setStatusMessage({
        type: "error",
        text: "Please enter a valid price.",
      });
      return;
    }

    const timestamp = Date.now();
    const cleanSlug = generateSlug(cleanTitle) || `edition-${timestamp}`;

    const previewPath =
      `${cleanSlug}-${timestamp}.${fileExtension(previewFile, "jpg")}`;

    const vaultPath =
      `${cleanSlug}-${timestamp}.${fileExtension(vaultFile, "png")}`;

    const tags = seoTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    let previewUploaded = false;
    let vaultUploaded = false;
    let databaseSaved = false;

    setUploading(true);

    try {
      const { error: previewErr } = await supabase.storage
        .from("previews")
        .upload(previewPath, previewFile, { upsert: false });

      if (previewErr) {
        throw new Error(`Preview upload failed: ${previewErr.message}`);
      }

      previewUploaded = true;

      const { data: publicUrlData } = supabase.storage
        .from("previews")
        .getPublicUrl(previewPath);

      const { error: vaultErr } = await supabase.storage
        .from("valut-4K")
        .upload(vaultPath, vaultFile, { upsert: false });

      if (vaultErr) {
        throw new Error(`4K vault upload failed: ${vaultErr.message}`);
      }

      vaultUploaded = true;

      const { error: dbErr } = await supabase
        .from("collections")
        .insert({
          title: cleanTitle,
          slug: cleanSlug,
          description: description.trim(),
          price: isFree ? 0 : numericPrice,
          category,
          style: category,
          color: cleanColor,
          device: cleanDevice,
          seo_tags: tags,
          resolution: cleanResolution,
          preview_url: publicUrlData.publicUrl,
          vault_path: vaultPath,
          is_free: isFree,
        });

      if (dbErr) {
        throw new Error(`Database insert failed: ${dbErr.message}`);
      }

      databaseSaved = true;

      setStatusMessage({
        type: "success",
        text: `"${cleanTitle}" published to AURAFORM.`,
      });

      setTitle("");
      setDescription("");
      setColor("");
      setDevice("");
      setSeoTags("");
      setPreviewFile(null);
      setVaultFile(null);
      setFileKey((key) => key + 1);
    } catch (err: unknown) {
      let cleanupWarning = "";

      if (!databaseSaved) {
        if (previewUploaded) {
          const { error } = await supabase.storage
            .from("previews")
            .remove([previewPath]);

          if (error) cleanupWarning += " Preview cleanup failed.";
        }

        if (vaultUploaded) {
          const { error } = await supabase.storage
            .from("valut-4K")
            .remove([vaultPath]);

          if (error) cleanupWarning += " Vault cleanup failed.";
        }
      }

      setStatusMessage({
        type: "error",
        text:
          (err instanceof Error ? err.message : "Unexpected error occurred.") +
          cleanupWarning,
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
          Admin access required. Please sign in with the authorized studio email.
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

      <h1 className="text-2xl font-light text-white mb-1">
        Publish 4K Edition
      </h1>
      <p className="text-xs text-zinc-400 mb-8">
        Upload public preview and private 4K master to Supabase storage.
      </p>

      {statusMessage && (
        <div className={`mb-6 p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
          statusMessage.type === "success"
            ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
            : "bg-red-950/40 border-red-800/60 text-red-300"
        }`}>
          {statusMessage.type === "success"
            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
            : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form
        onSubmit={handlePublish}
        className="space-y-5 bg-[#121216] border border-zinc-800/80 p-6 rounded-2xl"
      >
        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">
            Edition Title
          </label>
          <input
            required
            type="text"
            placeholder="Monolith No. 04"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Category / Style
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Resolution
            </label>
            <input
              required
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Color
            </label>
            <input
              required
              placeholder="Black, Blue, Grey"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Device
            </label>
            <input
              required
              placeholder="Desktop, Mobile"
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">
            SEO Tags (comma separated)
          </label>
          <input
            placeholder="4K, dark, architecture"
            value={seoTags}
            onChange={(e) => setSeoTags(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Price (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required={!isFree}
              disabled={isFree}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={`${inputClass} disabled:opacity-40`}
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
          <label className="block text-xs text-zinc-400 mb-1.5">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </div>

        <div key={fileKey} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
            <label className="block text-xs font-medium text-zinc-200 mb-1">
              1. Preview Image (Public)
            </label>
            <p className="text-[11px] text-zinc-500 mb-2.5">
              Shown in store grid
            </p>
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
            <p className="text-[11px] text-zinc-500 mb-2.5">
              Full resolution image or .zip
            </p>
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
          className="w-full py-3 rounded-full bg-white text-black text-xs font-semibold tracking-wide flex items-center justify-center gap-2 hover:bg-zinc-200 disabled:opacity-50 transition"
        >
          <Upload className="w-4 h-4" />
          {uploading ? "Uploading to Vault..." : "Publish Edition"}
        </button>
      </form>
    </div>
  );
    }
            
