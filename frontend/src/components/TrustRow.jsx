import React from "react";
import { ShieldCheck, BadgeCheck, Hospital } from "lucide-react";

const BADGES = [
  { icon: BadgeCheck, label: "Verified Campaign", sub: "EkRupee Trust Team" },
  { icon: Hospital, label: "Hospital Verified", sub: "Apollo · Hyderabad" },
  { icon: ShieldCheck, label: "Identity Verified", sub: "Aadhaar · PAN matched" },
];

export default function TrustRow() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4"
      data-testid="trust-row"
    >
      {BADGES.map(({ icon: Icon, label, sub }) => (
        <div
          key={label}
          className="flex items-center gap-3 rounded-2xl bg-white border border-ink-100 p-4 shadow-soft"
          data-testid={`trust-${label.toLowerCase().replace(/\s+/g, "-")}`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-green-soft">
            <Icon className="h-5 w-5 text-brand-green-dark" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-ink-800">{label}</div>
            <div className="text-xs text-ink-400">{sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
