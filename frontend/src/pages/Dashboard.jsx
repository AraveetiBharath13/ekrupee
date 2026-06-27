import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, TrendingUp, Users, Sparkles, MessageCircle } from "lucide-react";
import { api } from "../lib/api";
import { formatINR, formatNumber } from "../lib/utils";

export default function Dashboard() {
  const [campaign, setCampaign] = useState(null);
  const [activity, setActivity] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getCampaign(), api.getActivity(20)]).then(([c, a]) => {
      setCampaign(c);
      setActivity(a);
    });
  }, []);

  if (!campaign) return <div className="min-h-screen bg-ink-50" />;

  const progress = (campaign.raised_amount / campaign.goal_amount) * 100;
  const stages = [
    { name: "Spark", min: 0 },
    { name: "Cluster", min: 50 },
    { name: "Wave", min: 250 },
    { name: "Movement", min: 1000 },
    { name: "Storm", min: 5000 },
    { name: "Tidal", min: 10000 },
  ];
  const current = stages.reduce(
    (acc, s) => (campaign.supporter_count >= s.min ? s : acc),
    stages[0]
  );
  const next = stages.find((s) => s.min > campaign.supporter_count);

  return (
    <main className="min-h-screen bg-ink-50" data-testid="dashboard-page">
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-ink-50/85 border-b border-ink-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-sm text-ink-500 hover:text-ink-900"
            data-testid="dashboard-back"
          >
            <ArrowLeft className="h-4 w-4" /> Back to campaign
          </button>
          <div className="text-sm font-medium text-ink-700">Campaign Owner Dashboard</div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-10 md:py-14">
        <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-3">
          Your community
        </div>
        <h1 className="font-display text-4xl md:text-5xl text-ink-900 leading-[1.02]">
          {campaign.patient_name}'s mosaic is in the{" "}
          <span className="font-display-medium text-brand-green">{current.name}</span> stage.
        </h1>
        <p className="mt-3 text-ink-500 max-w-xl">
          {next
            ? `${formatNumber(next.min - campaign.supporter_count)} more guardians to enter "${next.name}".`
            : "You've reached the highest stage. Keep going!"}
        </p>

        {/* Stage progress */}
        <div className="mt-6 flex flex-wrap gap-2" data-testid="dashboard-stages">
          {stages.map((s) => {
            const active = current.name === s.name;
            const reached = campaign.supporter_count >= s.min;
            return (
              <div
                key={s.name}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  active
                    ? "bg-ink-900 text-white border-ink-900"
                    : reached
                    ? "bg-brand-green-soft text-brand-green-dark border-brand-green/30"
                    : "bg-white text-ink-300 border-ink-200"
                }`}
              >
                {s.name} · {formatNumber(s.min)}+
              </div>
            );
          })}
        </div>

        {/* Key metrics — framed as community, not money */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          <MetricCard
            icon={Users}
            label="Total guardians"
            value={formatNumber(campaign.supporter_count)}
            sub="people who chose to act"
            tone="primary"
          />
          <MetricCard
            icon={Sparkles}
            label="New tiles today"
            value={formatNumber(Math.floor(campaign.supporter_count * 0.18))}
            sub="+12% vs yesterday"
            tone="spark"
          />
          <MetricCard
            icon={TrendingUp}
            label="Mosaic completion"
            value={`${progress.toFixed(1)}%`}
            sub={`${formatINR(campaign.raised_amount)} raised`}
            tone="dark"
          />
        </div>

        {/* Two-col: mini-mosaic + supporter messages */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6">
          <div className="rounded-3xl bg-white border border-ink-100 p-6 md:p-8 shadow-soft">
            <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-3">
              Mosaic preview
            </div>
            <div className="grid grid-cols-30 gap-[2px]" style={{ gridTemplateColumns: "repeat(30, minmax(0, 1fr))" }}>
              {[...Array(900)].map((_, i) => {
                const claimed = i % 3 !== 0;
                return (
                  <div
                    key={i}
                    className={`aspect-square rounded-[1px] ${
                      claimed ? "bg-brand-green" : "bg-ink-100"
                    }`}
                    style={claimed ? { opacity: 0.6 + ((i * 7) % 4) * 0.1 } : {}}
                  />
                );
              })}
            </div>
            <div className="mt-4 text-xs text-ink-400">
              Sample view · 30×30 preview · full mosaic is 50×50 tiles
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-ink-100 p-6 shadow-soft">
            <div className="flex items-center gap-2 mb-4">
              <MessageCircle className="h-4 w-4 text-brand-green-dark" />
              <h3 className="font-display-medium text-lg text-ink-900">Recent messages</h3>
            </div>
            <ul className="space-y-3 max-h-[500px] overflow-y-auto no-scrollbar">
              {activity
                .filter((s) => s.message)
                .slice(0, 8)
                .map((s, i) => (
                  <motion.li
                    key={s.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="p-3 rounded-2xl bg-ink-50"
                  >
                    <div className="flex items-baseline justify-between">
                      <div className="text-sm font-semibold text-ink-900">{s.name}</div>
                      <div className="text-[11px] text-ink-400">{s.time_ago}</div>
                    </div>
                    <div className="text-sm text-ink-500 italic mt-1">"{s.message}"</div>
                  </motion.li>
                ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}

function MetricCard({ icon: Icon, label, value, sub, tone }) {
  const tones = {
    primary: "bg-brand-green text-white",
    spark: "bg-spark text-ink-900",
    dark: "bg-ink-900 text-white",
  };
  return (
    <div className="rounded-3xl bg-white border border-ink-100 p-6 shadow-soft" data-testid={`metric-${label.replace(/\s+/g, "-").toLowerCase()}`}>
      <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-5 w-5" strokeWidth={2.2} />
      </div>
      <div className="mt-4 font-display-medium text-4xl text-ink-900 tabular-nums leading-none">{value}</div>
      <div className="mt-2 text-sm font-medium text-ink-700">{label}</div>
      <div className="mt-0.5 text-xs text-ink-400">{sub}</div>
    </div>
  );
}
