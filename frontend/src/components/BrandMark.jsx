import React from "react";

/**
 * EkRupee brand mark — inspired by the 1957–1981 Indian 1-paise "rhombus" coin.
 *
 * Silhouette: a rhombus with softly convex sides (like the classic coin outline),
 * finished in brand green (#02A95C) with a subtle radial highlight for a polished-metal
 * feel, and an aluminium-cream ₹ symbol centered like an embossed engraving.
 *
 * Usage:
 *   <BrandMark size={36} />                 // icon-only (default)
 *   <BrandMark size={40} withWordmark />    // icon + "EkRupee" wordmark lockup
 */
export default function BrandMark({ size = 32, withWordmark = false, className = "" }) {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      role="img"
    >
      <defs>
        <radialGradient id="ek-coin-face" cx="34%" cy="28%" r="90%">
          <stop offset="0%" stopColor="#12CE7B" />
          <stop offset="55%" stopColor="#02A95C" />
          <stop offset="100%" stopColor="#016E3B" />
        </radialGradient>
        <linearGradient id="ek-coin-rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#016E3B" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#013A1F" stopOpacity="0.95" />
        </linearGradient>
        {/* Engrave-style drop shadow for the ₹ so it reads as pressed into the coin */}
        <filter id="ek-rupee-engrave" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" />
          <feOffset dx="0" dy="1.2" result="shadowOffset" />
          <feFlood floodColor="#014A28" floodOpacity="0.65" />
          <feComposite in2="shadowOffset" operator="in" />
          <feComposite in="SourceGraphic" operator="over" />
        </filter>
      </defs>

      {/*
        Coin body: rhombus (diamond) with slightly convex arcs on all four sides.
        The four arcs share radius 130, giving the exact "puffed rhombus" silhouette of
        the 1957–1981 1-paise coin.
      */}
      <path
        d="M 100 8
           A 130 130 0 0 1 192 100
           A 130 130 0 0 1 100 192
           A 130 130 0 0 1 8 100
           A 130 130 0 0 1 100 8 Z"
        fill="url(#ek-coin-face)"
        stroke="url(#ek-coin-rim)"
        strokeWidth="3"
      />

      {/* Inner engraved ring — very subtle, echoes the coin's minted border */}
      <path
        d="M 100 24
           A 116 116 0 0 1 176 100
           A 116 116 0 0 1 100 176
           A 116 116 0 0 1 24 100
           A 116 116 0 0 1 100 24 Z"
        fill="none"
        stroke="#12CE7B"
        strokeWidth="1.6"
        opacity="0.45"
      />

      {/* Rupee glyph — light emerald engraved onto the coin surface (same "metal", tonal variation only) */}
      <text
        x="100"
        y="102"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'Roboto', 'Arial', sans-serif"
        fontWeight="800"
        fontSize="128"
        fill="#4EE39E"
        filter="url(#ek-rupee-engrave)"
        style={{ letterSpacing: "-0.02em" }}
      >
        ₹
      </text>

      {/* Very fine highlight streak, top-left — sells the "polished coin" feel */}
      <ellipse cx="72" cy="52" rx="26" ry="10" fill="#B6F4D3" opacity="0.22" />
    </svg>
  );

  if (!withWordmark) {
    return <span className={`inline-flex ${className}`}>{mark}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {mark}
      <span
        className="font-display-medium tracking-tight text-ink-900 leading-none"
        style={{ fontSize: `${Math.round(size * 0.72)}px` }}
      >
        EkRupee
      </span>
    </span>
  );
}
