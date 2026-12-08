
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import {
  LayoutDashboard,
  Package,
  Users,
  Upload,
  Search,
  RefreshCw,
  Eye,
  ShoppingBag,
  DollarSign,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Activity,
  ArrowUpRight,
  Clock,
  Lock,
  Trash2,
} from "lucide-react";


type GeneratedAssets = {
  main: File;
  lockscreen: File | null;
  mockup: File | null;
};

const loadImageFromFile = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The selected wallpaper could not be read."));
    image.src = URL.createObjectURL(file);
  });

const canvasToFile = (canvas: HTMLCanvasElement, name: string): Promise<File> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Preview generation failed. Please try another image."));
        return;
      }
      resolve(new File([blob], name, { type: "image/jpeg" }));
    }, "image/jpeg", 0.92);
  });

const drawCover = (
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  x: number,
  y: number,
  width: number,
  height: number
) => {
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  const sourceX = (sourceWidth - cropWidth) / 2;
  const sourceY = (sourceHeight - cropHeight) / 2;
  context.drawImage(
    image,
    sourceX,
    sourceY,
    cropWidth,
    cropHeight,
    x,
    y,
    width,
    height
  );
};

const generateWallpaperAssets = async (
  master: File,
  deviceType: string
): Promise<GeneratedAssets> => {
  const image = await loadImageFromFile(master);
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;

  if (!sourceWidth || !sourceHeight) {
    URL.revokeObjectURL(image.src);
    throw new Error("The selected file is not a valid image.");
  }

  const isDesktop = deviceType === "Desktop";
  const mainCanvas = document.createElement("canvas");
  mainCanvas.width = isDesktop ? 1600 : 900;
  mainCanvas.height = isDesktop ? 900 : 1600;
  const mainContext = mainCanvas.getContext("2d");
  if (!mainContext) throw new Error("Your browser could not create the preview.");

  drawCover(
    mainContext,
    image,
    sourceWidth,
    sourceHeight,
    0,
    0,
    mainCanvas.width,
    mainCanvas.height
  );

  const main = await canvasToFile(
    mainCanvas,
    isDesktop ? "main-preview-16x9.jpg" : "main-preview-9x16.jpg"
  );

  let lockscreen: File | null = null;
  let mockup: File | null = null;

  if (isDesktop) {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1120;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser could not create the MacBook preview.");

    const bg = ctx.createLinearGradient(0, 0, 1600, 1120);
    bg.addColorStop(0, "#20232b");
    bg.addColorStop(1, "#08090d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 1120);

    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 45;
    ctx.fillStyle = "#090a0d";
    ctx.beginPath();
    ctx.roundRect(125, 75, 1350, 850, 34);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(145, 95, 1310, 810, 20);
    ctx.clip();
    drawCover(ctx, image, sourceWidth, sourceHeight, 145, 95, 1310, 810);
    ctx.restore();

    const baseGradient = ctx.createLinearGradient(0, 920, 0, 1035);
    baseGradient.addColorStop(0, "#b9bdc6");
    baseGradient.addColorStop(0.12, "#737985");
    baseGradient.addColorStop(1, "#252a33");
    ctx.fillStyle = baseGradient;
    ctx.beginPath();
    ctx.moveTo(80, 925);
    ctx.lineTo(1520, 925);
    ctx.lineTo(1390, 1030);
    ctx.quadraticCurveTo(800, 1070, 210, 1030);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(20,23,29,0.75)";
    ctx.beginPath();
    ctx.moveTo(620, 928);
    ctx.lineTo(980, 928);
    ctx.lineTo(1025, 960);
    ctx.lineTo(575, 960);
    ctx.closePath();
    ctx.fill();

    mockup = await canvasToFile(canvas, "macbook-mockup.jpg");
  } else {
    const canvas = document.createElement("canvas");
    canvas.width = 1170;
    canvas.height = 2532;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser could not create the iPhone preview.");

    drawCover(ctx, image, sourceWidth, sourceHeight, 0, 0, 1170, 2532);

    const shade = ctx.createLinearGradient(0, 0, 0, 1050);
    shade.addColorStop(0, "rgba(0,0,0,0.34)");
    shade.addColorStop(0.65, "rgba(0,0,0,0.05)");
    shade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1170, 1050);

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.font = "500 190px Arial";
    ctx.fillText("9:41", 585, 520);
    ctx.font = "42px Arial";
    ctx.fillText(new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }), 585, 590);

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(170, 2390, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1000, 2390, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(20,20,20,0.88)";
    ctx.font = "54px Arial";
    ctx.fillText("●", 170, 2410);
    ctx.fillText("◉", 1000, 2410);

    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.roundRect(435, 2490, 300, 12, 6);
    ctx.fill();

    lockscreen = await canvasToFile(canvas, "iphone-lock-screen.jpg");
  }

  URL.revokeObjectURL(image.src);
  return { main, lockscreen, mockup };
};

