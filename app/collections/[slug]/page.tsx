"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase, ADMIN_EMAIL } from "@/lib/supabase";
import { trackEvent } from "@/lib/analytics";
import {
  ArrowLeft,
  Download,
  Lock,
  Loader2,
  Mail,
  CheckCircle2,
  Flashlight,
  Camera,
} from "lucide-react";

type Collection = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  price: number | string;
  category?: string | null;
  style?: string | null;
  resolution?: string | null;
  preview_url: string | null;
  vault_path: string | null;
  is_free?: boolean;
  device?: string | null;
  color?: string | null;
};

export default function ProductPage() {
  const params = useParams();
  const slug =
    typeof params.slug === "string" ? params.slug : "";

  const [product, setProduct] = useState<Collection | null>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const trackedProductRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      trackedProductRef.current = null;
      setLoading(true);
      setProduct(null);

      const { data: productData, error } = await supabase
        .from("collections")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (!active) return;

      if (error || !productData) {
        setProduct(null);
      } else {
        setProduct(productData as Collection);
      }

      setLoading(false);
    }

    if (slug) loadProduct();

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!product || product.slug !== slug) {
      return;
    }

    const visitKey = `${product.id}:${slug}`;

    if (trackedProductRef.current === visitKey) {
      return;
    }

    trackedProductRef.current = visitKey;

    void trackEvent(
      "product_view",
      `/collections/${product.slug}`,
      product.id
    );
  }, [product, slug]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const isAdmin =
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const canDownload = Boolean(product?.is_free) || isAdmin;

  async function handleDownload() {
    if (!product?.vault_path) {
      alert("Yükləmə faylı tapılmadı.");
      return;
    }

    if (!user) {
      setMessage("Yükləmək üçün əvvəlcə e-poçt ünvanınla daxil ol.");
      return;
    }

    if (!canDownload) {
      setMessage("Bu məhsulun satınalma sistemi hələ aktiv deyil.");
      return;
    }

    setDownloading(true);

    try {
      const { data, error } = await supabase.storage
        .from("vault-4k")
        .createSignedUrl(product.vault_path, 60);

      if (error || !data?.signedUrl) {
        throw error || new Error("Yükləmə linki yaradılmadı.");
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error: any) {
      alert(error.message || "Yükləmə zamanı xəta baş verdi.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleLogin() {
    if (!email.trim()) {
      setMessage("E-poçt ünvanını daxil et.");
      return;
    }

    setSending(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Giriş linki e-poçt ünvanına göndərildi.");
    }

    setSending(false);
  }

  if (loading) {
    return (
      <main className="status-page">
        <Loader2 className="spin" size={30} />
        <p>Məhsul yüklənir...</p>

        <style jsx>{`
          .status-page {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #4d1821;
            color: #f5e9e7;
            gap: 14px;
          }

          .spin {
            animation: spin 1s linear infinite;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="status-page">
        <h1>Product not found</h1>
        <p>Bu məhsul mövcud deyil və ya silinib.</p>
        <Link href="/">Ana səhifəyə qayıt</Link>

        <style jsx>{`
          .status-page {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #4d1821;
            color: #f5e9e7;
            gap: 14px;
            text-align: center;
            padding: 24px;
          }

          a {
            color: #e6b8a7;
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="product-page">
      <header className="header">
        <Link href="/" className="back-link">
          <ArrowLeft size={17} />
          Back to collection
        </Link>

        <span className="brand">AURAFORM</span>
        <span className="edition">VISUAL EDITIONS</span>
      </header>

      <section className="product-layout">
        <div className="visual-column">
          <div className="section-label">
            01 — MAIN PREVIEW
          </div>

          <div className="main-preview">
            {product.preview_url ? (
              <img
                src={product.preview_url}
                alt={product.title}
              />
            ) : (
              <div className="no-preview">
                Preview unavailable
              </div>
            )}
          </div>

          <div className="section-label mockup-label">
            02 — IPHONE LOCK SCREEN
          </div>

          <div className="mockup-area">
            <div className="device-stage">
              <div className="side-phone side-phone-left">
                <div className="side-phone-frame">
                  <div className="side-phone-screen">
                    {product.preview_url && (
                      <img
                        src={product.preview_url}
                        alt=""
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="side-phone side-phone-right">
                <div className="side-phone-frame">
                  <div className="side-phone-screen">
                    {product.preview_url && (
                      <img
                        src={product.preview_url}
                        alt=""
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="phone">
                <div className="phone-buttons">
                  <span className="action-button" />
                  <span className="volume-up" />
                  <span className="volume-down" />
                  <span className="power-button" />
                </div>

                <div className="phone-frame">
                  <div className="phone-bezel">
                    <div className="phone-screen">
                      {product.preview_url && (
                        <img
                          src={product.preview_url}
                          alt="iPhone lock screen preview"
                          className="wallpaper"
                        />
                      )}

                      <div className="screen-shade" />

                      <div className="status-bar">
                        <span>9:41</span>
                        <div className="status-icons">
                          <span className="signal">
                            <i />
                            <i />
                            <i />
                            <i />
                          </span>
                          <span className="wifi">⌁</span>
                          <span className="battery">
                            <i />
                          </span>
                        </div>
                      </div>

                      <div className="dynamic-island">
                        <span />
                      </div>

                      <div className="lock-content">
                        <div className="lock-date">
                          Sat 11 Nov
                        </div>

                        <div className="lock-time">
                          09:11
                        </div>
                      </div>

                      <div className="lock-bottom">
                        <div className="lock-shortcut">
                          <Flashlight size={19} strokeWidth={2.1} />
                        </div>

                        <div className="lock-shortcut">
                          <Camera size={19} strokeWidth={2.1} />
                        </div>
                      </div>

                      <div className="home-indicator" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="mockup-note">
            Illustrative device preview. The original wallpaper
            file remains unchanged.
          </p>
        </div>

        <div className="details-column"> 
          TypeScript
          <div className="eyebrow">
            AURAFORM / DIGITAL EDITION
          </div>

          <h1>{product.title}</h1>

          <div className="meta">
            {product.category || product.style || "Visual Edition"}
            {product.resolution && (
              <span> · {product.resolution}</span>
            )}
          </div>

          <div className="price">
            {product.is_free
              ? "FREE"
              : `$${Number(product.price).toFixed(2)}`}
          </div>

          <div className="line" />

          <h3>About this edition</h3>

          <p className="description">
            {product.description ||
              "A carefully selected visual edition from AURAFORM."}
          </p>

          <div className="specifications">
            <div>
              <span>FORMAT</span>
              <strong>4K UHD</strong>
            </div>

            <div>
              <span>EDITION</span>
              <strong>Digital Download</strong>
            </div>

            {product.device && (
              <div>
                <span>DEVICE</span>
                <strong>{product.device}</strong>
              </div>
            )}

            {product.color && (
              <div>
                <span>COLOR</span>
                <strong>{product.color}</strong>
              </div>
            )}
          </div>

          {canDownload ? (
            <button
              className="primary-button"
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? (
                <Loader2 className="spin" size={18} />
              ) : (
                <Download size={18} />
              )}

              {downloading
                ? "Preparing..."
                : "Download 4K Edition"}
            </button>
          ) : (
            <div className="locked-panel">
              <Lock size={18} />

              <div>
                <strong>Vault Access</strong>
                <p>Purchase system coming soon.</p>
              </div>
            </div>
          )}

          {!user && (
            <div className="login-panel">
              <div className="login-title">
                <Mail size={17} />
                <strong>Vault Access</strong>
              </div>

              <p>
                Sign in with your email to access available
                downloads.
              </p>

              <input
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <button
                className="login-button"
                onClick={handleLogin}
                disabled={sending}
              >
                {sending ? "Sending..." : "Send login link"}
              </button>
            </div>
          )}

          {message && (
            <div className="message">
              {message.includes("göndərildi") && (
                <CheckCircle2 size={16} />
              )}
              {message}
            </div>
          )}

          <div className="bottom-note">
            <Lock size={13} />
            Secure digital access · Original 4K file
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>AURAFORM</span>
        <span>VISUAL EDITIONS © 2026</span>
      </footer>

      <style jsx>{`
        .product-page {
          min-height: 100vh;
          background: #4d1821;
          color: #f4e9e5;
          padding: 0 6%;
          overflow: hidden;
        }

        .header {
          height: 86px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255,255,255,.13);
        }

        .back-link {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #d8c2bd;
          text-decoration: none;
          font-size: 12px;
        }

        .brand {
          font-size: 22px;
          letter-spacing: 5px;
          font-weight: 600;
        }

        .edition {
          font-size: 9px;
          letter-spacing: 2px;
          color: #c9aaa5;
        }

        .product-layout {
          max-width: 1200px;
          margin: 65px auto 90px;
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(300px, .8fr);
          gap: 75px;
          align-items: start;
        }

        .section-label,
        .eyebrow {
          font-size: 10px;
          letter-spacing: 2px;
          color: #d1aaa3;
          margin-bottom: 19px;
        }

        .main-preview {
          background: #351017;
          border: 1px solid rgba(255,255,255,.13);
          padding: 12px;
          border-radius: 5px;
          min-height: 180px;
          display: flex;
          justify-content: center;
        }

        .main-preview img {
          width: 100%;
          max-height: 620px;
          object-fit: contain;
          display: block;
        }

        .no-preview {
          padding: 80px 20px;
          color: #c9aaa5;
        }

        .mockup-label {
          margin-top: 55px;
        }

        .mockup-area {
          min-height: 650px;
          display: flex;
          justify-content: center;
          align-items: center;
          background:
            radial-gradient(
              ellipse at center,
              rgba(150, 91, 98, .32),
              rgba(77, 24, 33, 0) 70%
            );
          padding: 35px 0;
          overflow: hidden;
        }

        .device-stage {
          position: relative;
          width: 100%;
          max-width: 570px;
          height: 570px;
          display: flex;
          align-items: center;
          justify-content: center;
          perspective: 1200px;
        }

        .phone {
          position: relative;
          z-index: 3;
          width: 260px;
          height: 535px;
          flex-shrink: 0;
          filter: drop-shadow(0 28px 35px rgba(0,0,0,.48));
        }

        .phone-frame {
          position: absolute;
          inset: 0;
          padding: 5px;
          border-radius: 47px;
          background:
            linear-gradient(
              125deg,
              #f0eee9 0%,
              #77746f 8%,
              #252525 17%,
              #b8b5ad 48%,
              #56534f 72%,
              #e5e1d9 92%,
              #77736d 100%
            );
          border: 1px solid rgba(255,255,255,.5);
          box-shadow:
            inset 0 0 0 1px rgba(0,0,0,.65),
            inset 1px 0 2px rgba(255,255,255,.5),
            0 0 0 1px rgba(0,0,0,.4);
        }

        .phone-bezel {
          position: relative;
          width: 100%;
          height: 100%;
          padding: 4px;
          border-radius: 42px;
          background: #080808;
          box-shadow:
            inset 0 0 0 1px #303030,
            inset 0 0 8px rgba(0,0,0,.9);
        }

        .phone-screen {
          position: relative;
          width: 100%;
          height: 100%;
          overflow: hidden;
          border-radius: 38px;
          background: #171717;
          isolation: isolate;
        }

        .phone-buttons span {
          position: absolute;
          z-index: 4;
          display: block;
          background: linear-gradient(
            90deg,
            #55514c,
            #c8c4bc,
            #68645e
          );
          border: 1px solid rgba(0,0,0,.65);
        }

        .action-button {
          left: -3px;
          top: 93px;
          width: 3px;
          height: 25px;
          border-radius: 3px 0 0 3px;
        }

        .volume-up {
          left: -3px;
          top: 145px;
          width: 3px;
          height: 43px;
          border-radius: 3px 0 0 3px;
        }

        .volume-down {
          left: -3px;
          top: 198px;
          width: 3px;
          height: 43px;
          border-radius: 3px 0 0 3px;
        }

        .power-button {
          right: -3px;
          top: 160px;
          width: 3px;
          height: 65px;
          border-radius: 0 3px 3px 0;
        }

        .wallpaper {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: #111;
          display: block;
          z-index: 0;
        }

        .screen-shade {
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
          background: linear-gradient(
            180deg,
            rgba(0,0,0,.2) 0%,
            transparent 27%,
            transparent 68%,
            rgba(0,0,0,.2) 100%
          );
        }

        .status-bar {
          position: absolute;
          top: 15px;
          left: 25px;
          right: 25px;
          z-index: 4;
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: white;
          font-family:
            -apple-system,
            BlinkMacSystemFont,
            "SF Pro Text",
            "SF Pro Display",
            sans-serif;
          font-size: 10px;
          font-weight: 700;
        }

        .status-icons {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .signal {
          display: flex;
          align-items: end;
          gap: 1px;
          height: 10px;
        }

        .signal i {
          display: block;
          width: 2px;
          border-radius: 2px;
          background: white;
        }

        .signal i:nth-child(1) { height: 4px; }
        .signal i:nth-child(2) { height: 6px; }
        .signal i:nth-child(3) { height: 8px; }
        .signal i:nth-child(4) { height: 10px; }

        .wifi {
          font-size: 15px;
          line-height: 10px;
          transform: rotate(90deg);
        }

        .battery {
          position: relative;
          width: 15px;
          height: 8px;
          border: 1px solid white;
          border-radius: 2px;
          padding: 1px;
        }

        .battery::after {
          content: "";
          position: absolute;
          right: -3px;
          top: 2px;
          width: 2px;
          height: 3px;
          background: white;
          border-radius: 0 2px 2px 0;
        }

        .battery i {
          display: block;
          width: 80%;
          height: 100%;
          background: white;
          border-radius: 1px;
        }

        .dynamic-island {
          position: absolute;
          top: 10px;
          left: 50%;
          transform: translateX(-50%);
          width: 83px;
          height: 23px;
          border-radius: 20px;
          background: #020202;
          z-index: 5;
          box-shadow: 0 0 0 1px rgba(255,255,255,.04);
        }

        .dynamic-island span {
          position: absolute;
          right: 9px;
          top: 7px;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #171b28;
          box-shadow: inset 0 0 2px #405070;
        }

        .lock-content {
          position: absolute;
          top: 21%;
          width: 100%;
          text-align: center;
          color: white;
          z-index: 3;
          text-shadow: 0 2px 14px rgba(0,0,0,.55);
          font-family:
            -apple-system,
            BlinkMacSystemFont,
            "SF Pro Display",
            "SF Pro Text",
            sans-serif;
        }

        .lock-date {
          font-size: 14px;
          font-weight: 700;
          letter-spacing: -.25px;
          margin-bottom: 0;
        }

        .lock-time {
          font-size: 72px;
          line-height: 1.04;
          font-weight: 700;
          letter-spacing: -4px;
          font-variant-numeric: tabular-nums;
        }

        .lock-bottom {
          position: absolute;
          bottom: 33px;
          left: 25px;
          right: 25px;
          z-index: 4;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .lock-shortcut {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          background: rgba(30,30,30,.52);
          border: 1px solid rgba(255,255,255,.4);
          backdrop-filter: blur(12px);
        }

        .home-indicator {
          position: absolute;
          bottom: 9px;
          left: 50%;
          transform: translateX(-50%);
          width: 90px;
          height: 4px;
          border-radius: 10px;
          background: white;
          z-index: 5;
        }

        .side-phone {
          position: absolute;
          width: 225px;
          height: 465px;
          top: 52px;
          opacity: .76;
          filter: blur(.15px) drop-shadow(0 20px 25px rgba(0,0,0,.35));
          z-index: 1;
        }

        .side-phone-left {
          left: 1%;
          transform: translateX(-13%) rotate(-10deg) scale(.84);
        }

        .side-phone-right {
          right: 1%;
          transform: translateX(13%) rotate(10deg) scale(.84);
        }

        .side-phone-frame {
          width: 100%;
          height: 100%;
          padding: 6px;
          border-radius: 42px;
          background: linear-gradient(
            135deg,
            #d0ccc4,
            #393633 25%,
            #aaa69e 55%,
            #34312e 85%,
            #c4c0b8
          );
          border: 1px solid rgba(255,255,255,.35);
        }

        .side-phone-screen {
          width: 100%;
          height: 100%;
          overflow: hidden;
          border-radius: 36px;
          background: #171717;
          border: 3px solid #080808;
        }

        .side-phone-screen img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
              }
        .side-phone-screen img {
                  width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .mockup-note {
          font-size: 10px;
          color: #c9aaa5;
          text-align: center;
          margin-top: 5px;
        }

        .details-column {
          position: sticky;
          top: 35px;
          padding-top: 30px;
        }

        h1 {
          font-size: clamp(32px, 4vw, 48px);
          line-height: 1.12;
          font-weight: 400;
          letter-spacing: -1.5px;
          margin: 0 0 14px;
        }

        .meta {
          color: #c9aaa5;
          font-size: 12px;
        }

        .price {
          font-size: 30px;
          margin: 35px 0;
          font-weight: 400;
        }

        .line {
          height: 1px;
          background: rgba(255,255,255,.16);
          margin-bottom: 30px;
        }

        h3 {
          font-size: 14px;
          font-weight: 500;
          margin-bottom: 12px;
        }

        .description {
          font-size: 13px;
          line-height: 1.9;
          color: #d5bfba;
          white-space: pre-wrap;
        }

        .specifications {
          margin: 35px 0;
          border-top: 1px solid rgba(255,255,255,.14);
        }

        .specifications div {
          display: flex;
          justify-content: space-between;
          padding: 15px 0;
          border-bottom: 1px solid rgba(255,255,255,.14);
          gap: 15px;
        }

        .specifications span {
          font-size: 9px;
          letter-spacing: 1.5px;
          color: #c9aaa5;
        }

        .specifications strong {
          font-size: 11px;
          font-weight: 500;
          text-align: right;
        }

        .primary-button {
          width: 100%;
          min-height: 54px;
          background: #f1e6df;
          color: #351017;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          font-size: 12px;
          cursor: pointer;
          letter-spacing: .5px;
        }

        .primary-button:disabled,
        .login-button:disabled {
          opacity: .6;
          cursor: wait;
        }

        .locked-panel {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 18px;
          border: 1px solid rgba(255,255,255,.2);
          color: #e9d8d3;
        }

        .locked-panel strong {
          font-size: 12px;
        }

        .locked-panel p {
          font-size: 11px;
          color: #c9aaa5;
          margin: 5px 0 0;
        }

        .login-panel {
          margin-top: 25px;
          padding: 20px;
          background: rgba(35,8,14,.35);
          border: 1px solid rgba(255,255,255,.13);
        }

        .login-title {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 12px;
        }

        .login-panel p {
          font-size: 11px;
          line-height: 1.7;
          color: #c9aaa5;
        }

        .login-panel input {
          width: 100%;
          height: 43px;
          background: rgba(0,0,0,.2);
          border: 1px solid rgba(255,255,255,.2);
          color: white;
          padding: 0 12px;
          outline: none;
          margin: 8px 0;
        }

        .login-button {
          width: 100%;
          height: 42px;
          background: transparent;
          color: #f4e9e5;
          border: 1px solid rgba(255,255,255,.35);
          cursor: pointer;
          font-size: 11px;
        }

        .message {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 16px;
          font-size: 11px;
          color: #ead0c9;
          line-height: 1.6;
        }

        .bottom-note {
          display: flex;
          gap: 8px;
          align-items: center;
          justify-content: center;
          margin-top: 25px;
          color: #c9aaa5;
          font-size: 10px;
        }

        .footer {
          min-height: 85px;
          border-top: 1px solid rgba(255,255,255,.13);
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #c9aaa5;
          font-size: 9px;
          letter-spacing: 2px;
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 800px) {
          .product-page {
            padding: 0 20px;
          }

          .header {
            height: 70px;
          }

          .brand {
            font-size: 17px;
            letter-spacing: 3px;
          }

          .edition {
            display: none;
          }

          .product-layout {
            grid-template-columns: 1fr;
            gap: 35px;
            margin: 35px auto 60px;
          }

          .details-column {
            position: static;
            padding-top: 0;
          }

          .main-preview img {
            max-height: 540px;
          }

          .mockup-area {
            min-height: 570px;
            padding: 20px 0;
          }

          .device-stage {
            height: 520px;
            transform: scale(.92);
          }

          .phone {
            width: 245px;
            height: 505px;
          }

          .side-phone {
            width: 205px;
            height: 425px;
            top: 48px;
          }

          .side-phone-left {
            left: -4%;
            transform: translateX(-12%) rotate(-10deg) scale(.82);
          }

          .side-phone-right {
            right: -4%;
            transform: translateX(12%) rotate(10deg) scale(.82);
          }

          .footer {
            font-size: 8px;
          }
        }

        @media (max-width: 390px) {
          .device-stage {
            transform: scale(.82);
            width: 115%;
            margin-left: -7.5%;
          }

          .mockup-area {
            min-height: 510px;
          }

          .lock-time {
            font-size: 66px;
          }
        }
      `}</style>
    </main>
  );
      }
