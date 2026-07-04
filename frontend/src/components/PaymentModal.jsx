import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Loader2, Heart, Sparkles, ShieldCheck } from "lucide-react";
import { Button } from "./ui/Button";
import { api, RAZORPAY_KEY_ID, absUrl } from "../lib/api";
import { toast } from "sonner";
import { formatNumber } from "../lib/utils";

/**
 * Donor payment flow via Razorpay Checkout — NO login required.
 *
 * Step 1 (intro): show amount + verified seeker → CTA "Pay ₹X securely"
 * Step 1.5 (checkout): Razorpay Checkout modal (Razorpay handles GPay/PhonePe/Paytm/QR/cards)
 *          After success handler fires → we call /donate/verify → allocate tile
 * Step 2 (name): ask optional name → live preview of share card
 * Step 3: onComplete callback → parent routes to /share/:leafNo
 */
export default function PaymentModal({ open, amount, campaign, onClose, onComplete }) {
  const [step, setStep] = useState("intro"); // intro | processing | name
  const [donorName, setDonorName] = useState("");
  const [message, setMessage] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setStep("intro");
    setDonorName("");
    setMessage("");
    setVerifyResult(null);
  }, [open]);

  async function startCheckout() {
    if (!window.Razorpay) {
      toast.error("Payment SDK not loaded yet. Please refresh.");
      return;
    }
    setStep("processing");
    try {
      const trimmedMsg = message.trim().slice(0, 60);
      const order = await api.createOrder({
        campaign_id: campaign.id,
        amount,
        message: trimmedMsg || undefined,
      });

      const options = {
        key: order.razorpay_key_id || RAZORPAY_KEY_ID,
        amount: order.amount_paise,
        currency: "INR",
        name: `EkRupee · ${campaign.patient_name}`,
        description: `Tile for ${campaign.patient_name}'s Hope Mosaic`,
        order_id: order.order_id,
        image: absUrl(campaign.portrait_url),
        theme: { color: "#02A95C" },
        notes: { campaign_id: campaign.id, receipt: order.receipt },
        // Enable UPI explicitly + prioritize it in the checkout UI
        method: {
          upi: true,
          card: true,
          netbanking: true,
          wallet: true,
          emi: false,
          paylater: false,
        },
        config: {
          display: {
            blocks: {
              upi_block: {
                name: "Pay via UPI",
                instruments: [{ method: "upi" }],
              },
            },
            sequence: ["block.upi_block"],
            preferences: { show_default_blocks: true },
          },
        },
        // Prefill contact/email to skip Razorpay's contact-details gate
        prefill: {
          name: "Guardian",
          email: "guardian@ekrupeeapp.in",
          contact: "9999999999",
        },
        modal: {
          ondismiss: () => {
            setStep("intro");
          },
        },
        handler: async (rzpRes) => {
          try {
            const verified = await api.verifyPayment({
              razorpay_order_id: rzpRes.razorpay_order_id,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature: rzpRes.razorpay_signature,
            });
            setVerifyResult(verified);
            setStep("name");
          } catch (e) {
            toast.error("Payment verification failed. Support has been notified.");
            setStep("intro");
          }
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        toast.error(resp.error?.description || "Payment failed");
        setStep("intro");
      });
      rzp.open();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not start payment");
      setStep("intro");
    }
  }

  function finishAndShare() {
    if (verifyResult) {
      onComplete({
        ...verifyResult,
        name: donorName.trim() || "Anonymous Guardian",
        message: message.trim().slice(0, 60),
      });
    }
  }

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] bg-ink-900/60 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
        data-testid="payment-modal"
      >
        <motion.div
          initial={{ scale: 0.96, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.96, y: 20, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-[28px] shadow-2xl w-full max-w-md overflow-hidden relative"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 h-9 w-9 rounded-full bg-ink-50 hover:bg-ink-100 flex items-center justify-center z-10"
            data-testid="close-payment-modal"
            aria-label="Close"
          >
            <X className="h-4 w-4 text-ink-500" />
          </button>

          {step === "intro" && (
            <div className="p-8" data-testid="step-intro">
              <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-2">
                Add your tile
              </div>
              <h2 className="font-display text-4xl text-ink-900 leading-[1.02] mb-2">
                Pay{" "}
                <span className="text-brand-green font-display-medium">₹{amount}</span>{" "}
                to {campaign.patient_name}
              </h2>
              <p className="text-sm text-ink-400 mb-6 leading-relaxed">
                Powered by Razorpay · Pay with any UPI app · Money settles directly to the verified
                campaign account.
              </p>

              <div className="rounded-2xl bg-ink-50 p-4 flex items-center gap-3 mb-3">
                <div className="h-11 w-11 rounded-xl bg-brand-green-soft flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-brand-green-dark" />
                </div>
                <div className="flex-1 leading-tight">
                  <div className="text-sm font-semibold text-ink-900">Bank-grade encryption</div>
                  <div className="text-xs text-ink-400">
                    Razorpay never stores your UPI PIN or card details.
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-brand-green-soft/50 border border-brand-green/15 p-3 flex items-center gap-2.5 mb-5" data-testid="no-spam-note">
                <div className="text-lg" aria-hidden>🤝</div>
                <div className="text-xs text-brand-green-ink leading-snug">
                  <span className="font-semibold">We won't spam you.</span>{" "}
                  No emails, no calls, no marketing — ever. Your details stay private.
                </div>
              </div>

              <div className="mb-5" data-testid="tile-message-wrap">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="tile-message" className="text-xs font-semibold text-ink-500">
                    Leave a note on your tile{" "}
                    <span className="text-ink-300 font-normal">· optional</span>
                  </label>
                  <span className={`text-[10px] tabular-nums ${message.length > 55 ? "text-coral" : "text-ink-300"}`}>
                    {message.length}/60
                  </span>
                </div>
                <textarea
                  id="tile-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 60))}
                  placeholder="Stay strong, little one 💚"
                  rows={2}
                  maxLength={60}
                  className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-ink-100 focus:border-brand-green focus:outline-none text-sm bg-white resize-none"
                  data-testid="tile-message-input"
                />
                <div className="mt-1 text-[10px] text-ink-400 leading-snug">
                  Appears on your tile in the Hope Mosaic — and in your WhatsApp share card.
                </div>
              </div>

              <Button
                onClick={startCheckout}
                size="lg"
                className="w-full"
                data-testid="pay-now-btn"
              >
                Pay ₹{amount} securely
                <Heart className="h-4 w-4" fill="currentColor" />
              </Button>

              <p className="mt-4 text-[11px] text-ink-400 text-center leading-relaxed">
                By continuing you agree to EkRupee's Terms · No account required
              </p>
            </div>
          )}

          {step === "processing" && (
            <div className="p-16 text-center" data-testid="step-processing">
              <Loader2 className="h-8 w-8 animate-spin text-brand-green mx-auto mb-4" />
              <div className="font-display text-xl text-ink-900">Opening secure payment…</div>
              <div className="text-sm text-ink-400 mt-2">
                Complete the payment in the Razorpay window.
              </div>
            </div>
          )}

          {step === "name" && verifyResult && (
            <div className="p-8" data-testid="step-name">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-6 w-6 rounded-full bg-brand-green flex items-center justify-center">
                  <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                </div>
                <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark">
                  Payment received
                </div>
              </div>
              <h2 className="font-display text-3xl text-ink-900 leading-tight">
                Tile{" "}
                <span className="text-brand-green font-display-medium">
                  #{formatNumber(verifyResult.leaf_number)}
                </span>{" "}
                is yours.
              </h2>
              <p className="text-sm text-ink-400 mt-2 mb-5">
                What name should appear on your tile?{" "}
                <span className="text-ink-300">(optional)</span>
              </p>

              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Anonymous Guardian"
                maxLength={40}
                className="w-full h-12 px-4 rounded-2xl border-2 border-ink-100 focus:border-brand-green focus:outline-none text-sm font-medium bg-white"
                data-testid="donor-name-input"
                autoFocus
              />
              <div className="mt-2 text-[11px] text-ink-400 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-brand-green" />
                Only a first name is shown publicly · we never share or email you.
              </div>

              <div className="mt-5">
                <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-ink-400 mb-2">
                  Preview of your share card
                </div>
                <div
                  className="relative rounded-2xl overflow-hidden aspect-[9/12] shadow-lift"
                  style={{ background: "linear-gradient(160deg, #017F45 0%, #02A95C 50%, #0BC178 100%)" }}
                  data-testid="share-card-preview"
                >
                  <div className="absolute inset-0 p-5 flex flex-col justify-between text-white">
                    <div>
                      <div className="text-[9px] tracking-[0.3em] font-bold opacity-90" style={{ color: "#F2C94C" }}>
                        EKRUPEE · 2026
                      </div>
                      <div className="text-[11px] font-semibold opacity-85 mt-0.5">
                        {donorName.trim() || "Anonymous Guardian"} added
                      </div>
                    </div>
                    <div>
                      <div className="font-display text-[38px] leading-none">
                        Tile
                        <span className="block font-display-medium" style={{ color: "#F2C94C", fontSize: "56px", lineHeight: 0.9 }}>
                          #{formatNumber(verifyResult.leaf_number)}
                        </span>
                      </div>
                      <div className="mt-2 text-sm opacity-90">to the Hope Mosaic.</div>
                    </div>
                    <div className="text-[10px] opacity-80 flex items-center gap-1">
                      <Sparkles className="h-2.5 w-2.5" />
                      One rupee, one tile
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="mt-5 rounded-2xl bg-brand-green/10 border border-brand-green/25 p-3.5 flex items-start gap-2.5"
                data-testid="share-ask-inline"
              >
                <div className="text-lg" aria-hidden>💚</div>
                <div className="text-xs text-brand-green-ink leading-snug">
                  <span className="font-semibold">Please share this on WhatsApp / Instagram.</span>{" "}
                  Your ₹{amount} bought Aaravi 1 tile — one share can bring{" "}
                  <span className="font-semibold">3 more</span>. It's the biggest help you can offer.
                </div>
              </div>

              <Button
                onClick={finishAndShare}
                size="lg"
                className="w-full mt-4"
                data-testid="see-full-share-btn"
              >
                Share Aaravi's story
                <Heart className="h-4 w-4" fill="currentColor" />
              </Button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