type Product = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  style: string | null;
  color: string | null;
  device: string | null;
  preview_url: string | null;
  vault_path: string | null;
  created_at: string;
  slug: string | null;
  category: string | null;
  resolution: string | null;
  is_free: boolean;
  lockscreen_preview_url: string | null;
  mockup_preview_url: string | null;
};

type AnalyticsActivity = {
  date: string;
  visitors: number;
  pageViews: number;
  productViews: number;
  recordedPurchases: number;
};

type TopProduct = {
  id: string;
  title: string;
  views: number;
  recordedPurchases: number;
};

type AnalyticsData = {
  period: string;
  tracking: {
    firstRecordedEvent: string | null;
    totalRecordedEvents: number;
  };
  overview: {
    uniqueVisitors: number;
    pageViews: number;
    productViews: number;
    recordedPurchases: number;
    estimatedConversionRate: number;
  };
  revenue: number | null;
  averageOrderValue: number | null;
  activity: {
    daily: AnalyticsActivity[];
    monthly: AnalyticsActivity[];
    yearly: AnalyticsActivity[];
  };
  topProducts: TopProduct[];
  paymentAnalytics: {
    available: boolean;
  };
  dataNotes: string[];
};

type UserPurchase = {
  product_id: string | null;
  product_title: string;
  purchased_at: string;
};

type AdminUser = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  purchase_count: number;
  purchases: UserPurchase[];
};

type UploadStatus = {
  type: "success" | "error";
  message: string;
} | null;

const PAGE_SIZE = 50;

const NAVIGATION = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "users", label: "Users", icon: Users },
  { id: "upload", label: "Upload Product", icon: Upload },
] as const;

