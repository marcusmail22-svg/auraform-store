
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import {
  Upload,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Smartphone,
  Lock,
} from "lucide-react";
import Link from "next/link";

const CATEGORIES = [
  "Obsidian",
  "Architectural",
  "Atmospheric",
  "Abstract",
];

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("4.99");
  const [category, setCategory] = useState("Obsidian");
  const [resolution, setResolution] = useState("3840x2160 / 4K UHD");
  const [color, setColor] = useState("");
  const [device, setDevice] = useState("iPhone");
  const [seoTags, setSeoTags] = useState("");
  const [isFree, setIsFree] = useState(false);

  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [lockscreenFile, setLockscreenFile] = useState<File | null>(null);
  const [mockupFile, setMockupFile] = useState<File | null>(null);
  const [vaultFile, setVaultFile] = useState<File | null>(null);

  const [fileKey, setFileKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const checkAdmin = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user?.email === ADMIN_EMAIL) {
        setAuthorized(true);
      }

      setChecking(false);
    };

    checkAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthorized(session?.user?.email === ADMIN_EMAIL);
    });

    return () => subscription.unsubscribe();
  }, []);

  const generateSlug = (value: string) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/ə/g, "e")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ü/g, "u")
      .replace(/ğ/g, "g")
      .replace(/ş/g, "s")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  };

  const fileExtension = (file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase();
    return extension && /^[a-z0-9]+$/.test(extension)
      ? extension
      : "jpg";
  };

  const handlePublish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    if (!previewFile || !lockscreenFile || !mockupFile || !vaultFile) {
      setStatus({
        type: "error",
        message: "Bütün 4 faylı seçməlisən.",
      });
      return;
    }

    if (!title.trim() || !color.trim() || !device.trim() || !resolution.trim()) {
      setStatus({
        type: "error",
        message: "Başlıq, rəng, cihaz və çözünürlük xanalarını doldur.",
      });
      return;
    }

    const numericPrice = Number(price);

    if (!isFree && (!Number.isFinite(numericPrice) || numericPrice < 0)) {
      setStatus({
        type: "error",
        message: "Qiymət düzgün daxil edilməyib.",
      });
      return;
    }

    const cleanTitle = title.trim();
    const cleanSlug = generateSlug(cleanTitle);
    const cleanColor = color.trim();
    const cleanDevice = device.trim();
    const cleanResolution = resolution.trim();
    const tags = seoTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (!cleanSlug) {
      setStatus({
        type: "error",
        message: "Məhsul başlığından düzgün URL yaratmaq mümkün olmadı.",
      });
      return;
    }

    setUploading(true);

    const timestamp = Date.now();

    const previewPath = `${cleanSlug}-preview-${timestamp}.${fileExtension(previewFile)}`;
    const lockscreenPath = `${cleanSlug}-lockscreen-${timestamp}.${fileExtension(lockscreenFile)}`;
    const mockupPath = `${cleanSlug}-mockup-${timestamp}.${fileExtension(mockupFile)}`;
    const vaultPath = `${cleanSlug}-${timestamp}.${fileExtension(vaultFile)}`;

    let previewUploaded = false;
    let lockscreenUploaded = false;
    let mockupUploaded = false;
    let vaultUploaded = false;

    try {
      // 1. Main preview — public previews bucket
      const { error: previewError } = await supabase.storage
        .from("previews")
        .upload(previewPath, previewFile, { upsert: false });

      if (previewError) throw previewError;
      previewUploaded = true;

      const { data: previewUrlData } = supabase.storage
        .from("previews")
        .getPublicUrl(previewPath);

      // 2. Lock Screen preview — public previews bucket
      const { error: lockscreenError } = await supabase.storage
        .from("previews")
        .upload(lockscreenPath, lockscreenFile, { upsert: false });

      if (lockscreenError) throw lockscreenError;
      lockscreenUploaded = true;

      const { data: lockscreenUrlData } = supabase.storage
        .from("previews")
        .getPublicUrl(lockscreenPath);

      // 3. iPhone mockup preview — public previews bucket
      const { error: mockupError } = await supabase.storage
        .from("previews")
        .upload(mockupPath, mockupFile, { upsert: false });

      if (mockupError) throw mockupError;
      mockupUploaded = true;

      const { data: mockupUrlData } = supabase.storage
        .from("previews")
        .getPublicUrl(mockupPath);

      // 4. Original downloadable file — existing private bucket
      const { error: vaultError } = await supabase.storage
        .from("valut-4K")
        .upload(vaultPath, vaultFile, { upsert: false });

      if (vaultError) throw vaultError;
      vaultUploaded = true;

      // 5. Save product information in Supabase
      const { error: insertError } = await supabase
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
          preview_url: previewUrlData.publicUrl,
          lockscreen_preview_url: lockscreenUrlData.publicUrl,
          mockup_preview_url: mockupUrlData.publicUrl,
          vault_path: vaultPath,
          is_free: isFree,
        });

      if (insertError) throw insertError;

      setStatus({
        type: "success",
        message: "Məhsul uğurla yayımlandı!",
      });

      setTitle("");
      setDescription("");
      setPrice("4.99");
      setCategory("Obsidian");
      setResolution("3840x2160 / 4K UHD");
      setColor("");
      setDevice("iPhone");
      setSeoTags("");
      setIsFree(false);

      setPreviewFile(null);
      setLockscreenFile(null);
      setMockupFile(null);
      setVaultFile(null);
      setFileKey((current) => current + 1);
    } catch (error: unknown) {
      console.error("Publish error:", error);

      // Remove uploaded files if publishing fails.
      const cleanupTasks: Promise<unknown>[] = [];

      if (previewUploaded) {
        cleanupTasks.push(
          supabase.storage.from("previews").remove([previewPath])
        );
      }

      if (lockscreenUploaded) {
        cleanupTasks.push(
          supabase.storage.from("previews").remove([lockscreenPath])
        );
      }

      if (mockupUploaded) {
        cleanupTasks.push(
          supabase.storage.from("previews").remove([mockupPath])
        );
      }

      if (vaultUploaded) {
        cleanupTasks.push(
          supabase.storage.from("valut-4K").remove([vaultPath])
        );
      }

      await Promise.allSettled(cleanupTasks);

      const message =
        error instanceof Error
          ? error.message
          : "Məhsul yayımlanarkən xəta baş verdi.";

      setStatus({
        type: "error",
        message,
      });
    } finally {
      setUploading(false);
    }
  };

  if (checking) {
    return (
      <main className="min-h-screen bg-[#4D1821] flex items-center justify-center text-white">
        Yoxlanılır...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-screen bg-[#4D1821] flex flex-col items-center justify-center text-white px-6">
        <Lock size={32} className="mb-4 opacity-70" />
        <h1 className="text-2xl font-semibold mb-2">Giriş məhdudlaşdırılıb</h1>
        <p className="text-white/60 text-sm mb-6">
          Bu səhifəyə yalnız administrator daxil ola bilər.
        </p>
        <Link href="/" className="text-sm underline underline-offset-4">
          Ana səhifəyə qayıt
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#4D1821] text-white px-5 py-10">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white mb-10 transition"
        >
          <ArrowLeft size={16} />
          Ana səhifə
        </Link>

        <div className="mb-10">
          <p className="text-xs tracking-[0.3em] uppercase text-white/40 mb-3">
            AURAFORM / ADMINISTRATION
          </p>
          <h1 className="text-3xl md:text-4xl font-light">
            Yeni məhsul əlavə et
          </h1>
          <p className="text-white/55 text-sm mt-3">
            Məhsul məlumatlarını və bütün görüntüləri buradan idarə et.
          </p>
        </div>

        <form onSubmit={handlePublish} className="space-y-8">
          <section className="space-y-5">
            <h2 className="text-lg font-medium border-b border-white/15 pb-3">
              Məhsul məlumatları
            </h2>

            <div>
              <label className="block text-sm text-white/70 mb-2">
                Məhsulun adı
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Obsidian No. 01"
                className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none focus:border-white/50"
              />
            </div>

            <div>
              <label className="block text-sm text-white/70 mb-2">
                Təsvir
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Məhsul haqqında qısa məlumat..."
                className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none focus:border-white/50 resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-white/70 mb-2">
                  Kateqoriya
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#351017] border border-white/15 rounded-xl px-4 py-3 outline-none"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-2">
                  Qiymət (USD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={isFree}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none disabled:opacity-40"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-white/70 cursor-pointer">
              <input
                type="checkbox"
                checked={isFree}
                onChange={(e) => setIsFree(e.target.checked)}
                className="accent-white"
              />
              Bu məhsul pulsuzdur
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm text-white/70 mb-2">
                  Rəng
                </label>
                <input
                  required
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="Black / Charcoal"
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-2">
                  Cihaz
                </label>
                <input
                  required
                  value={device}
                  onChange={(e) => setDevice(e.target.value)}
                  placeholder="iPhone"
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-white/70 mb-2">
                Çözünürlük
              </label>
              <input
                required
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="3840x2160 / 4K UHD"
                className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm text-white/70 mb-2">
                SEO açar sözləri
              </label>
              <input
                value={seoTags}
                onChange={(e) => setSeoTags(e.target.value)}
                placeholder="dark, minimal, iphone, abstract"
                className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 outline-none"
              />
              <p className="text-xs text-white/35 mt-2">
                Açar sözləri vergüllə ayır.
              </p>
            </div>
          </section>

          <section className="space-y-5">
            <h2 className="text-lg font-medium border-b border-white/15 pb-3">
              Məhsul görüntüləri
            </h2>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-3 mb-2">
                <ImageIcon size={18} className="text-white/70" />
                <p className="font-medium text-sm">1. Main Preview</p>
              </div>
              <p className="text-xs text-white/45 mb-4">
                Təmiz, çərçivəsiz divar kağızı görüntüsü. Ana səhifədə məhsul kartında görünəcək.
              </p>
              <input
                key={`main-${fileKey}`}
                required
                type="file"
                accept="image/*"
                onChange={(e) => setPreviewFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-white/60 file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-black"
              />
              {previewFile && (
                <p className="text-xs text-green-300 mt-2">{previewFile.name}</p>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-3 mb-2">
                <Lock size={18} className="text-white/70" />
                <p className="font-medium text-sm">2. Lock Screen Preview</p>
              </div>
              <p className="text-xs text-white/45 mb-4">
                Saat və tarix görünən telefon kilid ekranı görüntüsü.
              </p>
              <input
                key={`lock-${fileKey}`}
                required
                type="file"
                accept="image/*"
                onChange={(e) => setLockscreenFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-white/60 file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-black"
              />
              {lockscreenFile && (
                <p className="text-xs text-green-300 mt-2">{lockscreenFile.name}</p>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-3 mb-2">
                <Smartphone size={18} className="text-white/70" />
                <p className="font-medium text-sm">3. iPhone Mockup Preview</p>
              </div>
              <p className="text-xs text-white/45 mb-4">
                Divar kağızının iPhone cihazı üzərində realistik təqdimatı.
              </p>
              <input
                key={`mockup-${fileKey}`}
                required
                type="file"
                accept="image/*"
                onChange={(e) => setMockupFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-white/60 file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-black"
              />
              {mockupFile && (
                <p className="text-xs text-green-300 mt-2">{mockupFile.name}</p>
              )}
            </div>
          </section>

          <section className="space-y-5">
            <h2 className="text-lg font-medium border-b border-white/15 pb-3">
              Orijinal fayl
            </h2>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-3 mb-2">
                <Upload size={18} className="text-white/70" />
                <p className="font-medium text-sm">4. 4K Master File</p>
              </div>
              <p className="text-xs text-white/45 mb-4">
                Müştərinin satın aldıqdan sonra əldə edəcəyi orijinal yüksək keyfiyyətli fayl.
              </p>
              <input
                key={`vault-${fileKey}`}
                required
                type="file"
                accept="image/*"
                onChange={(e) => setVaultFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-white/60 file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-black"
              />
              {vaultFile && (
                <p className="text-xs text-green-300 mt-2">{vaultFile.name}</p>
              )}
            </div>
          </section>

          {status && (
            <div
              className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
                status.type === "success"
                  ? "bg-green-500/10 text-green-300 border border-green-500/20"
                  : "bg-red-500/10 text-red-300 border border-red-500/20"
              }`}
            >
              {status.type === "success" ? (
                <CheckCircle2 size={18} className="shrink-0" />
              ) : (
                <AlertCircle size={18} className="shrink-0" />
              )}
              <span>{status.message}</span>
            </div>
          )}

                    <button
            type="submit"
            disabled={uploading}
            className="w-full rounded-xl bg-white text-[#4D1821] font-medium py-4 hover:bg-white/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? "Yüklənir və yayımlanır..." : "Məhsulu yayımla"}
          </button>
        </form>
      </div>
    </main>
  );
}
