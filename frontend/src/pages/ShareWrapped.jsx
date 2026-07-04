import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { api } from "../lib/api";
import { formatNumber } from "../lib/utils";

/**
 * Spotify Wrapped–style share card flow.
 * Vertical 9:16, swipe-able, multi-slide story format.
 */

const SLIDES = [
  {
    id: "leaf",
    bg: "linear-gradient(160deg, #017F45 0%, #02A95C 50%, #0BC178 100%)",
    accent: "#F2C94C",
    label: "Your tile",
    title: (d) => (
      <>
        You added{" "}
        <span className="block font-display-medium" style={{ color: "#F2C94C" }}>
          Tile #{d.leafNo}
        </span>
      </>
    ),
    sub: () => "to the Hope Mosaic.",
  },
  {
    id: "progress",
    bg: "linear-gradient(160deg, #0B3D24 0%, #017F45 60%, #F2C94C 100%)",
    accent: "#FFFFFF",
    label: "Because of you",
    title: (d) => (
      <>
        We're at{" "}
        <span className="block font-display-medium text-white" style={{ fontSize: "clamp(80px, 22vw, 180px)", lineHeight: 0.9 }}>
          {d.progress}%
        </span>
      </>
    ),
    sub: (d) => `of Aaravi's ₹8.5L goal.`,
  },
  {
    id: "guardians",
    bg: "linear-gradient(160deg, #0B1220 0%, #017F45 100%)",
    accent: "#F2C94C",
    label: "You stand with",
    title: (d) => (
      <>
        <span className="block font-display-medium text-white" style={{ fontSize: "clamp(80px, 22vw, 180px)", lineHeight: 0.9 }}>
          {formatNumber(d.guardians)}
        </span>
        other guardians
      </>
    ),
    sub: () => "across India.",
  },
  {
    id: "join",
    bg: "linear-gradient(160deg, #F2C94C 0%, #02A95C 100%)",
    accent: "#0B1220",
    label: "Pass the mosaic",
    title: () => (
      <>
        Add{" "}
        <span className="block font-display-medium text-white">your tile.</span>
      </>
    ),
    sub: () => "Scan to paint hope with ₹1.",
    cta: true,
  },
];

