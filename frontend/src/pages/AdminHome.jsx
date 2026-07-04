import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, LogOut, PlusCircle, ClipboardCheck, CircleDollarSign, Users, Loader2, ExternalLink,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { useAuth, logout } from "../lib/auth";
import { api, absUrl } from "../lib/api";
import { formatINR, formatNumber } from "../lib/utils";

const STATUS_STYLES = {
  active: "bg-brand-green-soft text-brand-green-dark border-brand-green/30",
  pending_review: "bg-amber-50 text-amber-700 border-amber-200",
  draft: "bg-ink-100 text-ink-500 border-ink-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  completed: "bg-purple-50 text-purple-700 border-purple-200",
  paused: "bg-ink-100 text-ink-500 border-ink-200",
};

export default function AdminHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState(null);

  useEffect(() => {
    if (user === false) {
      navigate("/admin/login", { replace: true });
      return;
    }
    if (user && user.role !== "admin") {
      logout();
      return;
    }
    if (user) {
      api.adminAllCampaigns().then(setCampaigns).catch(() => setCampaigns([]));
    }
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-50">
        <Loader2 className="h-6 w-6 text-brand-green animate-spin" />
      </div>
    );
  }

  const pending = campaigns?.filter((c) => c.status === "pending_review") || [];
  const active = campaigns?.filter((c) => c.status === "active") || [];
  const totalRaised = active.reduce((s, c) => s + (c.raised_amount || 0), 0);
  const totalSupporters = active.reduce((s, c) => s + (c.supporter_count || 0), 0);

  return (
    <main className="min-h-screen bg-ink-50" data-testid="admin-home">
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-ink-50/85 border-b border-ink-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-sm text-ink-500 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" /> Public campaign
          </button>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-ink-900">{user.name}</div>
              <div className="text-[11px] text-ink-400">{user.email}</div>
            </div>
            {user.picture && (
              <img src={user.picture} alt="" className="h-9 w-9 rounded-full border border-ink-100" />
            )}
            <button
              onClick={logout}
              className="h-9 w-9 rounded-full hover:bg-ink-100 flex items-center justify-center"
              title="Log out"
              data-testid="logout-btn"
            >
              <LogOut className="h-4 w-4 text-ink-500" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-10 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-2">
              Admin dashboard
            </div>
            <h1 className="font-display text-4xl md:text-5xl text-ink-900 leading-[1.02]">
              Steward every mosaic.
            </h1>
          </div>
          <Button size="lg" onClick={() => navigate("/admin/new")} data-testid="new-campaign-btn">
            <PlusCircle className="h-4 w-4" />
            New campaign
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
          <KpiCard label="Pending review" value={pending.length} icon={ClipboardCheck} tone="amber" />
          <KpiCard label="Active campaigns" value={active.length} icon={CircleDollarSign} tone="green" />
          <KpiCard label="Total raised" value={formatINR(totalRaised)} icon={CircleDollarSign} tone="dark" />
          <KpiCard label="Total guardians" value={formatNumber(totalSupporters)} icon={Users} tone="green" />
        </div>

        {/* Pending queue */}
        {pending.length > 0 && (
          <section className="mb-10" data-testid="pending-queue">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              <h2 className="font-display-medium text-xl text-ink-900">
                Verification queue · {pending.length}
              </h2>
            </div>
            <div className="space-y-3">
              {pending.map((c) => (
                <CampaignRow key={c.id} c={c} onOpen={() => navigate(`/admin/review/${c.id}`)} />
              ))}
            </div>
          </section>
        )}

        <section data-testid="all-campaigns">
          <h2 className="font-display-medium text-xl text-ink-900 mb-4">All campaigns</h2>
          <div className="space-y-3">
            {campaigns === null ? (
              <div className="p-6"><Loader2 className="h-5 w-5 text-brand-green animate-spin" /></div>
            ) : campaigns.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-white border border-ink-100 text-ink-400">
                No campaigns yet. Create your first one.
              </div>
            ) : (
              campaigns.map((c) => <CampaignRow key={c.id} c={c} onOpen={() => navigate(`/admin/review/${c.id}`)} />)
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function KpiCard({ label, value, icon: Icon, tone }) {
  const tones = {
    green: "bg-brand-green text-white",
    amber: "bg-amber-500 text-white",
    dark: "bg-ink-900 text-white",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-white border border-ink-100 p-5 shadow-soft"
    >
      <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </div>
      <div className="mt-3 font-display-medium text-3xl text-ink-900 tabular-nums leading-none">{value}</div>
      <div className="mt-1 text-sm text-ink-400">{label}</div>
    </motion.div>
  );
}

function CampaignRow({ c, onOpen }) {
  return (
    <div className="rounded-2xl bg-white border border-ink-100 p-4 flex flex-wrap items-center gap-4 hover:border-brand-green/30 transition" data-testid={`campaign-row-${c.id}`}>
      <img src={absUrl(c.portrait_url)} alt="" className="h-14 w-14 rounded-xl object-cover bg-ink-100" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="font-semibold text-ink-900 truncate">{c.title}</div>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${STATUS_STYLES[c.status] || STATUS_STYLES.draft}`}>
            {c.status.replace("_", " ")}
          </span>
        </div>
        <div className="text-xs text-ink-400 mt-0.5">
          {c.patient_name}, {c.patient_age} · {c.hospital}
        </div>
      </div>
      <div className="text-right">
        <div className="font-semibold text-ink-900 tabular-nums">{formatINR(c.raised_amount || 0)}</div>
        <div className="text-xs text-ink-400">of {formatINR(c.goal_amount)} · {formatNumber(c.supporter_count || 0)} guardians</div>
      </div>
      <button
        onClick={onOpen}
        className="h-9 px-3 rounded-full bg-ink-900 text-white text-xs font-semibold hover:bg-ink-800 flex items-center gap-1"
      >
        {c.status === "pending_review" ? "Review" : "Manage"} <ExternalLink className="h-3 w-3" />
      </button>
    </div>
  );
}
