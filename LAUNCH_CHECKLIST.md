# EkRupee — Beta Launch Checklist 🚀

**Goal:** Go live at `ekrupeeapp.in` accepting real ₹1 donations to a verified medical campaign, with legal compliance and monitoring in place.

**Estimated total effort:** 5–7 days (mostly waiting on 3rd-party approvals — actual hands-on work is ~2 days).

Legend: 🔴 **P0 blocker** · 🟡 **P0 strongly recommended** · 🟢 **P1 nice-to-have** · ⏳ **P2 post-launch**

---

## 1. 💳 Payments — Razorpay (P0)

Razorpay is the #1 blocker. Everything else is meaningless if donors can't actually pay.

- [ ] 🔴 **Get real Razorpay Test Secret** and share with me
  - **You:** Log in → [dashboard.razorpay.com](https://dashboard.razorpay.com) → toggle to **Test Mode** → Account & Settings → API Keys → click **Show/Regenerate Test Key** → copy secret
  - **Time:** 5 min
  - **Blocks:** All ₹1 donation E2E testing
- [ ] 🔴 **Test the full ₹1 payment flow** on preview once secret is added
  - **Me:** Send ₹1 via `success@razorpay` UPI VPA → verify tile is allocated → verify share card appears
  - **Time:** 10 min
- [ ] 🔴 **Activate Razorpay Live Mode** on your business account
  - **You:** Razorpay dashboard → Account & Settings → Activate Live Mode → submit KYC docs (PAN, GSTIN if any, Aadhaar, bank account, business proof)
  - **Time:** 1 day filling forms + **3–7 business days** Razorpay approval
  - **Blocks:** Accepting real money
- [ ] 🔴 **Enable UPI collection** in Razorpay Live account
  - **You:** Razorpay dashboard → Settings → Payment Methods → enable UPI, cards, netbanking, wallets
  - **Time:** 5 min after Live activation
- [ ] 🔴 **Configure webhook URL**
  - **You:** Razorpay dashboard → Settings → Webhooks → Add URL: `https://ekrupeeapp.in/api/webhooks/razorpay` → select events: `payment.captured`, `payment.failed`
  - **Me:** wire up the webhook handler in backend (already scaffolded)
  - **Time:** 15 min
- [ ] 🔴 **Add Live keys to production `.env`** (after deploy)
  - **Both:** Replace `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` + `RAZORPAY_WEBHOOK_SECRET` in prod env
  - **Time:** 5 min

---

## 2. 📜 Legal Pages (P0 — Razorpay REQUIRES all 3 before Live activation)

Without these 3 pages linked on your site, Razorpay will refuse to activate Live Mode.

- [ ] 🔴 **Privacy Policy** at `/privacy`
  - **Me:** Draft copy tailored to Indian medical crowdfunding (covers: what data you collect from donors, how you store it, GDPR-ish protections, how to request deletion)
  - **You:** Review, add your registered business name + address, sign off
  - **Time:** Me 30 min + You 30 min review
- [ ] 🔴 **Terms of Service** at `/terms`
  - **Me:** Draft covering platform T&Cs (donations are non-refundable except in specific cases, verification process, no guarantee of tile order, IP ownership)
  - **You:** Review, sign off
  - **Time:** Me 30 min + You 30 min review
- [ ] 🔴 **Refund & Cancellation Policy** at `/refund`
  - **Me:** Draft — micro-donations are typically non-refundable except in fraud/duplicate cases. Razorpay dispute process handles the rest.
  - **You:** Review, sign off
  - **Time:** Me 20 min + You 20 min review
- [ ] 🔴 **Contact page** at `/contact` (or `/support`)
  - Must have a real support email (`help@ekrupeeapp.in`) + physical address
  - **You:** Confirm your registered business address
  - **Me:** Build the page
  - **Time:** 20 min
- [ ] 🟡 **Cookie / consent banner** (if targeting EU visitors)
  - **Me:** Add a lightweight consent banner
  - **Time:** 30 min
- [ ] 🟡 **Add all legal links to footer** on every page
  - **Me:** Build a global footer with Privacy · Terms · Refund · Contact · About
  - **Time:** 15 min

---

## 3. 🌐 Domain & Deployment (P0)

- [ ] 🔴 **Buy `ekrupeeapp.in`** domain
  - **You:** Namecheap (~₹800/yr) OR GoDaddy (~₹1200/yr) OR Google Domains
  - **Time:** 15 min
- [ ] 🔴 **Choose deployment platform**
  - Recommendation: **Emergent Deploy** (fastest, ~30 min setup, 50 credits/mo). Alternatives: Railway (~$5/mo), Render (free tier with cold starts).
  - **You:** Decide + share preference
- [ ] 🔴 **Deploy to production**
  - **Me:** Click "Deploy" in Emergent, configure env vars for production
  - **Time:** 30 min
- [ ] 🔴 **Point DNS to production**
  - **You:** Add A/CNAME records at your domain registrar as I specify
  - **Time:** 5 min setup + 15 min–4 hr propagation
- [ ] 🔴 **Confirm HTTPS + SSL certificate** works
  - **Me:** Verify auto-issued cert, force HTTPS redirect
  - **Time:** 10 min

---

## 4. 🔒 Security & Config (P0)

- [ ] 🔴 **Lock down CORS to `ekrupeeapp.in`** only (currently `*`)
  - **Me:** Update `backend/.env` → `CORS_ORIGINS=https://ekrupeeapp.in,https://www.ekrupeeapp.in`
  - **Time:** 5 min
- [ ] 🔴 **Add rate limiting on donation endpoints**
  - **Me:** Add `slowapi` middleware → 5 orders/min per IP on `/api/donate/order`
  - **Time:** 30 min
- [ ] 🔴 **Update Google OAuth redirect URIs** for production
  - **You:** Google Cloud Console → Credentials → your OAuth Client → add `https://ekrupeeapp.in/api/auth/google/callback`
  - **Time:** 5 min
- [ ] 🔴 **Rotate all secrets** for production (in case any were shared)
  - **Both:** Generate a new Google OAuth Client Secret, new Razorpay webhook secret, new Google Cloud Console verified test users list
  - **Time:** 15 min
- [ ] 🟡 **Add security headers** (X-Frame-Options, CSP, HSTS)
  - **Me:** Add FastAPI security middleware
  - **Time:** 20 min
- [ ] 🟡 **Enable MongoDB Atlas backups** (or equivalent for Emergent MongoDB)
  - **Me:** Verify auto-backups are on
  - **Time:** 10 min

---

## 5. 📝 Content & Copy (P0)

- [ ] 🔴 **Real Aaravi patient docs uploaded to `/admin/review/ek_aaravi_2026`**
  - **You:** Portrait photo + 2-3 hospital estimate PDFs / Aadhaar redacted / diagnosis letter
  - Currently the seed uses stock imagery
  - **Time:** 30 min
- [ ] 🔴 **Verify seeker VPA is a real, working UPI ID** owned by Aaravi's family
  - **You:** Coordinate with the family, get their UPI VPA
  - **Time:** 30 min
- [ ] 🔴 **Confirm Aaravi's story is accurate** and reviewed by the family
  - **You:** Review current story in DB, edit via `/admin/review/ek_aaravi_2026` if needed
  - **Time:** 15 min
- [ ] 🟡 **Get consent-to-fundraise form** signed by Aaravi's guardians
  - **You:** Print + sign + scan a simple consent form (I can draft template)
  - **Time:** 30 min

---

## 6. 📄 Marketing / Info Pages (P0 for trust, P1 for content depth)

- [ ] 🔴 **`/how-it-works` page** — 3-step explainer
  - **Me:** Build page (Give ₹1 → Get a tile → Share to bring more)
  - **Time:** 45 min
- [ ] 🔴 **`/faq` page** — 8-10 common questions
  - **Me:** Draft + build
  - **You:** Review, add any missing questions
  - **Time:** Me 30 min + You 15 min
- [ ] 🟡 **`/about` page** — mission, story, team
  - **You:** Share what you want in the story (why you started EkRupee, your background)
  - **Me:** Build page from your input
  - **Time:** You 20 min brief + Me 30 min
- [ ] 🟡 **`/for-seekers` page** — for families wanting to raise funds
  - Explains verification process, how to apply, timeline
  - **Me:** Draft + build
  - **Time:** 30 min

---

## 7. 📊 Analytics & Monitoring (P0)

You **need** to know when things break at 2am.

- [ ] 🔴 **Google Analytics 4** or **PostHog** (I recommend PostHog — better privacy story for India)
  - **You:** Create account + share tracking ID/key
  - **Me:** Wire up in `index.html` + track key events (donation-started, donation-completed, shared)
  - **Time:** You 10 min + Me 30 min
- [ ] 🔴 **Backend error alerts** (Sentry free tier — 5K events/mo)
  - **You:** Create sentry.io account, share DSN
  - **Me:** Add Sentry FastAPI middleware
  - **Time:** You 10 min + Me 20 min
- [ ] 🟡 **Uptime monitoring** (UptimeRobot free — pings every 5 min)
  - **You:** Create free account + add monitors for `/` and `/api/campaigns`
  - **Time:** 15 min
- [ ] 🟢 **Slack/Discord alerts** for new donations (motivator!)
  - **Me:** Wire a webhook that pings your channel on each successful donation
  - **Time:** 30 min

---

## 8. 🎨 Assets & Polish (P0)

- [x] ~~Logo (green paise-coin, engraved ₹)~~ ✅ done
- [x] ~~Favicon~~ ✅ done
- [ ] 🔴 **Open Graph share image** (`og-image.png`) — 1200×630px, shown when someone shares the URL on WhatsApp/Twitter/Facebook
  - **Me:** Generate from logo + tagline
  - **Time:** 20 min
- [ ] 🔴 **Twitter/X Card meta tags** in `index.html`
  - **Me:** Add `<meta>` tags
  - **Time:** 10 min
- [ ] 🟡 **Apple/Android app icon variants** (for PWA install prompt)
  - **Me:** Generate 180×180 and 512×512 versions
  - **Time:** 15 min

---

## 9. 🧪 Pre-Launch Testing (P0 — day before launch)

- [ ] 🔴 **End-to-end donation test** with real ₹1 from your personal UPI
  - **You + Me:** Go through the full flow → verify tile appears → verify share works → verify webhook fired → verify money settles into Aaravi's bank account
  - **Time:** 45 min
- [ ] 🔴 **Test with 5 friends** on WhatsApp — collect feedback
  - **You:** Share link with 5 people you trust, ask them to donate ₹1, watch them use it (or ask for screenshots of any confusion)
  - **Time:** 1 hour
- [ ] 🔴 **Mobile responsive check** on real phones
  - **You:** iOS Safari, Android Chrome — check the whole flow
  - **Time:** 30 min
- [ ] 🟡 **Cross-browser check** (Chrome, Safari, Firefox, Edge)
  - **Me:** Run automated smoke tests
  - **Time:** 30 min
- [ ] 🟡 **Load test** with 100 concurrent users
  - **Me:** Run `hey` or `k6` against `/api/campaigns` and `/api/donate/order`
  - **Time:** 30 min

---

## 10. 🚀 Launch Day (P0)

- [ ] 🔴 **Flip Razorpay to Live keys** on production
  - **Both:** Copy Live keys → prod `.env` → deploy → smoke test with ₹1
  - **Time:** 20 min
- [ ] 🔴 **Announce on WhatsApp**
  - **You:** Post in family/friends/college groups with the campaign URL + your personal note
  - **Time:** 30 min
- [ ] 🔴 **Post on LinkedIn/Twitter/Instagram**
  - **You:** Share the origin story + Aaravi's story
  - **Time:** 30 min
- [ ] 🟡 **Reach out to 3-5 Indian medical/NGO Twitter accounts** for a retweet
  - **You:** DM curated accounts (e.g., @IamRoshinSinha, @medgurgaon, hospital handles)
  - **Time:** 1 hr
- [ ] 🟡 **Prepare launch thread on Twitter/LinkedIn** ahead of time
  - **Me:** Draft the thread copy for you to edit
  - **Time:** 30 min

---

## 📈 Post-Launch (Week 1) — P1

- [ ] 🟢 Move image uploads from local disk → Cloudinary (for durability)
- [ ] 🟢 Multi-campaign public listing (`/campaigns` + `/c/:slug`)
- [ ] 🟢 Auto-end on deadline expiry (background cron)
- [ ] 🟢 Milestone push emails (SendGrid) — "we crossed 1000 tiles!"
- [ ] 🟢 Referral leaderboard on the landing page
- [ ] 🟢 Server-side rendered OG cards per share (dynamic Tile #N cards)
- [ ] 🟢 PWA + push notifications for tile milestones

---

## ⏳ Post-MVP (Month 1+) — P2

- [ ] Multi-language (Hindi, Telugu, Tamil translation of landing)
- [ ] WhatsApp Business API for donation receipts
- [ ] Admin bank reconciliation view (Razorpay settlements CSV import)
- [ ] Trusts/80G tax-deduction receipts (needs NGO registration)
- [ ] Payment retries + Recurring donations
- [ ] AI-generated share card variations
- [ ] Donor referral rewards

---

## 📊 Summary — What to work on RIGHT NOW

**You (in order):**
1. 🔴 Get Razorpay Test Secret (5 min) — **share this next message and I unblock the payment flow instantly**
2. 🔴 Start Razorpay Live activation KYC (~1 hr today, then wait 3-7 days)
3. 🔴 Buy `ekrupeeapp.in` (~15 min today)
4. 🔴 Coordinate with Aaravi's family for real docs + UPI VPA
5. 🔴 Choose deployment platform (recommend Emergent Deploy)

**Me (as soon as you unblock):**
1. 🔴 Fix Razorpay + test end-to-end
2. 🔴 Draft + build Privacy/Terms/Refund pages
3. 🔴 Build How-it-works + FAQ + Footer
4. 🔴 Wire analytics + Sentry
5. 🔴 Deploy to production

---

## ⏰ Realistic timeline

- **Day 1 (today):** You get Razorpay secret + start KYC + buy domain. I fix payments + build legal pages.
- **Day 2:** You review legal copy + upload real Aaravi docs. I build marketing pages + footer + analytics.
- **Day 3:** You share with 5 friends for feedback. I fix bugs.
- **Day 4-6:** Razorpay Live approval waiting. Meanwhile I polish + write launch tweets.
- **Day 7:** 🚀 **BETA LIVE**. Announce.

Reasonable target: **beta live within 7 days**.

---

*Last updated: {{TODAY}} — track progress by ticking boxes as you go.*