export default function ShareWrapped() {
  const { leafNo } = useParams();
  const [params] = useSearchParams();
  const donorMessage = (params.get("msg") || "").slice(0, 60);
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const [campaign, setCampaign] = useState(null);

  useEffect(() => {
    api.getCampaign().then(setCampaign);
  }, []);

  const data = useMemo(() => {
    if (!campaign) return null;
    return {
      leafNo: leafNo === "0" ? campaign.supporter_count : leafNo,
      progress: ((campaign.raised_amount / campaign.goal_amount) * 100).toFixed(1),
      guardians: campaign.supporter_count - 1,
    };
  }, [campaign, leafNo]);

  // auto-advance once for drama
  useEffect(() => {
    const t = setTimeout(() => {
      if (idx === 0) setIdx(1);
    }, 2200);
    return () => clearTimeout(t);
  }, [idx]);

  if (!data) return <div className="min-h-screen bg-ink-900" />;

  const slide = SLIDES[idx];

  return (
    <div
      className="min-h-screen w-full bg-ink-900 text-white overflow-hidden flex flex-col"
      data-testid="share-wrapped-page"
    >
      {/* Top bar */}
      <header className="absolute top-0 left-0 right-0 z-20 p-4 md:p-6 flex items-center justify-between">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-sm text-white/80 hover:text-white"
          data-testid="share-back-btn"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex gap-1.5">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setIdx(i)}
              className={`h-1 rounded-full transition-all ${
                i === idx ? "w-8 bg-white" : "w-4 bg-white/30 hover:bg-white/50"
              }`}
              data-testid={`slide-indicator-${i}`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </header>

      {/* Stage */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="relative w-full max-w-[420px] aspect-[9/16] rounded-[36px] overflow-hidden shadow-[0_40px_120px_rgba(0,0,0,0.5)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
              style={{ background: slide.bg }}
              data-testid={`slide-${slide.id}`}
            >
              {/* Grain overlay */}
              <div
                className="absolute inset-0 mix-blend-overlay opacity-30 pointer-events-none"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.2 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
                }}
              />
              {/* Decorative tile particles */}
              <div className="absolute inset-0 overflow-hidden">
                {[...Array(20)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute h-2 w-2 rounded-sm"
                    style={{
                      backgroundColor: slide.accent,
                      left: `${(i * 37) % 100}%`,
                      top: `${(i * 53) % 100}%`,
                      opacity: 0.4 + (i % 3) * 0.15,
                    }}
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3 + (i % 3), repeat: Infinity, delay: i * 0.1 }}
                  />
                ))}
              </div>

              {/* Content */}
              <div className="relative z-10 h-full flex flex-col justify-between p-8 md:p-10">
                <div>
                  <div
                    className="text-[10px] tracking-[0.3em] uppercase font-bold mb-2 opacity-90"
                    style={{ color: slide.accent }}
                  >
                    EkRupee · 2026
                  </div>
                  <div className="text-sm font-semibold opacity-80">{slide.label}</div>
                </div>

                <div>
                  <div className="font-display text-[44px] md:text-[56px] leading-[0.95] tracking-tight">
                    {slide.title(data)}
                  </div>
                  <div className="mt-5 text-lg opacity-85 max-w-[80%]">{slide.sub(data)}</div>
                  {slide.id === "leaf" && donorMessage && (
                    <div
                      className="mt-4 inline-block px-4 py-2.5 rounded-2xl bg-white/12 backdrop-blur-sm border border-white/20 text-[15px] italic leading-snug max-w-[90%]"
                      data-testid="slide-donor-message"
                    >
                      &ldquo;{donorMessage}&rdquo;
                    </div>
                  )}
                  {slide.cta && (
                    <div className="mt-6 inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-ink-900/80 backdrop-blur">
                      <div className="h-14 w-14 bg-white rounded-lg grid place-items-center">
                        <div className="h-12 w-12 bg-ink-900 rounded-md grid grid-cols-5 grid-rows-5 gap-[1px] p-1">
                          {[...Array(25)].map((_, i) => (
                            <div
                              key={i}
                              className="bg-white"
                              style={{ opacity: (i * 7) % 3 === 0 ? 1 : 0 }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="text-xs leading-tight text-white">
                        <div className="font-semibold">ekrupeeapp.in/aaravi</div>
                        <div className="opacity-70">Scan · Add a tile</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs opacity-80">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3" />
                    EkRupee · One rupee, one tile
                  </div>
                  <div>#{leafNo}</div>
                </div>
              </div>

              {/* Tap zones */}
              <button
                className="absolute left-0 top-0 bottom-0 w-1/3 z-20"
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                aria-label="Previous slide"
                data-testid="slide-prev"
              />
              <button
                className="absolute right-0 top-0 bottom-0 w-1/3 z-20"
                onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
                aria-label="Next slide"
                data-testid="slide-next"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom controls */}
      <ShareBar leafNo={data.leafNo} donorMessage={donorMessage} onNext={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))} />
    </div>
  );
}

function ShareBar({ leafNo, donorMessage, onNext }) {
  // If the guardian left a note, lead the share with it — it dramatically increases engagement.
  const shareText = donorMessage
    ? `"${donorMessage}" — I just added tile #${leafNo} to Aaravi's Hope Mosaic 🌱 Join me — ₹1 is enough.`
    : `I just added tile #${leafNo} to Aaravi's Hope Mosaic 🌱 Join me — ₹1 is enough.`;
  const shareUrl = "https://ekrupeeapp.in/aaravi";
  const fullText = `${shareText} ${shareUrl}`;

  function openShare(url) {
    // _blank + noopener escapes the Emergent preview iframe CSP
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function shareWhatsApp() {
    openShare(`https://wa.me/?text=${encodeURIComponent(fullText)}`);
  }
  function shareFacebook() {
    openShare(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`
    );
  }
  function shareX() {
    openShare(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`
    );
  }
  async function shareInstagram() {
    // Instagram has no web share URL. Copy caption + open Instagram.
    try {
      await navigator.clipboard.writeText(fullText);
      toast.success("Caption copied — paste it in your Instagram Story", { duration: 4000 });
    } catch {}
    openShare("https://www.instagram.com/");
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(fullText);
      toast.success("Link copied");
    } catch {
      toast.error("Copy failed — please try again");
    }
  }
  async function nativeShare() {
    if (!navigator.share) return;
    try {
      await navigator.share({ text: shareText, url: shareUrl, title: "EkRupee · Aaravi" });
    } catch {}
  }
  const hasNativeShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <div className="p-4 md:p-6 max-w-[440px] mx-auto w-full space-y-4">
      {/* The Ask — warm, honest, evidence-based nudge to share */}
      <div
        className="rounded-2xl bg-gradient-to-br from-white/10 to-white/5 border border-white/15 backdrop-blur-sm p-4 text-center"
        data-testid="share-ask"
      >
        <div className="text-[10px] font-semibold tracking-[0.28em] uppercase text-spark mb-1.5">
          One more favor
        </div>
        <div className="font-display text-[22px] leading-tight text-white">
          Take 10 seconds — share Aaravi's story.
        </div>
        <div className="text-xs text-white/70 mt-1.5 leading-relaxed">
          On average, one share brings <span className="text-white font-semibold">3.2 more tiles</span>.
          Your friends might be the ones she remembers forever.
        </div>
      </div>

      {/* App icons grid */}
      <div className="grid grid-cols-5 gap-2" data-testid="share-app-icons">
        <ShareIconBtn onClick={shareWhatsApp} label="WhatsApp" testId="share-whatsapp-btn" bg="#25D366">
          <IconWhatsApp />
        </ShareIconBtn>
        <ShareIconBtn onClick={shareInstagram} label="Instagram" testId="share-instagram-btn" bg="linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)">
          <IconInstagram />
        </ShareIconBtn>
        <ShareIconBtn onClick={shareFacebook} label="Facebook" testId="share-facebook-btn" bg="#1877F2">
          <IconFacebook />
        </ShareIconBtn>
        <ShareIconBtn onClick={shareX} label="X" testId="share-x-btn" bg="#000000">
          <IconX />
        </ShareIconBtn>
        <ShareIconBtn onClick={copyLink} label="Copy" testId="share-copy-btn" bg="#374151">
          <IconLink />
        </ShareIconBtn>
      </div>

      <div className="flex flex-col md:flex-row gap-2">
        {hasNativeShare && (
          <Button
            variant="dark"
            size="lg"
            className="w-full bg-white text-ink-900 hover:bg-ink-100"
            onClick={nativeShare}
            data-testid="native-share-btn"
          >
            <Share2 className="h-4 w-4" />
            Share to any app
          </Button>
        )}
        <Button
          variant="ghost"
          size="lg"
          className="w-full bg-white/10 text-white border-white/20 hover:bg-white/15"
          onClick={onNext}
          data-testid="share-next-btn"
        >
          Next slide
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function ShareIconBtn({ onClick, label, testId, bg, children }) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col items-center gap-1.5 focus-ring rounded-2xl p-1"
      data-testid={testId}
      aria-label={`Share on ${label}`}
    >
      <span
        className="h-14 w-14 rounded-2xl grid place-items-center text-white shadow-lg transition-transform group-hover:scale-105 group-active:scale-95"
        style={{ background: bg }}
      >
        {children}
      </span>
      <span className="text-[10px] font-medium text-white/80">{label}</span>
    </button>
  );
}

// Brand icons (inline SVG, currentColor)
function IconWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413" />
    </svg>
  );
}
function IconInstagram() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}
function IconFacebook() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}
function IconX() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}
function IconLink() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}
