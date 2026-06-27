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
import { api } from "../lib/api";

export default function Landing() {
  const [campaign, setCampaign] = useState(null);
  const [supporters, setSupporters] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const [c, s, a] = await Promise.all([
          api.getCampaign(),
          api.getSupporters(2500),
          api.getActivity(15),
        ]);
        setCampaign(c);
        setSupporters(s);
        setActivity(a);
      } catch (e) {
        toast.error("Could not load campaign");
      }
    })();
  }, []);

  async function handleDonate(amount) {
    setLoading(true);
    try {
      // ============================================================
      // !!! UPI BANK-TO-BANK PAYMENT INTEGRATION — COMMENTED OUT !!!
      // ============================================================
      // const upiIntent =
      //   `upi://pay?pa=${campaign.seeker_vpa}` +
      //   `&pn=EkRupee-${campaign.patient_name}` +
      //   `&am=${amount}` +
      //   `&cu=INR` +
      //   `&tn=EkRupee+leaf+${Date.now()}`;
      // window.location.href = upiIntent;
      // return; // wait for webhook confirmation before showing share card
      // ============================================================

      const res = await api.donate({ amount });
      // refresh data
      const [s, a] = await Promise.all([api.getSupporters(2500), api.getActivity(15)]);
      setSupporters(s);
      setActivity(a);
      setCampaign((c) => ({
        ...c,
        raised_amount: c.raised_amount + amount,
        supporter_count: c.supporter_count + 1,
      }));
      toast.success(`Tile #${res.leaf_number} added!`, {
        description: "Take your share card to spread the movement.",
        action: {
          label: "Share",
          onClick: () => navigate(`/share/${res.leaf_number}`),
        },
      });
      // auto-route to share card
      setTimeout(() => navigate(`/share/${res.leaf_number}`), 700);
    } catch (e) {
      toast.error("Could not add your tile. Try again.");
    } finally {
      setLoading(false);
    }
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
      {/* Nav */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-ink-50/80 border-b border-ink-100">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative h-8 w-8 rounded-xl bg-gradient-to-br from-brand-green to-brand-green-dark grid place-items-center">
              <span className="text-white font-display-medium text-sm">₹</span>
            </div>
            <div className="font-display-medium text-xl text-ink-900 tracking-tight">
              EkRupee
            </div>
          </div>
          <button
            onClick={() => navigate("/dashboard")}
            className="text-sm text-ink-500 hover:text-ink-900 transition"
            data-testid="nav-dashboard"
          >
            For campaign owners →
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <Hero
          campaign={campaign}
          onAddTile={() => document.getElementById("contribute")?.scrollIntoView({ behavior: "smooth" })}
          onShare={() => navigate("/share/0")}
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
        loading={loading}
        supporterCount={campaign.supporter_count}
      />
    </main>
  );
}
