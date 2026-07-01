import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { api } from "../lib/api";

const FIELDS = [
  { name: "title", label: "Campaign title", placeholder: "Help Aaravi fight Leukemia", type: "text", required: true },
  { name: "slug", label: "URL slug", placeholder: "aaravi", type: "text", required: true, hint: "lowercase, letters/numbers/hyphens" },
  { name: "patient_name", label: "Patient name", placeholder: "Aaravi", type: "text", required: true },
  { name: "patient_age", label: "Patient age", placeholder: "7", type: "number", required: true },
  { name: "patient_location", label: "Location", placeholder: "Hyderabad, Telangana", type: "text", required: true },
  { name: "diagnosis", label: "Diagnosis", placeholder: "Acute Lymphoblastic Leukemia (ALL)", type: "text", required: true },
  { name: "hospital", label: "Hospital", placeholder: "Apollo Cancer Hospital, Hyderabad", type: "text", required: true },
  { name: "portrait_url", label: "Portrait image URL", placeholder: "https://...", type: "url", required: true },
  { name: "goal_amount", label: "Goal amount (₹)", placeholder: "850000", type: "number", required: true },
  { name: "deadline_days", label: "Deadline (days)", placeholder: "60", type: "number", required: true, defaultValue: 60 },
  { name: "seeker_vpa", label: "Seeker UPI VPA (fallback)", placeholder: "seeker@upi", type: "text", required: true, hint: "Used only if Razorpay settlement fails" },
  { name: "seeker_account_name", label: "Seeker display name", placeholder: "EkRupee-Aaravi", type: "text", required: true },
];

export default function AdminNewCampaign() {
  const [form, setForm] = useState({ deadline_days: 60, total_tiles: 2500 });
  const [story, setStory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  function upd(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        story: story.trim(),
        patient_age: parseInt(form.patient_age || 0, 10),
        goal_amount: parseInt(form.goal_amount || 0, 10),
        deadline_days: parseInt(form.deadline_days || 60, 10),
        total_tiles: 2500,
      };
      await api.adminCreateCampaign(payload);
      toast.success("Campaign created — sent for verification");
      navigate("/admin");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not create campaign");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink-50 pb-20" data-testid="admin-new-campaign">
      <header className="sticky top-0 z-10 backdrop-blur-xl bg-ink-50/85 border-b border-ink-100">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center gap-3">
          <button
            onClick={() => navigate("/admin")}
            className="flex items-center gap-2 text-sm text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </div>
      </header>

      <form onSubmit={submit} className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-spark" />
          <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark">
            New campaign
          </div>
        </div>
        <h1 className="font-display text-4xl md:text-5xl text-ink-900 leading-[1.02] mb-8">
          Start a new mosaic.
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FIELDS.map((f) => (
            <label key={f.name} className={f.name === "title" || f.name === "portrait_url" ? "md:col-span-2" : ""}>
              <div className="text-xs font-semibold text-ink-500 mb-1.5">
                {f.label}
                {f.required && <span className="text-coral">*</span>}
              </div>
              <input
                type={f.type}
                required={f.required}
                placeholder={f.placeholder}
                value={form[f.name] ?? f.defaultValue ?? ""}
                onChange={(e) => upd(f.name, e.target.value)}
                data-testid={`field-${f.name}`}
                className="w-full h-11 px-4 rounded-xl border border-ink-200 focus:border-brand-green focus:outline-none text-sm bg-white"
              />
              {f.hint && <div className="text-[10px] text-ink-400 mt-1">{f.hint}</div>}
            </label>
          ))}
          <label className="md:col-span-2">
            <div className="text-xs font-semibold text-ink-500 mb-1.5">
              Story <span className="text-coral">*</span>
            </div>
            <textarea
              required
              rows={7}
              placeholder="Tell the story that will move donors to add their tile…"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              data-testid="field-story"
              className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:border-brand-green focus:outline-none text-sm bg-white leading-relaxed"
            />
          </label>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <Button size="lg" type="submit" disabled={submitting} data-testid="submit-campaign-btn">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? "Creating…" : "Send for verification"}
          </Button>
          <Button
            size="lg"
            variant="ghost"
            type="button"
            onClick={() => navigate("/admin")}
            data-testid="cancel-campaign-btn"
          >
            Cancel
          </Button>
        </div>

        <p className="mt-5 text-xs text-ink-400">
          The campaign will go into "Pending review" status. Approve it from the dashboard to make
          it live.
        </p>
      </form>
    </main>
  );
}
