import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Heart } from "lucide-react";
import Hero from "../components/Hero";
import HopeMosaic from "../components/HopeMosaic";
import ActivityFeed from "../components/ActivityFeed";
import TrustRow from "../components/TrustRow";
import StoryAndDocs from "../components/StoryAndDocs";
import StickyContributeBar from "../components/StickyContributeBar";
import PaymentModal from "../components/PaymentModal";
import { api, CAMPAIGN_SLUG } from "../lib/api";

export default function Landing() {
  const [campaign, setCampaign] = useState(null);
  const [supporters, setSupporters] = useState([]);
  const [activity, setActivity] = useState([]);
  const [modalAmount, setModalAmount] = useState(null);
  const navigate = useNavigate();

  async function refreshAll() {
    const [c, s, a] = await Promise.all([
      api.getCampaign(),
      api.getSupporters(CAMPAIGN_SLUG, 3000),
      api.getActivity(CAMPAIGN_SLUG, 15),
    ]);
    setCampaign(c);
    setSupporters(s);
    setActivity(a);
  }

  useEffect(() => {
    refreshAll().catch(() => toast.error("Could not load campaign"));
  }, []);

  function handleDonate(amount) {
    setModalAmount(amount);
  }

  function handlePaymentComplete(res) {
    setModalAmount(null);
    toast.success(`Tile #${res.leaf_number} added!`);
    refreshAll();
    const qs = res.message ? `?msg=${encodeURIComponent(res.message)}` : "";
    navigate(`/share/${res.leaf_number}${qs}`);
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-50">
        <div className="flex items-center gap-3 text-ink-500">
          <Heart className="h-5 w-5 text-brand-green animate-pulse" fill="currentColor" />
          <span className="font-display text-lg">Loading the mosaic…</span>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-ink-50 pb-40" data-testid="landing-page">
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-ink-50/80 border-b border-ink-100">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative h-8 w-8 rounded-xl bg-gradient-to-br from-brand-green to-brand-green-dark grid place-items-center">
              <span className="text-white font-display-medium text-sm">₹</span>
            </div>
            <div className="font-display-medium text-xl text-ink-900 tracking-tight">EkRupee</div>
          </div>
          <button
            onClick={() => navigate("/admin")}
            className="text-sm text-ink-500 hover:text-ink-900 transition"
            data-testid="nav-admin"
          >
            Admin →
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <Hero
          campaign={campaign}
          onAddTile={() =>
            document.getElementById("contribute")?.scrollIntoView({ behavior: "smooth" })
          }
          onShare={() => navigate(`/share/${campaign.supporter_count}`)}
        />

        <div className="my-12">
          <TrustRow />
        </div>

        <section className="my-16 md:my-24" id="contribute">
          <HopeMosaic supporters={supporters} />
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-8 my-16 md:my-20">
          <StoryAndDocs campaign={campaign} />
          <ActivityFeed items={activity} />
        </section>
      </div>

      <StickyContributeBar
        onDonate={handleDonate}
        loading={false}
        supporterCount={campaign.supporter_count}
      />

      <PaymentModal
        open={modalAmount !== null}
        amount={modalAmount}
        campaign={campaign}
        onClose={() => setModalAmount(null)}
        onComplete={handlePaymentComplete}
      />
    </main>
  );
}
