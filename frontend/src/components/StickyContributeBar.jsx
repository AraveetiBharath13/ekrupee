import React, { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Sparkles } from "lucide-react";
import { Button } from "./ui/Button";
import { cn, formatNumber } from "../lib/utils";

const CHIPS = [1, 2, 5, 10, 50, 100];

export default function StickyContributeBar({ onDonate, loading, supporterCount }) {
  const [amount, setAmount] = useState(2);
  const [custom, setCustom] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const final = custom ? parseInt(custom, 10) : amount;
    if (!final || final < 1) return;
    onDonate(final);
  }

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 px-3 md:px-6 pb-3 md:pb-6"
      data-testid="sticky-contribute-bar"
    >
      <motion.form
        onSubmit={handleSubmit}
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-5xl rounded-[28px] bg-white/85 backdrop-blur-2xl border border-white/60 shadow-[0_24px_60px_rgba(11,18,32,0.16)] p-3 md:p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <div className="hidden md:flex items-center gap-3 pl-3 pr-2 shrink-0">
          <div className="relative">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-brand-green to-brand-green-dark flex items-center justify-center">
              <Heart className="h-5 w-5 text-white" fill="currentColor" />
            </div>
            <Sparkles className="absolute -top-1 -right-1 h-4 w-4 text-spark" fill="currentColor" />
          </div>
          <div className="leading-tight">
            <div className="text-xs text-ink-400">Join</div>
            <div className="text-sm font-semibold text-ink-900 tabular-nums">
              {formatNumber(supporterCount)} guardians
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2 overflow-x-auto no-scrollbar flex-1 px-1">
          {CHIPS.map((c) => {
            const active = !custom && amount === c;
            return (
              <button
                type="button"
                key={c}
                onClick={() => {
                  setAmount(c);
                  setCustom("");
                }}
                className={cn(
                  "shrink-0 h-11 px-4 md:px-5 rounded-full font-semibold text-sm transition-all border tabular-nums",
                  active
                    ? "bg-ink-900 text-white border-ink-900 shadow-soft"
                    : "bg-white text-ink-700 border-ink-200 hover:border-ink-300"
                )}
                data-testid={`amount-chip-${c}`}
              >
                ₹{c}
              </button>
            );
          })}
          <div className="shrink-0 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 text-sm">₹</span>
            <input
              type="number"
              min="1"
              placeholder="custom"
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))}
              className="h-11 w-28 pl-7 pr-3 rounded-full border border-ink-200 text-sm focus:border-brand-green focus:outline-none bg-white"
              data-testid="custom-amount-input"
            />
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={loading}
          className="w-full md:w-auto"
          data-testid="add-my-tile-btn"
        >
          {loading ? "Adding your tile..." : `Add my tile for ₹${custom || amount}`}
          <Heart className="h-4 w-4" fill="currentColor" />
        </Button>
      </motion.form>
    </div>
  );
}
