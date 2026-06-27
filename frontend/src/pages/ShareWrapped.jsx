import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Share2, Sparkles } from "lucide-react";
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
                        <div className="font-semibold">ekrupee.in/aaravi</div>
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
      <div className="p-4 md:p-6 flex flex-col md:flex-row items-center justify-center gap-3 max-w-[420px] mx-auto w-full">
        <Button
          variant="dark"
          size="lg"
          className="w-full bg-white text-ink-900 hover:bg-ink-100"
          onClick={() => {
            const url = `https://wa.me/?text=${encodeURIComponent(
              `I just added tile #${data.leafNo} to Aaravi's Hope Mosaic 🌱 Join me — ₹1 is enough. ekrupee.in/aaravi`
            )}`;
            window.open(url, "_blank");
          }}
          data-testid="share-whatsapp-btn"
        >
          <Share2 className="h-4 w-4" />
          Share on WhatsApp
        </Button>
        <Button
          variant="ghost"
          size="lg"
          className="w-full bg-white/10 text-white border-white/20 hover:bg-white/15"
          onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
          data-testid="share-next-btn"
        >
          Next slide
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
