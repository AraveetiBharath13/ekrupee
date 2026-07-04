import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Check, X, Loader2, ShieldCheck, Hospital, BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { formatINR } from "../lib/utils";

export default function AdminReview() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [checks, setChecks] = useState({
    verified_campaign: true,
    verified_hospital: true,
    verified_identity: true,
  });
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user === false) {
      navigate("/admin/login", { replace: true });
      return;
    }
    if (user) {
      api.adminAllCampaigns().then((list) => {
        const c = list.find((x) => x.id === id);
        setCampaign(c || null);
      });
    }
  }, [user, id, navigate]);

  async function review(action) {
    setSubmitting(true);
    try {
      await api.adminReview(id, { action, notes, ...checks });
      toast.success(action === "approve" ? "Campaign approved & live" : "Campaign rejected");
      navigate("/admin");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-ink-50 flex items-center justify-center">
        <Loader2 className="h-6 w-6 text-brand-green animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-ink-50 pb-20" data-testid="admin-review">
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-ink-50/85 border-b border-ink-100">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center gap-3">
          <button
            onClick={() => navigate("/admin")}
            className="flex items-center gap-2 text-sm text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-amber-600 mb-2">
          Verify · {campaign.status.replace("_", " ")}
        </div>
        <h1 className="font-display text-4xl text-ink-900 leading-[1.02] mb-8">
          {campaign.title}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr] gap-6">
          <motion.img
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            src={campaign.portrait_url}
            alt=""
            className="w-full aspect-square object-cover rounded-2xl bg-ink-100"
          />
          <div className="rounded-2xl bg-white border border-ink-100 p-6 shadow-soft">
            <Detail k="Patient" v={`${campaign.patient_name}, ${campaign.patient_age}`} />
            <Detail k="Location" v={campaign.patient_location} />
            <Detail k="Diagnosis" v={campaign.diagnosis} />
            <Detail k="Hospital" v={campaign.hospital} />
            <Detail k="Goal" v={formatINR(campaign.goal_amount)} />
            <Detail k="Seeker VPA" v={<span className="font-mono">{campaign.seeker_vpa}</span>} />
            <Detail k="Total tiles" v={campaign.total_tiles} />
          </div>
        </div>

        <div className="mt-8 rounded-2xl bg-white border border-ink-100 p-6 shadow-soft">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-400 mb-3">Story</div>
          <div className="text-ink-700 leading-relaxed whitespace-pre-wrap">{campaign.story}</div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            ["verified_campaign", "Campaign Verified", BadgeCheck],
            ["verified_hospital", "Hospital Verified", Hospital],
            ["verified_identity", "Identity Verified", ShieldCheck],
          ].map(([k, label, Icon]) => (
            <label
              key={k}
              className={`rounded-2xl p-4 border-2 cursor-pointer transition ${
                checks[k]
                  ? "border-brand-green bg-brand-green-soft"
                  : "border-ink-200 bg-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${checks[k] ? "text-brand-green-dark" : "text-ink-400"}`} />
                <div className="text-sm font-semibold text-ink-900">{label}</div>
                <input
                  type="checkbox"
                  checked={checks[k]}
                  onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })}
                  className="ml-auto accent-brand-green h-4 w-4"
                  data-testid={`check-${k}`}
                />
              </div>
            </label>
          ))}
        </div>

        <div className="mt-6">
          <div className="text-xs font-semibold text-ink-500 mb-1.5">Review notes (optional)</div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Documents checked, hospital contacted, etc."
            className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:border-brand-green focus:outline-none text-sm bg-white"
            data-testid="review-notes"
          />
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            size="lg"
            onClick={() => review("approve")}
            disabled={submitting}
            data-testid="approve-btn"
          >
            <Check className="h-4 w-4" />
            Approve & publish
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => review("reject")}
            disabled={submitting}
            className="border-red-200 text-red-600 hover:bg-red-50"
            data-testid="reject-btn"
          >
            <X className="h-4 w-4" />
            Reject
          </Button>
        </div>
      </div>
    </main>
  );
}

function Detail({ k, v }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b border-ink-100 last:border-b-0">
      <div className="text-sm text-ink-400">{k}</div>
      <div className="text-sm text-ink-900 font-medium text-right">{v}</div>
    </div>
  );
}
