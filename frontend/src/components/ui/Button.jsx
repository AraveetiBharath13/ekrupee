import React from "react";
import { cn } from "../../lib/utils";

export function Button({ className, variant = "primary", size = "md", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium transition-all focus-ring disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";
  const variants = {
    primary:
      "bg-brand-green text-white hover:bg-brand-green-dark shadow-lift hover:shadow-[0_20px_56px_rgba(2,169,92,0.32)] active:scale-[0.98]",
    ghost: "bg-white text-ink-800 border border-ink-200 hover:border-ink-300 hover:bg-ink-50",
    dark: "bg-ink-900 text-white hover:bg-ink-800",
    soft: "bg-brand-green-soft text-brand-green-dark hover:bg-brand-green/15",
  };
  const sizes = {
    sm: "h-9 px-4 rounded-full text-sm",
    md: "h-11 px-6 rounded-full text-[15px]",
    lg: "h-14 px-8 rounded-full text-base",
  };
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
