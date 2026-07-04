import React, { useState } from "react";
import { FileCheck, Stethoscope, Receipt } from "lucide-react";
import DocDetailDialog from "./DocDetailDialog";

const DOCS = [
  { icon: Stethoscope, title: "Medical Diagnosis", sub: "Verified by Apollo Hospital", kind: "diagnosis" },
  { icon: Receipt, title: "Treatment Estimate", sub: "₹8.5L · 2.5 yrs chemotherapy", kind: "treatment" },
  { icon: FileCheck, title: "Identity & Address", sub: "Aadhaar + PAN matched", kind: "identity" },
];

export default function StoryAndDocs({ campaign }) {
  const [openKind, setOpenKind] = useState(null);
  return (
    <section className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-10" data-testid="story-section">
      <div>
        <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-3">
          The Story
        </div>
        <h2 className="font-display text-4xl md:text-5xl text-ink-900 leading-[1.05] mb-6">
          The fight nobody should fight alone.
        </h2>
        <div className="prose prose-ink max-w-none">
          {campaign.story.split("\n\n").map((p, i) => (
            <p key={i} className="text-ink-500 leading-relaxed text-[17px] mb-4">
              {p}
            </p>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-3">
          Verified documents
        </div>
        {DOCS.map((d) => (
          <button
            type="button"
            key={d.kind}
            onClick={() => setOpenKind(d.kind)}
            className="group w-full text-left rounded-2xl bg-white border border-ink-100 p-5 hover:border-brand-green/40 hover:shadow-soft transition-all cursor-pointer focus-ring"
            data-testid={`doc-${d.kind}`}
          >
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-brand-green-soft flex items-center justify-center group-hover:bg-brand-green/15 transition">
                <d.icon className="h-5 w-5 text-brand-green-dark" strokeWidth={2.2} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-ink-900">{d.title}</div>
                <div className="text-xs text-ink-400">{d.sub}</div>
              </div>
              <div className="text-xs text-brand-green-dark font-medium opacity-0 group-hover:opacity-100 transition">
                View →
              </div>
            </div>
          </button>
        ))}
      </div>

      <DocDetailDialog
        open={openKind !== null}
        kind={openKind}
        onClose={() => setOpenKind(null)}
      />
    </section>
  );
}
