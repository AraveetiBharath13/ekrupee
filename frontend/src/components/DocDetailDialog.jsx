import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldCheck, Lock, Stethoscope, Receipt, FileCheck, BadgeCheck, Hospital } from "lucide-react";

const CONTENT = {
  diagnosis: {
    icon: Stethoscope,
    title: "Medical Diagnosis",
    verifier: "Apollo Cancer Hospital, Hyderabad",
    body:
      "The treating oncologist has confirmed the diagnosis in writing on hospital letterhead. Original document held privately by EkRupee's verification team.",
    facts: [
      { k: "Diagnosis", v: "Acute Lymphoblastic Leukemia (ALL)" },
      { k: "Confirmed on", v: "12 Nov 2025" },
      { k: "Attending doctor", v: "Dr. Rajesh Iyer, MD (Oncology)" },
      { k: "Document type", v: "Hospital-issued diagnosis letter" },
    ],
    trust: "Verified by EkRupee's medical desk on 14 Nov 2025",
  },
  treatment: {
    icon: Receipt,
    title: "Treatment Estimate",
    verifier: "Apollo Cancer Hospital · Billing dept.",
    body:
      "Hospital-issued cost breakdown for the full 2.5-year chemotherapy protocol. Kept private to protect the family — donors see only the top-line goal.",
    facts: [
      { k: "Total estimate", v: "₹8,50,000" },
      { k: "Protocol duration", v: "2.5 years · chemotherapy" },
      { k: "Includes", v: "Chemo drugs, imaging, hospital stays" },
      { k: "Document type", v: "Signed hospital estimate" },
    ],
    trust: "Cross-verified with hospital billing on 15 Nov 2025",
  },
  identity: {
    icon: FileCheck,
    title: "Identity & Address",
    verifier: "Aadhaar · PAN · Address matched",
    body:
      "The seeker's identity and residential address were matched against government-issued IDs. Original documents are never displayed publicly.",
    facts: [
      { k: "Aadhaar match", v: "Verified" },
      { k: "PAN match", v: "Verified" },
      { k: "Address proof", v: "Verified" },
      { k: "Relationship to patient", v: "Parent · verified" },
    ],
    trust: "Verified by EkRupee's identity desk on 16 Nov 2025",
  },
};

export default function DocDetailDialog({ open, kind, onClose }) {
  const c = kind ? CONTENT[kind] : null;
  return (
    <AnimatePresence>
      {open && c && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[55] bg-ink-900/60 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
          data-testid="doc-detail-dialog"
        >
          <motion.div
            initial={{ scale: 0.96, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 20, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[28px] shadow-2xl w-full max-w-lg overflow-hidden relative"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 h-9 w-9 rounded-full bg-ink-50 hover:bg-ink-100 flex items-center justify-center z-10"
              data-testid="close-doc-dialog"
              aria-label="Close"
            >
              <X className="h-4 w-4 text-ink-500" />
            </button>

            <div className="p-8">
              <div className="flex items-center gap-3 mb-1">
                <div className="h-11 w-11 rounded-xl bg-brand-green-soft flex items-center justify-center">
                  <c.icon className="h-5 w-5 text-brand-green-dark" strokeWidth={2.2} />
                </div>
                <div className="leading-tight">
                  <div className="text-[10px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark">
                    Verified privately
                  </div>
                  <div className="font-display text-2xl text-ink-900">{c.title}</div>
                </div>
              </div>
              <div className="text-xs text-ink-400 mt-1 ml-14">{c.verifier}</div>

              <p className="mt-5 text-sm text-ink-500 leading-relaxed">{c.body}</p>

              <div className="mt-5 rounded-2xl bg-ink-50 p-4">
                {c.facts.map((f) => (
                  <div
                    key={f.k}
                    className="flex justify-between gap-4 py-2 border-b border-ink-100 last:border-b-0"
                  >
                    <div className="text-xs text-ink-400">{f.k}</div>
                    <div className="text-xs text-ink-900 font-medium text-right">{f.v}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl bg-brand-green-soft/60 border border-brand-green/15 p-3.5 flex items-start gap-2.5" data-testid="privacy-note">
                <Lock className="h-4 w-4 text-brand-green-dark shrink-0 mt-0.5" />
                <div className="text-xs text-brand-green-ink leading-snug">
                  <span className="font-semibold">Why we don't show the original.</span>{" "}
                  Medical records are private by law. EkRupee's team reviews them offline, then
                  publishes only what's needed to build trust.
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-[11px] text-ink-400">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-green" />
                {c.trust}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
