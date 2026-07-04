import React from "react";
import { motion } from "framer-motion";
import { BadgeCheck, MapPin, Share2, Heart } from "lucide-react";
import { Button } from "./ui/Button";
import { absUrl } from "../lib/api";
import { formatINR, formatNumber } from "../lib/utils";

export default function Hero({ campaign, onAddTile, onShare }) {
  const progress = (campaign.raised_amount / campaign.goal_amount) * 100;

  return (
    <section className="relative pt-10 md:pt-16 pb-12 md:pb-20" data-testid="hero">
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-center">
        {/* Left — copy */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-full bg-brand-green-soft text-brand-green-dark px-3 py-1.5 text-xs font-semibold mb-6"
          >
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified medical campaign · India
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[44px] md:text-[64px] leading-[0.98] tracking-tight text-ink-900"
          >
            One rupee.<br />
            <span className="font-display-medium text-brand-green">One tile.</span>{" "}
            <br className="md:hidden" />
            <span className="text-ink-700">One movement.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-6 text-lg text-ink-500 max-w-xl leading-relaxed"
          >
            {campaign.patient_name}, age {campaign.patient_age}, is fighting{" "}
            <span className="text-ink-800 font-medium">{campaign.diagnosis.toLowerCase()}</span>.
            We're building a mosaic of {formatNumber(2500)} tiles — one for each person who refuses
            to let her stand alone.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Button size="lg" onClick={onAddTile} data-testid="hero-add-tile-btn">
              Add your tile · ₹1+
              <Heart className="h-4 w-4" fill="currentColor" />
            </Button>
            <Button size="lg" variant="ghost" onClick={onShare} data-testid="hero-share-btn">
              <Share2 className="h-4 w-4" />
              Share the mosaic
            </Button>
          </motion.div>

          {/* Stats strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="mt-10 grid grid-cols-3 gap-4 md:gap-8 max-w-lg"
          >
            <div>
              <div className="font-display-medium text-2xl md:text-3xl text-ink-900 tabular-nums">
                {formatINR(campaign.raised_amount)}
              </div>
              <div className="text-xs text-ink-400 mt-1">
                raised of {formatINR(campaign.goal_amount)}
              </div>
            </div>
            <div>
              <div className="font-display-medium text-2xl md:text-3xl text-brand-green tabular-nums">
                {formatNumber(campaign.supporter_count)}
              </div>
              <div className="text-xs text-ink-400 mt-1">guardians joined</div>
            </div>
            <div>
              <div className="font-display-medium text-2xl md:text-3xl text-ink-900 tabular-nums">
                {campaign.deadline_days}<span className="text-ink-300 text-xl">d</span>
              </div>
              <div className="text-xs text-ink-400 mt-1">left to goal</div>
            </div>
          </motion.div>

          {/* Progress bar */}
          <div className="mt-6 max-w-lg" data-testid="hero-progress">
            <div className="h-2 bg-ink-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(progress, 100)}%` }}
                transition={{ duration: 1.4, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-gradient-to-r from-brand-green to-brand-green-dark rounded-full"
              />
            </div>
            <div className="mt-2 text-xs text-ink-400 tabular-nums">
              {progress.toFixed(1)}% complete
            </div>
          </div>
        </div>

        {/* Right — patient portrait card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="absolute -inset-6 bg-gradient-to-tr from-brand-green/15 via-spark/10 to-transparent rounded-[3rem] blur-2xl" />
          <div className="relative rounded-[2rem] overflow-hidden border border-white shadow-[0_30px_80px_rgba(11,18,32,0.18)] aspect-[4/5] bg-ink-100">
            <img
              src={absUrl(campaign.portrait_url)}
              alt={campaign.patient_name}
              className="w-full h-full object-cover"
              data-testid="hero-portrait"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-7 bg-gradient-to-t from-ink-900/85 via-ink-900/40 to-transparent text-white">
              <div className="text-[10px] tracking-[0.22em] uppercase font-semibold text-spark mb-1.5">
                The patient
              </div>
              <div className="font-display text-3xl md:text-4xl leading-none">
                {campaign.patient_name}, {campaign.patient_age}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-sm text-white/80">
                <MapPin className="h-3.5 w-3.5" />
                {campaign.patient_location}
              </div>
            </div>
            {/* Floating verified badge */}
            <div className="absolute top-4 right-4 bg-white/95 backdrop-blur rounded-full px-3 py-1.5 flex items-center gap-1.5 shadow-soft">
              <BadgeCheck className="h-3.5 w-3.5 text-brand-green" />
              <span className="text-xs font-semibold text-ink-800">Verified</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
