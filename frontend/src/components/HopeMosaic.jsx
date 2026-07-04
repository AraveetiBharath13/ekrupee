import React, { useMemo, useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Heart, ArrowRight, Users } from "lucide-react";
import { cn, formatNumber } from "../lib/utils";

const GRID_SIZE = 50; // 50 x 50 = 2500 tiles
const TOTAL_TILES = GRID_SIZE * GRID_SIZE;

const TILE_PALETTE = [
  "#02A95C",
  "#04C26C",
  "#0BC178",
  "#017F45",
  "#16A34A",
  "#5BCE91",
  "#22C55E",
  "#0E9F65",
];

function getTileColor(seed) {
  return TILE_PALETTE[seed % TILE_PALETTE.length];
}

/**
 * Hope Mosaic — a 50×50 living grid (2,500 tiles) where every ₹1 = 1 tile.
 * Empty tiles shimmer faintly inviting clicks ("this could be you").
 * Selected supporter reveals referral chain overlay (lines from referrer -> selected).
 */
export default function HopeMosaic({ supporters, onSelectSupporter }) {
  const [selectedId, setSelectedId] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const containerRef = useRef(null);

  // index → supporter map for O(1) lookup
  const tileMap = useMemo(() => {
    const m = new Map();
    supporters.forEach((s) => m.set(s.tile_index, s));
    return m;
  }, [supporters]);

  const supportersById = useMemo(() => {
    const m = new Map();
    supporters.forEach((s) => m.set(s.id, s));
    return m;
  }, [supporters]);

  const selected = selectedId ? supportersById.get(selectedId) : null;

  useEffect(() => {
    if (!selected) {
      setReferrals([]);
      return;
    }
    // referrals = supporters who were referred by `selected` + the referrer of `selected`
    const referred = supporters.filter((s) => s.referred_by === selected.id);
    const referrer = selected.referred_by ? supportersById.get(selected.referred_by) : null;
    setReferrals({ referred, referrer });
  }, [selected, supporters, supportersById]);

  const fillPercent = (supporters.length / TOTAL_TILES) * 100;

  function tileCoord(idx) {
    const row = Math.floor(idx / GRID_SIZE);
    const col = idx % GRID_SIZE;
    return { row, col };
  }

  // SVG overlay lines for referral chain
  const referralLines = useMemo(() => {
    if (!selected || !referrals.referred) return [];
    const lines = [];
    const from = tileCoord(selected.tile_index);
    referrals.referred.forEach((r) => {
      const to = tileCoord(r.tile_index);
      lines.push({ from, to, kind: "referred" });
    });
    if (referrals.referrer) {
      const to = tileCoord(referrals.referrer.tile_index);
      lines.push({ from: to, to: from, kind: "referrer" });
    }
    return lines;
  }, [selected, referrals]);

  return (
    <div className="relative" data-testid="hope-mosaic-wrap">
      {/* Header strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-2">
            The Hope Mosaic
          </div>
          <h2 className="font-display text-4xl md:text-5xl text-ink-900 leading-[1.02]">
            <span className="font-display">A picture of hope, </span>
            <span className="font-display-medium text-brand-green">painted ₹1 at a time.</span>
          </h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-3xl font-display-medium text-ink-900 tabular-nums">
              {formatNumber(supporters.length)}
              <span className="text-ink-300">/{formatNumber(TOTAL_TILES)}</span>
            </div>
            <div className="text-xs text-ink-400 mt-0.5">tiles claimed · {fillPercent.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* The grid + svg overlay */}
      <div
        ref={containerRef}
        className="relative rounded-[2rem] bg-gradient-to-br from-white via-ink-50 to-brand-green-soft/40 border border-ink-100 p-3 md:p-6 shadow-soft overflow-hidden"
      >
        <div
          className="relative grid gap-[2px] md:gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
          data-testid="hope-mosaic-grid"
        >
          {Array.from({ length: TOTAL_TILES }).map((_, idx) => {
            const s = tileMap.get(idx);
            const isSelected = s && s.id === selectedId;
            const isReferred = s && referrals?.referred?.some((r) => r.id === s.id);
            const isReferrer = s && referrals?.referrer?.id === s.id;
            const dimmed = selected && !isSelected && !isReferred && !isReferrer;

            if (!s) {
              return (
                <div
                  key={idx}
                  className="aspect-square rounded-[2px] tile-empty"
                  style={{
                    animationDelay: `${(idx % 50) * 0.04}s`,
                  }}
                  aria-hidden
                />
              );
            }
            return (
              <button
                key={idx}
                onClick={() => {
                  setSelectedId(s.id);
                  onSelectSupporter?.(s);
                }}
                style={{ backgroundColor: getTileColor(idx) }}
                className={cn(
                  "aspect-square rounded-[2px] relative transition-all duration-300 focus-ring",
                  "hover:scale-[1.4] hover:z-10 hover:shadow-[0_4px_14px_rgba(2,169,92,0.4)]",
                  isSelected && "scale-[1.6] z-20 ring-2 ring-ink-900 ring-offset-1 ring-offset-white",
                  (isReferred || isReferrer) && "scale-[1.3] z-10 ring-2 ring-spark ring-offset-1 ring-offset-white",
                  dimmed && "opacity-25"
                )}
                data-testid={`mosaic-tile-${s.id}`}
                aria-label={`Tile of ${s.name}, ₹${s.amount}`}
              />
            );
          })}
        </div>

        {/* Referral chain SVG overlay */}
        {selected && referralLines.length > 0 && (
          <svg
            className="absolute inset-3 md:inset-6 pointer-events-none"
            preserveAspectRatio="none"
            viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
            data-testid="referral-chain-svg"
          >
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="4"
                markerHeight="4"
                orient="auto"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#F2C94C" />
              </marker>
            </defs>
            {referralLines.map((l, i) => (
              <line
                key={i}
                x1={l.from.col + 0.5}
                y1={l.from.row + 0.5}
                x2={l.to.col + 0.5}
                y2={l.to.row + 0.5}
                stroke="#F2C94C"
                strokeWidth="0.12"
                strokeDasharray="0.4 0.3"
                opacity="0.95"
                markerEnd="url(#arrow)"
              />
            ))}
          </svg>
        )}

        {/* Selected supporter floating card */}
        <AnimatePresence>
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-1/2 -translate-x-1/2 bottom-4 md:bottom-6 max-w-[92%] md:max-w-md w-full"
              data-testid="selected-supporter-card"
            >
              <div className="bg-white/95 backdrop-blur-xl border border-ink-100 rounded-2xl shadow-lift p-4 md:p-5 flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-green to-brand-green-dark text-white text-sm font-bold">
                  {selected.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <div className="font-semibold text-ink-900 truncate">{selected.name}</div>
                    <div className="text-xs text-ink-400">· {selected.time_ago}</div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-ink-500 mt-0.5">
                    <Heart className="h-3 w-3 text-coral" fill="currentColor" />
                    Added ₹{selected.amount} to the mosaic
                  </div>
                  {(referrals?.referred?.length > 0 || referrals?.referrer) && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-spark-700">
                      <Users className="h-3 w-3 text-amber-500" />
                      <span className="text-amber-700">
                        {referrals.referrer && `Invited by ${referrals.referrer.name}`}
                        {referrals.referrer && referrals.referred?.length > 0 && " · "}
                        {referrals.referred?.length > 0 &&
                          `Invited ${referrals.referred.length} more`}
                      </span>
                    </div>
                  )}
                  {selected.message && (
                    <div className="mt-1 text-xs italic text-ink-400 truncate">
                      "{selected.message}"
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setSelectedId(null)}
                  className="shrink-0 h-8 w-8 rounded-full hover:bg-ink-100 flex items-center justify-center"
                  data-testid="close-supporter-card"
                  aria-label="Close"
                >
                  <X className="h-4 w-4 text-ink-500" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-ink-400">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm tile-empty"></div>
          Empty tile · waiting for you
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-brand-green"></div>
          A supporter
        </div>
        <div className="flex items-center gap-2">
          <ArrowRight className="h-3 w-3 text-spark" />
          Referral chain (tap any tile)
        </div>
      </div>
    </div>
  );
}
