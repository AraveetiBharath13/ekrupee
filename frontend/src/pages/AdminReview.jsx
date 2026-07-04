import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Check, X, Loader2, ShieldCheck, Hospital, BadgeCheck,
  Pause, Play, StopCircle, FileDown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { useAuth } from "../lib/auth";
import { api, absUrl } from "../lib/api";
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
  const [busy, setBusy] = useState(false);

  async function reloadCampaign() {
    const list = await api.adminAllCampaigns();
    const c = list.find((x) => x.id === id);
    setCampaign(c || null);
  }

  useEffect(() => {
    if (user === false) {
      navigate("/admin/login", { replace: true });
      return;
    }
    if (user) {
      reloadCampaign();
    }
  }, [user, id]); // eslint-disable-line react-hooks/exhaustive-deps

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

  async function lifecycle(kind) {
    if (!campaign) return;
    let reason = null;
    if (kind === "end" || kind === "pause") {
      reason = window.prompt(
        kind === "end" ? "Reason for ending? (optional)" : "Reason for pausing? (optional)"
      );
      if (reason === null) return; // user cancelled the prompt
    }
    setBusy(true);
    try {
      if (kind === "pause") await api.adminPauseCampaign(id, reason || "");
      else if (kind === "resume") await api.adminResumeCampaign(id);
      else if (kind === "end") await api.adminEndCampaign(id, reason || "");
      toast.success(`Campaign ${kind === "resume" ? "resumed" : kind === "pause" ? "paused" : "ended"}`);
      await reloadCampaign();
    } catch (e) {
      toast.error(e.response?.data?.detail || `Could not ${kind}`);
    } finally {
      setBusy(false);
    }
  }

  function downloadReport() {
    const url = api.adminReportUrl(id);
    // Open in new tab; browser handles Content-Disposition for download
    window.open(url, "_blank");
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-ink-50 flex items-center justify-center">
        <Loader2 className="h-6 w-6 text-brand-green animate-spin" />
      </div>
    );
  }

  const status = campaign.status;
  const isPending = status === "pending_review";
  const isActive = status === "active";
  const isPaused = status === "paused";
  const isTerminal = status === "completed" || status === "rejected";
  const gallery = campaign.gallery_urls || [];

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
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-amber-600">
            {isPending ? "Verify" : "Manage"} · <span data-testid="campaign-status">{status.replace("_", " ")}</span>
          </div>
          {campaign.end_reason && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-ink-100 text-ink-500 uppercase tracking-widest">
              {campaign.end_reason.replace("_", " ")}
            </span>
          )}
        </div>
        <h1 className="font-display text-4xl text-ink-900 leading-[1.02] mb-8">
          {campaign.title}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr] gap-6">
          <motion.img
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            src={absUrl(campaign.portrait_url)}
            alt=""
            className="w-full aspect-square object-cover rounded-2xl bg-ink-100"
            data-testid="review-portrait"
          />
          <div className="rounded-2xl bg-white border border-ink-100 p-6 shadow-soft">
            <Detail k="Patient" v={`${campaign.patient_name}, ${campaign.patient_age}`} />
            <Detail k="Location" v={campaign.patient_location} />
            <Detail k="Diagnosis" v={campaign.diagnosis} />
            <Detail k="Hospital" v={campaign.hospital} />
            <Detail k="Goal" v={formatINR(campaign.goal_amount)} />
            <Detail k="Raised" v={formatINR(campaign.raised_amount || 0)} />
            <Detail k="Guardians" v={(campaign.supporter_count || 0).toLocaleString("en-IN")} />
            <Detail k="Seeker VPA" v={<span className="font-mono">{campaign.seeker_vpa}</span>} />
          </div>
        </div>

        {gallery.length > 0 && (
          <div className="mt-6" data-testid="review-gallery">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-400 mb-3">
              Gallery · {gallery.length}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {gallery.map((u, i) => (
                <a key={i} href={absUrl(u)} target="_blank" rel="noreferrer" className="block aspect-square rounded-xl overflow-hidden border border-ink-100 bg-ink-50" data-testid={`review-gallery-${i}`}>
                  <img src={absUrl(u)} alt="" className="w-full h-full object-cover hover:scale-105 transition" />
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 rounded-2xl bg-white border border-ink-100 p-6 shadow-soft">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-400 mb-3">Story</div>
          <div className="text-ink-700 leading-relaxed whitespace-pre-wrap">{campaign.story}</div>
        </div>

        {/* Verification checklist — only for pending review */}
        {isPending && (
          <>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                ["verified_campaign", "Campaign Verified", BadgeCheck],
                ["verified_hospital", "Hospital Verified", Hospital],
                ["verified_identity", "Identity Verified", ShieldCheck],
              ].map(([k, label, Icon]) => (
                <label
                  key={k}
                  className={`rounded-2xl p-4 border-2 cursor-pointer transition ${
                    checks[k] ? "border-brand-green bg-brand-green-soft" : "border-ink-200 bg-white"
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
              <Button size="lg" onClick={() => review("approve")} disabled={submitting} data-testid="approve-btn">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {submitting ? "Approving…" : "Approve & publish"}
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={() => review("reject")}
                disabled={submitting}
                className="border-red-200 text-red-600 hover:bg-red-50"
                data-testid="reject-btn"
              >
                <X className="h-4 w-4" /> Reject
              </Button>
            </div>
          </>
        )}

        {/* Lifecycle actions — for active / paused / completed */}
        {!isPending && (
          <div className="mt-8 rounded-2xl bg-white border border-ink-100 p-6 shadow-soft" data-testid="lifecycle-actions">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-400 mb-4">
              Campaign controls
            </div>
            <div className="flex flex-wrap gap-3">
              {isActive && (
                <>
                  <Button size="lg" variant="ghost" onClick={() => lifecycle("pause")} disabled={busy} data-testid="pause-btn">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />} Pause
                  </Button>
                  <Button size="lg" onClick={() => lifecycle("end")} disabled={busy} className="bg-red-600 hover:bg-red-700" data-testid="end-btn">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <StopCircle className="h-4 w-4" />} End campaign
                  </Button>
                </>
              )}
              {isPaused && (
                <>
                  <Button size="lg" onClick={() => lifecycle("resume")} disabled={busy} data-testid="resume-btn">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Resume
                  </Button>
                  <Button size="lg" variant="ghost" onClick={() => lifecycle("end")} disabled={busy} className="border-red-200 text-red-600 hover:bg-red-50" data-testid="end-btn">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <StopCircle className="h-4 w-4" />} End campaign
                  </Button>
                </>
              )}
              {isTerminal && (
                <div className="text-sm text-ink-500">
                  This campaign is <b>{status}</b>. No further status changes are allowed.
                </div>
              )}
              <Button size="lg" variant="ghost" onClick={downloadReport} data-testid="download-report-btn">
                <FileDown className="h-4 w-4" /> Download PDF report
              </Button>
            </div>
            {(campaign.review_notes || campaign.lifecycle_notes || campaign.ended_at) && (
              <div className="mt-5 text-xs text-ink-400 space-y-1">
                {campaign.ended_at && <div>Ended: {new Date(campaign.ended_at).toLocaleString()}</div>}
                {campaign.lifecycle_notes && <div>Lifecycle notes: {campaign.lifecycle_notes}</div>}
                {campaign.review_notes && <div>Review notes: {campaign.review_notes}</div>}
              </div>
            )}
          </div>
        )}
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