type Section = (typeof NAVIGATION)[number]["id"];

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [accessToken, setAccessToken] = useState("");
  const [adminEmail, setAdminEmail] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  const [analyticsPeriod, setAnalyticsPeriod] = useState("all");
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);

  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState("");

  const [productSearch, setProductSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0.99");
  const [category, setCategory] = useState("Obsidian");
  const [resolution, setResolution] = useState("3840x2160 / 4K UHD");
  const [color, setColor] = useState("");
  const [device, setDevice] = useState("Mobile");
  const [seoTags, setSeoTags] = useState("");
  const [isFree, setIsFree] = useState(false);

  const [vaultFile, setVaultFile] = useState<File | null>(null);
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedAssets | null>(null);
  const [generatedPreviewUrls, setGeneratedPreviewUrls] = useState<{
    main: string;
    secondary: string | null;
  } | null>(null);
  const [generatingPreviews, setGeneratingPreviews] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let mainUrl = "";
    let secondaryUrl = "";

    const generate = async () => {
      if (!vaultFile) {
        setGeneratedAssets(null);
        setGeneratedPreviewUrls(null);
        setGeneratingPreviews(false);
        return;
      }

      setGeneratingPreviews(true);
      setGeneratedAssets(null);
      setGeneratedPreviewUrls(null);
      setUploadStatus(null);
      try {
        const assets = await generateWallpaperAssets(vaultFile, device);
        if (cancelled) return;

        mainUrl = URL.createObjectURL(assets.main);
        const secondary = assets.mockup ?? assets.lockscreen;
        secondaryUrl = secondary ? URL.createObjectURL(secondary) : "";

        setGeneratedAssets(assets);
        setGeneratedPreviewUrls({
          main: mainUrl,
          secondary: secondaryUrl || null,
        });
      } catch (error) {
        if (!cancelled) {
          setGeneratedAssets(null);
          setGeneratedPreviewUrls(null);
          setUploadStatus({
            type: "error",
            message: error instanceof Error ? error.message : "Preview generation failed.",
          });
        }
      } finally {
        if (!cancelled) setGeneratingPreviews(false);
      }
    };

    generate();
    return () => {
      cancelled = true;
      if (mainUrl) URL.revokeObjectURL(mainUrl);
      if (secondaryUrl) URL.revokeObjectURL(secondaryUrl);
    };
  }, [vaultFile, device]);

  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>(null);
  
  const getAuthHeaders = useCallback(() => {
    return {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };
  }, [accessToken]);

  const loadDashboard = useCallback(async () => {
    if (!accessToken) return;

    setDashboardLoading(true);
    setDashboardError("");

    try {
      const [productsResponse, analyticsResponse, usersResponse] =
        await Promise.all([
          fetch("/api/admin/products", {
            headers: getAuthHeaders(),
          }),
          fetch(`/api/admin/analytics?period=${analyticsPeriod}`, {
            headers: getAuthHeaders(),
          }),
          fetch(`/api/admin/users?page=${usersPage}`, {
            headers: getAuthHeaders(),
          }),
        ]);

      if (
        !productsResponse.ok ||
        !analyticsResponse.ok ||
        !usersResponse.ok
      ) {
        throw new Error("Failed to load dashboard data.");
      }

      const [productsData, analyticsData, usersData] =
        await Promise.all([
          productsResponse.json(),
          analyticsResponse.json(),
          usersResponse.json(),
        ]);

      setProducts(productsData.products ?? []);
      setAnalytics(analyticsData);
      setUsers(usersData.users ?? []);
      setUsersTotal(usersData.total ?? 0);
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setDashboardError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, [accessToken, analyticsPeriod, usersPage, getAuthHeaders]);

  useEffect(() => {
    let mounted = true;

    const checkAdmin = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (!session?.access_token || !session.user.email) {
          setAuthorized(false);
          setLoading(false);
          return;
        }

        if (
          session.user.email.toLowerCase() !==
          ADMIN_EMAIL.toLowerCase()
        ) {
          setAuthorized(false);
          setLoading(false);
          return;
        }

        const response = await fetch("/api/admin/verify", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (!response.ok) {
          setAuthorized(false);
          setLoading(false);
          return;
        }

        if (!mounted) return;

        setAccessToken(session.access_token);
        setAdminEmail(session.user.email);
        setAuthorized(true);
        setLoading(false);
      } catch (error) {
        console.error("Admin authorization error:", error);

        if (mounted) {
          setAuthorized(false);
          setLoading(false);
        }
      }
    };

    checkAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session?.access_token || !session.user.email) {
        setAuthorized(false);
        setAccessToken("");
        setAdminEmail("");
        return;
      }

      if (
        session.user.email.toLowerCase() !==
        ADMIN_EMAIL.toLowerCase()
      ) {
        setAuthorized(false);
        setAccessToken("");
        setAdminEmail("");
        return;
      }

      setAccessToken(session.access_token);
      setAdminEmail(session.user.email);
      setAuthorized(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authorized && accessToken) {
      loadDashboard();
    }
  }, [authorized, accessToken, loadDashboard]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAuthorized(false);
    setAccessToken("");
    setAdminEmail("");
  };
  const handleDeleteProduct = async (product: Product) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${product.title}"? This action cannot be undone.`
  );

  if (!confirmed) return;

  setDeletingProductId(product.id);
  setDashboardError("");

  try {
    const response = await fetch(`/api/admin/products/${product.id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to delete product.");
    }

    setProducts((current) =>
      current.filter((item) => item.id !== product.id)
    );

    await loadDashboard();
  } catch (error) {
    setDashboardError(
      error instanceof Error ? error.message : "Product deletion failed."
    );
  } finally {
    setDeletingProductId(null);
  }
};

  const formatDate = (value: string | null) => {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("en-US").format(value ?? 0);
  };

  const formatCurrency = (value: number | null) => {
    if (value === null || value === undefined) return "Not available";

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);
  };

  const filteredProducts = products.filter((product) =>
    product.title.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredUsers = users.filter((user) =>
    `${user.email ?? ""} ${user.display_name ?? ""}`
      .toLowerCase()
      .includes(userSearch.toLowerCase())
  );

  const handlePublish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!title.trim()) {
      setUploadStatus({ type: "error", message: "Please enter a product title." });
      return;
    }

    if (!vaultFile || !generatedAssets || generatingPreviews) {
      setUploadStatus({
        type: "error",
        message: "Please upload a wallpaper and wait for preview generation to finish.",
      });
      return;
    }

    const parsedPrice = isFree ? 0 : Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setUploadStatus({ type: "error", message: "Please enter a valid price." });
      return;
    }

    setUploading(true);
    setUploadStatus(null);

    const uploadedPaths: { bucket: string; path: string }[] = [];

    try {
      const cleanTitle = title.trim();
      const slug = cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const timestamp = Date.now();

      const uploadFile = async (file: File, bucket: string, prefix: string) => {
        const extension = file.name.split(".").pop() || "jpg";
        const path = `${prefix}-${timestamp}.${extension}`;
        const { error } = await supabase.storage.from(bucket).upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        });
        if (error) throw error;
        uploadedPaths.push({ bucket, path });
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        return { path, url: data.publicUrl };
      };

      const secondaryFile = device === "Desktop"
        ? generatedAssets.mockup
        : generatedAssets.lockscreen;

      const [preview, secondary, master] = await Promise.all([
        uploadFile(generatedAssets.main, "previews", `${slug}-preview`),
        secondaryFile
          ? uploadFile(
              secondaryFile,
              "previews",
              device === "Desktop" ? `${slug}-macbook` : `${slug}-lockscreen`
            )
          : Promise.resolve(null),
        uploadFile(vaultFile, "valut-4K", `${slug}-master`),
      ]);

      const { error: insertError } = await supabase.from("collections").insert({
        title: cleanTitle,
        slug: `${slug}-${timestamp}`,
        description: description.trim(),
        price: parsedPrice,
        category,
        style: category,
        color: color.trim(),
        device,
        seo_tags: seoTags.split(",").map((tag) => tag.trim()).filter(Boolean),
        resolution,
        is_free: isFree,
        preview_url: preview.url,
        lockscreen_preview_url: device === "Mobile" ? secondary?.url ?? null : null,
        mockup_preview_url: device === "Desktop" ? secondary?.url ?? null : null,
        vault_path: master.path,
      });

      if (insertError) throw insertError;

      setUploadStatus({ type: "success", message: "Product published successfully." });
      setTitle("");
      setDescription("");
      setPrice("0.99");
      setCategory("Obsidian");
      setResolution("3840x2160 / 4K UHD");
      setColor("");
      setDevice("Mobile");
      setSeoTags("");
      setIsFree(false);
      setVaultFile(null);
      setGeneratedAssets(null);
      setGeneratedPreviewUrls(null);

      const fileInputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
      fileInputs.forEach((input) => { input.value = ""; });
      await loadDashboard();
    } catch (error) {
      console.error("Product upload error:", error);
      if (uploadedPaths.length > 0) {
        await Promise.all(
          uploadedPaths.map(({ bucket, path }) => supabase.storage.from(bucket).remove([path]))
        );
      }
      setUploadStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Product upload failed.",
      });
    } finally {
      setUploading(false);
    }
  };

  const changeSection = (section: Section) => {
    setActiveSection(section);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-400">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span>Loading admin dashboard...</span>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111114] p-8 text-center">
          <Lock className="mx-auto mb-5 h-10 w-10 text-rose-400" />
          <h1 className="text-2xl font-semibold">Access Restricted</h1>
          <p className="mt-3 text-sm text-zinc-400">
            You must sign in with an authorized administrator account.
          </p>
          <Link
            href="/login"
            className="mt-7 inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
          }
  
  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-[#101014] transition-transform duration-300 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
            <div>
              <h1 className="text-xl font-bold tracking-[0.2em]">
                AURAFORM
              </h1>
              <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-zinc-500">
                Administration
              </p>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 lg:hidden"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-4 py-7">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">
              Workspace
            </p>

            <nav className="space-y-1">
              {NAVIGATION.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => changeSection(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "bg-white text-black"
                        : "text-zinc-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 p-4">
            <div className="mb-4 rounded-xl bg-white/[0.03] p-3">
              <p className="text-xs text-zinc-500">Signed in as</p>
              <p className="mt-1 truncate text-sm text-zinc-200">
                {adminEmail}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </aside>

        {sidebarOpen && (
          <button
            className="fixed inset-0 z-40 bg-black/70 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          />
        )}

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-[#09090b]/90 px-5 backdrop-blur-xl sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={21} />
              </button>

              <div>
                <p className="text-sm font-semibold">
                  {NAVIGATION.find((item) => item.id === activeSection)?.label}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  AURAFORM Control Center
                </p>
              </div>
            </div>

            <button
              onClick={loadDashboard}
              disabled={dashboardLoading}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-300 transition hover:bg-white/5 disabled:opacity-50 sm:px-4 sm:text-sm"
            >
              <RefreshCw
                size={15}
                className={dashboardLoading ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>
          </header>

          <div className="p-5 sm:p-8">
            {dashboardError && (
              <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle size={18} />
                {dashboardError}
              </div>
            )}

            {activeSection === "overview" && (
              <section className="space-y-8">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                    Performance
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                    Dashboard Overview
                  </h2>
                  <p className="mt-2 text-sm text-zinc-500">
                    Monitor your store activity and performance.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Analytics Period</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Select the period for your statistics.
                    </p>
                  </div>

                  <select
                    value={analyticsPeriod}
                    onChange={(event) =>
                      setAnalyticsPeriod(event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-[#151519] px-4 py-3 text-sm text-white outline-none focus:border-white/30"
                  >
                    <option value="all">All Time</option>
                    <option value="30">Last 30 Days</option>
                    <option value="90">Last 90 Days</option>
                    <option value="365">Last 365 Days</option>
                  </select>
                </div>
                              
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Unique Visitors",
                      value: analytics?.overview.uniqueVisitors ?? 0,
                      icon: Users,
                    },
                    {
                      label: "Page Views",
                      value: analytics?.overview.pageViews ?? 0,
                      icon: Eye,
                    },
                    {
                      label: "Product Views",
                      value: analytics?.overview.productViews ?? 0,
                      icon: Package,
                    },
                    {
                      label: "Recorded Purchases",
                      value: analytics?.overview.recordedPurchases ?? 0,
                      icon: ShoppingBag,
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-white/10 bg-[#111114] p-5"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-zinc-500">
                            {stat.label}
                          </p>
                          <Icon size={18} className="text-zinc-500" />
                        </div>
                        <p className="mt-5 text-3xl font-semibold tracking-tight">
                          {formatNumber(stat.value)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                    <p className="text-sm text-zinc-500">
                      Estimated Conversion Rate
                    </p>
                    <p className="mt-4 text-2xl font-semibold">
                      {(analytics?.overview.estimatedConversionRate ?? 0).toFixed(2)}%
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                    <p className="text-sm text-zinc-500">
                      Revenue
                    </p>
                    <p className="mt-4 text-2xl font-semibold">
                      {formatCurrency(analytics?.revenue ?? null)}
                    </p>
                    <p className="mt-2 text-xs text-zinc-600">
                      Available after payment integration.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                    <p className="text-sm text-zinc-500">
                      Average Order Value
                    </p>
                    <p className="mt-4 text-2xl font-semibold">
                      {formatCurrency(analytics?.averageOrderValue ?? null)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 xl:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">Top Products</h3>
                        <p className="mt-1 text-xs text-zinc-500">
                          Products ranked by recorded views.
                        </p>
                      </div>
                      <TrendingUp size={19} className="text-zinc-500" />
                    </div>

                    <div className="mt-5 space-y-4">
                      {analytics?.topProducts.length ? (
                        analytics.topProducts.slice(0, 8).map((product, index) => (
                          <div
                            key={product.id}
                            className="flex items-center justify-between gap-4 border-b border-white/5 pb-3 last:border-0"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="text-xs text-zinc-600">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <p className="truncate text-sm">
                                {product.title}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-medium">
                                {formatNumber(product.views)}
                              </p>
                              <p className="text-[10px] text-zinc-600">
                                Views
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="py-8 text-center text-sm text-zinc-500">
                          No product activity recorded yet.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">Tracking Information</h3>
                        <p className="mt-1 text-xs text-zinc-500">
                          Analytics collection details.
                        </p>
                      </div>
                      <Activity size={19} className="text-zinc-500" />
                    </div>

                    <div className="mt-6 space-y-5">
                      <div>
                        <p className="text-xs text-zinc-500">
                          First Recorded Event
                        </p>
                        <p className="mt-1 text-sm">
                          {analytics?.tracking.firstRecordedEvent
                            ? formatDate(analytics.tracking.firstRecordedEvent)
                            : "No events recorded"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">
                          Total Recorded Events
                        </p>
                        <p className="mt-1 text-xl font-semibold">
                          {formatNumber(
                            analytics?.tracking.totalRecordedEvents ?? 0
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">
                          Payment Analytics
                        </p>
                        <p className="mt-1 text-sm text-amber-400">
                          {analytics?.paymentAnalytics.available
                            ? "Available"
                            : "Not connected"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {analytics?.dataNotes && analytics.dataNotes.length > 0 && (
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
                    <h3 className="text-sm font-semibold text-amber-300">
                      Analytics Notes
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {analytics.dataNotes.map((note, index) => (
                        <li
                          key={index}
                          className="text-xs leading-5 text-zinc-400"
                        >
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {activeSection === "products" && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                      Catalog Management
                    </p>
                    <h2 className="mt-2 text-3xl font-semibold">
                      Products
                    </h2>
                    <p className="mt-2 text-sm text-zinc-500">
                      Manage your published digital editions.
                    </p>
                  </div>

                  <button
                    onClick={() => changeSection("upload")}
                    className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
                  >
                    <Upload size={16} />
                    Add Product
                  </button>
                </div>

                <div className="relative max-w-md">
                  <Search
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="Search products..."
                    className="w-full rounded-xl border border-white/10 bg-[#111114] py-3 pl-11 pr-4 text-sm outline-none focus:border-white/30"
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111114]">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left text-sm">
                      <thead className="border-b border-white/10 bg-white/[0.02] text-xs text-zinc-500">
                        <tr>
                          <th className="px-5 py-4 font-medium">Product</th>
                          <th className="px-5 py-4 font-medium">Category</th>
                          <th className="px-5 py-4 font-medium">Price</th>
                          <th className="px-5 py-4 font-medium">Upload Date</th>
                          <th className="px-5 py-4 font-medium">Status</th>
                          <th className="px-5 py-4 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredProducts.map((product) => (
                          <tr key={product.id} className="hover:bg-white/[0.02]">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                {product.preview_url ? (
                                  <img
                                    src={product.preview_url}
                                    alt={product.title}
                                    className="h-11 w-11 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/5">
                                    <ImageIcon size={17} />
                                  </div>
                                )}
                                <span className="font-medium">
                                  {product.title}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-zinc-400">
                              {product.category ?? product.style ?? "—"}
                            </td>
                            <td className="px-5 py-4">
                              {product.is_free
                                ? "Free"
                                : formatCurrency(product.price)}
                            </td>
                            <td className="px-5 py-4 text-zinc-400">
                              {formatDate(product.created_at)}
                            </td>
                            <td className="px-5 py-4">
                              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                                Published
                              </span>
                            </td>
                            <td className="px-5 py-4">
  <button
    onClick={() => handleDeleteProduct(product)}
    disabled={deletingProductId === product.id}
    className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
  >
    <Trash2 size={14} />
    {deletingProductId === product.id ? "Deleting..." : "Delete"}
  </button>
</td>
                          </tr>
                        ))}
                        {filteredProducts.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-5 py-12 text-center text-zinc-500"
                            >
                              No products found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
              
            {activeSection === "users" && (
              <section className="space-y-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                    Customer Management
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold">Users</h2>
                  <p className="mt-2 text-sm text-zinc-500">
                    View registered accounts and purchase history.
                  </p>
                </div>

                <div className="relative max-w-md">
                  <Search
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Search users..."
                    className="w-full rounded-xl border border-white/10 bg-[#111114] py-3 pl-11 pr-4 text-sm outline-none focus:border-white/30"
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111114]">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                      <thead className="border-b border-white/10 bg-white/[0.02] text-xs text-zinc-500">
                        <tr>
                          <th className="px-5 py-4 font-medium">Account</th>
                          <th className="px-5 py-4 font-medium">Registered</th>
                          <th className="px-5 py-4 font-medium">Last Sign In</th>
                          <th className="px-5 py-4 font-medium">Purchases</th>
                          <th className="px-5 py-4 font-medium">Purchase History</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredUsers.map((user) => (
                          <tr key={user.id} className="align-top hover:bg-white/[0.02]">
                            <td className="px-5 py-4">
                              <p className="font-medium">
                                {user.display_name || "Unnamed User"}
                              </p>
                              <p className="mt-1 text-xs text-zinc-500">
                                {user.email || "No email"}
                              </p>
                            </td>
                            <td className="px-5 py-4 text-zinc-400">
                              {formatDate(user.created_at)}
                            </td>
                            <td className="px-5 py-4 text-zinc-400">
                              {formatDate(user.last_sign_in_at)}
                            </td>
                            <td className="px-5 py-4">
                              <span className="rounded-lg bg-white/5 px-3 py-1">
                                {user.purchase_count}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              {user.purchases.length > 0 ? (
                                <div className="space-y-2">
                                  {user.purchases.map((purchase, index) => (
                                    <div key={`${purchase.product_id}-${index}`}>
                                      <p className="text-xs text-zinc-200">
                                        {purchase.product_title}
                                      </p>
                                      <p className="mt-1 text-[10px] text-zinc-500">
                                        {formatDate(purchase.purchased_at)}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-zinc-600">
                                  No purchases
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                        {filteredUsers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-5 py-12 text-center text-zinc-500">
                              No users found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 px-5 py-4">
                    <p className="text-xs text-zinc-500">
                      {usersTotal} registered accounts
                    </p>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setUsersPage((page) => Math.max(1, page - 1))}
                        disabled={usersPage <= 1}
                        className="rounded-lg border border-white/10 p-2 text-zinc-300 disabled:opacity-30"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={17} />
                      </button>
                      <span className="text-xs text-zinc-400">
                        Page {usersPage} of {Math.max(1, Math.ceil(usersTotal / PAGE_SIZE))}
                      </span>
                      <button
                        onClick={() =>
                          setUsersPage((page) =>
                            page < Math.ceil(usersTotal / PAGE_SIZE) ? page + 1 : page
                          )
                        }
                        disabled={usersPage >= Math.ceil(usersTotal / PAGE_SIZE)}
                        className="rounded-lg border border-white/10 p-2 text-zinc-300 disabled:opacity-30"
                        aria-label="Next page"
                      >
                        <ChevronRight size={17} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeSection === "upload" && (
              <section className="max-w-4xl space-y-7">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                    Catalog Management
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold">
                    Upload Product
                  </h2>
                  <p className="mt-2 text-sm text-zinc-500">
                    Create and publish a new digital edition.
                  </p>
                </div>

                {uploadStatus && (
                  <div
                    className={`flex items-center gap-3 rounded-xl border p-4 text-sm ${
                      uploadStatus.type === "success"
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                        : "border-red-500/20 bg-red-500/10 text-red-300"
                    }`}
                  >
                    {uploadStatus.type === "success" ? (
                      <CheckCircle2 size={19} />
                    ) : (
                      <AlertCircle size={19} />
                    )}
                    {uploadStatus.message}
                  </div>
                )}

                <form onSubmit={handlePublish} className="space-y-6">
                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 sm:p-7">
                    <h3 className="font-semibold">Product Information</h3>
                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                      <label className="space-y-2 sm:col-span-2">
                        <span className="text-xs text-zinc-400">Product Title</span>
                        <input
                          value={title}
                          onChange={(event) => setTitle(event.target.value)}
                          required
                          placeholder="Enter product title"
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none focus:border-white/30"
                        />
                      </label>

                      <label className="space-y-2 sm:col-span-2">
                        <span className="text-xs text-zinc-400">Description</span>
                        <textarea
                          value={description}
                          onChange={(event) => setDescription(event.target.value)}
                          rows={3}
                          placeholder="Describe this edition..."
                          className="w-full resize-y rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none focus:border-white/30"
                        />
                      </label>

                      <label className="space-y-2">
                        <span className="text-xs text-zinc-400">Price (USD)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={price}
                          onChange={(event) => setPrice(event.target.value)}
                          disabled={isFree}
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none focus:border-white/30 disabled:opacity-40"
                        />
                      </label>

                      <label className="flex items-center gap-3 self-end rounded-xl border border-white/10 bg-[#09090b] px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isFree}
                          onChange={(event) => setIsFree(event.target.checked)}
                          className="h-4 w-4 accent-white"
                        />
                        <span className="text-sm text-zinc-300">Free Product</span>
                      </label>

                      <label className="space-y-2">
                        <span className="text-xs text-zinc-400">Category</span>
                        <select
                          value={category}
                          onChange={(event) => setCategory(event.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none"
                        >
                          <option>Obsidian</option>
                          <option>Architectural</option>
                          <option>Atmospheric</option>
                          <option>Abstract</option>
                        </select>
                      </label>

                      <label className="space-y-2">
                        <span className="text-xs text-zinc-400">Resolution</span>
                        <input
                          value={resolution}
                          onChange={(event) => setResolution(event.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none"
                        />
                      </label>

                      <label className="space-y-2">
                        <span className="text-xs text-zinc-400">Color Palette</span>
                        <input
                          value={color}
                          onChange={(event) => setColor(event.target.value)}
                          placeholder="Black, Purple"
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none"
                        />
                      </label>

                      <label className="space-y-2">
                        <span className="text-xs text-zinc-400">Device</span>
                        <select
                          value={device}
                          onChange={(event) => setDevice(event.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none"
                        >
                          <option>Mobile</option>
                          <option>Desktop</option>
                        </select>
                      </label>

                      <label className="space-y-2 sm:col-span-2">
                        <span className="text-xs text-zinc-400">SEO Keywords</span>
                        <input
                          value={seoTags}
                          onChange={(event) => setSeoTags(event.target.value)}
                          placeholder="4K, Obsidian, Minimal"
                          className="w-full rounded-xl border border-white/10 bg-[#09090b] px-4 py-3 text-sm outline-none focus:border-white/30"
                        />
                        <span className="text-[11px] text-zinc-600">
                          Separate keywords with commas.
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 sm:p-7">
                    <h3 className="font-semibold">Product Assets</h3>
                    <p className="mt-2 text-xs text-zinc-500">
                      Upload one original wallpaper. Previews are generated automatically for the selected device.
                    </p>

                    <div className="mt-6">
                      <label className="block cursor-pointer rounded-xl border border-dashed border-white/15 bg-[#09090b] p-5 transition hover:border-white/40">
                        <div className="flex items-center gap-3">
                          <Package size={20} className="text-zinc-400" />
                          <div>
                            <p className="text-sm font-medium">4K Master Wallpaper</p>
                            <p className="mt-1 text-[11px] text-zinc-500">
                              Original downloadable image. Upload only one file.
                            </p>
                          </div>
                        </div>
                        <p className="mt-5 truncate text-xs text-zinc-400">
                          {vaultFile?.name || "Choose your wallpaper"}
                        </p>
                        <input
                          type="file"
                          accept="image/*"
                          required
                          onChange={(event) => setVaultFile(event.target.files?.[0] ?? null)}
                          className="mt-4 block w-full text-xs text-zinc-500 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-black"
                        />
                      </label>
                    </div>

                    {generatingPreviews && (
                      <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090b] p-4 text-sm text-zinc-300">
                        <RefreshCw size={17} className="animate-spin" />
                        Generating device previews...
                      </div>
                    )}

                    {generatedPreviewUrls && (
                      <div className="mt-6 grid gap-5 sm:grid-cols-2">
                        <div className="rounded-xl border border-white/10 bg-[#09090b] p-4">
                          <p className="mb-3 text-sm font-medium">Main Preview</p>
                          <p className="mb-3 text-[11px] text-zinc-500">
                            {device === "Desktop" ? "16:9 Desktop Preview" : "9:16 Mobile Preview"}
                          </p>
                          <img
                            src={generatedPreviewUrls.main}
                            alt="Generated main preview"
                            className={`w-full rounded-lg ${device === "Desktop" ? "aspect-video" : "mx-auto aspect-[9/16] max-w-[220px]"} object-cover`}
                          />
                        </div>
                        {generatedPreviewUrls.secondary && (
                          <div className="rounded-xl border border-white/10 bg-[#09090b] p-4">
                            <p className="mb-3 text-sm font-medium">
                              {device === "Desktop" ? "MacBook Mockup" : "iPhone Lock Screen"}
                            </p>
                            <p className="mb-3 text-[11px] text-zinc-500">
                              Automatically generated from the master wallpaper.
                            </p>
                            <img
                              src={generatedPreviewUrls.secondary}
                              alt={device === "Desktop" ? "Generated MacBook mockup" : "Generated iPhone lock screen"}
                              className="mx-auto max-h-[420px] w-full rounded-lg object-contain"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={uploading || generatingPreviews || !generatedAssets}
                    className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw size={17} className="animate-spin" />
                        Publishing Product...
                      </>
                    ) : (
                      <>
                        <Upload size={17} />
                        Publish Product
                      </>
                    )}
                  </button>
                </form>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
                                
