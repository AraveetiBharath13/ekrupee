import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";

export default function ActivityFeed({ items }) {
  return (
    <div
      className="rounded-3xl bg-white border border-ink-100 p-6 shadow-soft h-full"
      data-testid="activity-feed"
    >
      <div className="flex items-center gap-2 mb-5">
        <div className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-green opacity-60"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-green"></span>
        </div>
        <h3 className="font-display-medium text-lg text-ink-900">Live activity</h3>
      </div>

      <ul className="space-y-3 max-h-[460px] overflow-y-auto no-scrollbar">
        <AnimatePresence initial={false}>
          {items.map((s, i) => (
            <motion.li
              key={s.id}
              layout
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, delay: i * 0.02, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3 p-3 rounded-2xl hover:bg-ink-50 transition-colors"
              data-testid={`activity-item-${s.id}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-green to-brand-green-dark text-white text-xs font-bold">
                {s.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-ink-800 truncate">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-ink-400"> added a tile</span>
                </div>
                <div className="text-xs text-ink-400">{s.time_ago}</div>
              </div>
              <div className="text-sm font-semibold text-brand-green-dark tabular-nums">
                ₹{s.amount}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <div className="mt-5 pt-4 border-t border-ink-100 flex items-center gap-2 text-xs text-ink-400">
        <Sparkles className="h-3.5 w-3.5 text-spark" />
        Updates every second
      </div>
    </div>
  );
}
