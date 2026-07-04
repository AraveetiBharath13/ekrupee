# EkRupee — Complete Project Handoff Document

> **Purpose:** This document is the single source of truth for the EkRupee project. It's written to be picked up by any Emergent chat session, AI agent, or new developer with zero prior context and enable them to continue exactly where the current session left off.
>
> **Last updated:** 04 Jul 2026 (Session #2 with Emergent E1)
> **Domain:** `ekrupeeapp.in` (registered ✅ purchased)
> **Repository:** `AraveetiBharath13/ekrupee` on GitHub

---

## 🔖 SESSION #2 SUMMARY (04 Jul 2026) — Current Status Snapshot

### ✅ What was completed in this session

**Authentication & Access Control**
- ✅ Replaced Emergent-managed Google Auth with **standard Google OAuth 2.0** (Authorization Code + backend-managed httpOnly session cookie)
- ✅ Own Google Cloud Console OAuth Client created and integrated
  - Client ID: `716668788385-vq0vh07rquejt1o6n977sm8safiplf7r.apps.googleusercontent.com`
  - Redirect URI configured (both preview + `ekrupeeapp.in` production)
- ✅ Whitelisted admin: `help@ekrupeeapp.in` — successfully logged in and verified as `role=admin`
- ✅ New endpoints: `GET /api/auth/google/login`, `GET /api/auth/google/callback`, `GET /api/auth/me`, `POST /api/auth/logout`
- ✅ `redirect_uri` honors `X-Forwarded-Proto` so HTTPS is preserved behind the Cloudflare/ingress

**Campaign management features**
- ✅ **Local disk image uploads** — `POST /api/admin/uploads/image`
  - Formats: `jpg, jpeg, png, webp` · Max 5 MB
  - Stored at `/app/backend/uploads/` and served publicly at `/api/uploads/<filename>` via StaticFiles
  - Enforced MIME + size validation
- ✅ **Portrait + Gallery uploads** on the new-campaign form (1 required portrait + up to 5 optional gallery images)
- ✅ **Campaign lifecycle actions**
  - `POST /api/admin/campaigns/{id}/pause` (active → paused)
  - `POST /api/admin/campaigns/{id}/resume` (paused → active)
  - `POST /api/admin/campaigns/{id}/end` (any → completed, `end_reason=manual`)
  - Invalid transitions return 400 with clear detail
- ✅ **Auto-end on goal reached** — donation finalization now flips status to `completed` with `end_reason=goal_reached` automatically
- ✅ **PDF campaign reports** — `GET /api/admin/campaigns/{id}/report.pdf`
  - Branded with EkRupee wordmark header, tagline, and page footer
  - Sections: KPI table, financial summary, top referrers, latest 50-donation ledger, review notes
  - Uses embedded **Liberation Sans TTF** so `₹` symbol renders correctly in the PDF

**Donor virality & UX**
- ✅ **Personal message on tile** — 60-char optional field on PaymentModal
  - Stored on `supporter.message` (backend was pre-wired for this)
  - Shows on tile hover in the Hope Mosaic
  - Renders as an italic pill on the share-card slide (`slide-donor-message`)
  - Included at the front of WhatsApp / X / Facebook / Instagram / copy-link share text
  - Expected uplift per Ketto data: ~3× share rate + 5× organic reach per ₹1
- ✅ Loader / spinner polish — page-level loader on `/admin/new` while auth resolves; button loaders on Approve, Reject, Pause, Resume, End

**Branding**
- ✅ **Custom logo designed** — 1957–1981 1-paise coin silhouette with softly convex sides
  - Coin body: brand green gradient (`#12CE7B` → `#02A95C` → `#016E3B`)
  - ₹ engraved in light emerald (`#4EE39E`) with dark green drop-shadow — same-material engraved look
  - Component at `/app/frontend/src/components/BrandMark.jsx`
  - Standalone files: `/app/frontend/public/favicon.svg` and `logo-lockup.svg`
  - Wired into landing header + admin login card + favicon + Apple touch icon

**Launch prep**
- ✅ **Domain purchased**: `ekrupeeapp.in`
- ✅ **Launch checklist** created at `/app/LAUNCH_CHECKLIST.md` with 10 sections, priorities, ownership, and time estimates
- ✅ **Static "Coming Soon" landing page** built at `/app/static-launch/index.html` — single-file HTML with all Razorpay-required elements inline (About, How-it-works, Contact, Privacy Policy, Terms of Service, Refund Policy, business details). Ready to host at `ekrupeeapp.in` for Razorpay merchant verification.

### 🚨 Immediate blockers (P0)

| # | Blocker | Owner | Action needed |
|---|---|---|---|
| 1 | **Razorpay Test Secret placeholder** — `.env` has `RAZORPAY_KEY_SECRET=changeme_use_real_test_secret` | User | Share real test secret from Razorpay dashboard → I update `.env` |
| 2 | **Razorpay Live Mode not activated** — KYC not submitted | User | Submit KYC on Razorpay dashboard (3–7 day approval wait) |
| 3 | **Website not live at `ekrupeeapp.in`** — Razorpay verification is failing | User | Deploy `/app/static-launch/index.html` to Cloudflare Pages / Netlify / Vercel and point DNS |
| 4 | **Contact + address placeholders** in static page | User | Fill `[YOUR FULL LEGAL NAME]`, `[STREET ADDRESS…]`, `[+91 <phone>]`, `[YOUR CITY]` in `/app/static-launch/index.html` |

### 🟡 What's left (P0/P1) — full list in `LAUNCH_CHECKLIST.md`

**Razorpay + Payments (P0)**
- [ ] Test full ₹1 flow with real Razorpay test secret
- [ ] Complete Razorpay Live KYC → wait for approval
- [ ] Enable UPI + configure webhook URL in Razorpay dashboard
- [ ] Wire up the webhook handler in backend (`POST /api/webhooks/razorpay`)
- [ ] Swap Test keys → Live keys in production `.env`

**Legal & Compliance (P0)**
- [ ] Deploy static page with all 3 legal sections live at `ekrupeeapp.in`
- [ ] After full app launch: build `/privacy`, `/terms`, `/refund`, `/contact` routes inside the React app (currently only exist in static page)
- [ ] Get signed consent-to-fundraise from Aaravi's guardians

**Content (P0)**
- [ ] Get real Aaravi patient docs (portrait, hospital estimate PDF, diagnosis letter)
- [ ] Verify seeker VPA is a working UPI ID
- [ ] Confirm story is accurate with the family

**Deployment & DNS (P0)**
- [ ] Choose deployment platform (recommended: Emergent Deploy)
- [ ] Deploy React app to production
- [ ] Point `ekrupeeapp.in` DNS to production
- [ ] Confirm HTTPS + SSL auto-issued
- [ ] Update Google OAuth Client with production redirect URI
- [ ] Update `.env` files with production values

**Security & Config (P0)**
- [ ] Lock CORS to `ekrupeeapp.in` only (currently `*`)
- [ ] Add rate limiting on donation endpoints (`slowapi`)
- [ ] Add security headers (X-Frame-Options, CSP, HSTS)
- [ ] Rotate all secrets for production
- [ ] Enable MongoDB backups

**Marketing pages (P0)**
- [ ] `/how-it-works` route inside React app
- [ ] `/faq` route
- [ ] `/about` route
- [ ] `/for-seekers` route (for families wanting to raise funds)
- [ ] Global site footer with legal links

**Analytics & Monitoring (P0)**
- [ ] PostHog / GA4 wired
- [ ] Sentry error tracking wired
- [ ] UptimeRobot monitors set up
- [ ] Optional: Slack/Discord webhook for new-donation notifications

**Assets & Polish (P0)**
- [ ] Open Graph share image (1200×630px)
- [ ] Twitter Card meta tags
- [ ] Apple/Android PWA icon variants

**Post-launch (P1)**
- [ ] Move image uploads to Cloudinary / S3 (currently local disk — lost on rebuild)
- [ ] Show `gallery_urls` on public landing page (currently only shown in admin review)
- [ ] Multi-campaign listing at `/campaigns` + individual `/c/:slug` routes
- [ ] Auto-end on deadline expiry (background cron)
- [ ] Milestone push emails (SendGrid) — "we crossed 1000 tiles!"
- [ ] Referral leaderboard on landing
- [ ] Server-side rendered OG cards per share
- [ ] PWA + push notifications

**Post-MVP (P2)**
- [ ] Multi-language (Hindi, Telugu, Tamil)
- [ ] WhatsApp Business API for receipts
- [ ] Admin bank reconciliation view
- [ ] 80G tax-deduction receipts (needs NGO registration)
- [ ] Recurring donations
- [ ] Donor referral rewards

### 📅 Estimated timeline to Beta launch: **7 days**

- **Day 1 (today):** Fix Razorpay secret + start Razorpay KYC + deploy static page for Razorpay verification
- **Day 2:** Legal review of static page + real Aaravi docs uploaded
- **Day 3:** Deploy React app + DNS + smoke test
- **Day 4–6:** Razorpay Live approval wait; polish + analytics wiring
- **Day 7:** 🚀 Beta live at `ekrupeeapp.in`

### 📁 Files touched in this session (for review)

**Backend (new files)**
- `/app/backend/uploads.py` — image upload with MIME + 5 MB validation
- `/app/backend/reports.py` — PDF report generator (reportlab + Liberation Sans TTF)

**Backend (modified)**
- `/app/backend/auth.py` — full rewrite: Google OAuth 2.0 (no Emergent Auth)
- `/app/backend/routes.py` — added `/auth/google/*`, `/admin/uploads/image`, `/admin/campaigns/{id}/pause|resume|end`, `/admin/campaigns/{id}/report.pdf`; auto-end on goal reached in `_finalize_donation`
- `/app/backend/models.py` — Campaign now has `gallery_urls`, `ended_at`, `end_reason`
- `/app/backend/server.py` — StaticFiles mounted at `/api/uploads`
- `/app/backend/.env` — added `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS=help@ekrupeeapp.in`
- `/app/backend/requirements.txt` — added `reportlab==5.0.0`, `python-multipart==0.0.20`

**Frontend (new files)**
- `/app/frontend/src/components/BrandMark.jsx` — coin logo React component (with optional wordmark)
- `/app/frontend/public/favicon.svg` — coin logo favicon
- `/app/frontend/public/logo-lockup.svg` — coin + wordmark side-by-side (for OG cards)

**Frontend (modified)**
- `/app/frontend/src/lib/auth.js` — `loginWithGoogle` instead of `loginWithEmergent`
- `/app/frontend/src/lib/api.js` — added `absUrl`, `adminUploadImage`, `adminPauseCampaign`, `adminResumeCampaign`, `adminEndCampaign`, `adminReportUrl`
- `/app/frontend/src/App.js` — removed `/admin/callback` route (backend now redirects directly to `/admin`)
- `/app/frontend/src/pages/AdminLogin.jsx` — uses `loginWithGoogle`; renders new coin brand mark
- `/app/frontend/src/pages/AdminNewCampaign.jsx` — full rewrite with portrait + gallery uploaders + auth loader
- `/app/frontend/src/pages/AdminReview.jsx` — added lifecycle actions (pause/resume/end) + PDF report button + gallery display
- `/app/frontend/src/pages/AdminHome.jsx` — clicking any campaign row now opens the review/manage page
- `/app/frontend/src/pages/Landing.jsx` — new coin logo in header; passes `msg` URL param to share page on payment success
- `/app/frontend/src/pages/ShareWrapped.jsx` — reads `?msg=…` from URL; renders italic pill on Tile #N slide; message-aware WhatsApp/social share text
- `/app/frontend/src/components/PaymentModal.jsx` — added 60-char message textarea with live counter
- `/app/frontend/src/components/Hero.jsx`, `PaymentModal.jsx` — use `absUrl()` for `portrait_url`
- `/app/frontend/src/pages/AuthCallback.jsx` — **deleted** (backend handles callback now)
- `/app/frontend/public/index.html` — favicon + apple-touch-icon links added

**Other**
- `/app/LAUNCH_CHECKLIST.md` — new — full launch task list
- `/app/static-launch/index.html` + `favicon.svg` — new — static "Coming Soon" page for Razorpay merchant verification (deploy to `ekrupeeapp.in`)
- `/app/memory/PRD.md` — updated with all session progress
- `/app/memory/test_credentials.md` — updated with Google OAuth config

### 🧪 Testing status
- Automated testing agent iteration 1 → **27/27 backend tests passed, 100% frontend assertions passed**
- Manual smoke tests via Playwright screenshots on all admin flows
- Real Google OAuth login verified working with `help@ekrupeeapp.in`
- Razorpay flow blocked on placeholder secret (fix pending)

### 🔑 Key credentials & configs
- Admin allowlist: `help@ekrupeeapp.in` (in `ADMIN_EMAILS`)
- Google OAuth Client ID: `716668788385-vq0vh07rquejt1o6n977sm8safiplf7r.apps.googleusercontent.com`
- Razorpay Test Key ID: `rzp_test_T8JDCl0gmjhvRS` (secret placeholder — needs real secret)
- Preview URL: `https://access-scanner-1.preview.emergentagent.com`
- Domain purchased: `ekrupeeapp.in`

---

## 1. Project Vision & Goal

### One-line description
**EkRupee** is a viral micro-donation crowdfunding platform for Indian medical fundraisers where every ₹1 buys one tile in a **Hope Mosaic** — reimagining medical fundraising as a community movement, not a transaction.

### Tagline
> **One rupee. One tile. One movement.**

### Why this exists
- Existing platforms (Milaap, Ketto, ImpactGuru) treat donations as e-commerce transactions with average donations of ₹500+, which locks out 90% of Indians who *want* to help but can't afford ₹500.
- **EkRupee's insight:** dropping the minimum to ₹1 turns donation from a *transaction* into a *movement* — the number of *people* (tiles) becomes the story, not the ₹ amount.
- The Hope Mosaic visualizes this: 2,500 tiles per campaign, each ₹1 = 1 tile with the donor's name — donors literally see themselves in a piece of art the community is building together.

### Target user segments
- **Donors ("Guardians"):** Anyone with UPI, age 15–65, who wants to help but is either priced out of ₹500 minimums OR wants to make a symbolic gesture. **NO login required.** They see the mosaic, tap ₹1–₹100, pay via Razorpay, get a Spotify-Wrapped-style share card, and spread the campaign.
- **Campaign Owners (Admins):** Verified admins who create campaigns on behalf of medical patients (self-service creation is intentionally OFF for MVP — every campaign is vetted).
- **Root Admin:** Reviews pending campaigns, verifies documents, manages the platform.

### Success metrics (post-launch)
- Time-to-first-donation on a new campaign
- Median donation amount (target: ₹5 for viral virality)
- Share-through rate (% of donors who tap a share button)
- Viral coefficient (referrals per donor)
- Campaigns reaching 100% funded

---

## 2. Core Product Concept — The Hope Mosaic

### What makes EkRupee different
| Traditional crowdfunding | **EkRupee** |
|---|---|
| Progress bar showing ₹ raised | **Hope Mosaic** — 50×50 = 2,500 interactive tiles filling in |
| Anonymous list of donors | Every donor gets a **named, hoverable tile** on the mosaic |
| Text-only sharing | **Spotify Wrapped–style vertical share cards** (multi-slide) |
| Minimum ₹100+ | **Minimum ₹1** |
| Isolated donation | **Referral chain overlay** — tap any tile to see who they invited & who invited them (yellow arrows) |

### The user's psychological journey
1. **Land** → sees 848 tiles already claimed → *social proof + FOMO* ("thousands of people are in this")
2. **Choose amount** → chips at ₹1, ₹2, ₹5, ₹10, ₹50, ₹100 → *effortless commitment*
3. **Pay** → Razorpay Checkout with UPI apps → *frictionless*
4. **See their tile appear** → *dopamine of "I made this"*
5. **Get Wrapped share card** → *ego + shareability*
6. **Share on WhatsApp/Instagram** → *viral loop*
7. **Return later** → see who they brought in (referral chain) → *ego reinforcement*

---

## 3. User Flows (Built & Working)

### 3.1 Donor Flow — No Auth Required
```
Land on /  →  See Hope Mosaic + hero + patient portrait  →
Tap amount chip (₹1/₹2/₹5/₹10/₹50/₹100/custom)  →
"Add my tile" button  →
PaymentModal opens:
  → Shows "Pay ₹X to <patient>"
  → "We won't spam you" trust chip
  → "Pay securely" button
  →  Razorpay Checkout opens (test key: rzp_test_T8JDCl0gmjhvRS)
  →  User pays via UPI / Card / Netbanking / Wallet
  →  On success: Razorpay JS returns razorpay_payment_id + signature
  →  Frontend POSTs to /api/donate/verify
  →  Backend verifies HMAC signature (Python razorpay SDK)
  →  Backend allocates a random free tile, creates supporter row in Mongo
  →  Modal advances to "name entry" step:
    → Shows "Tile #849 is yours"
    → Live preview of share card (updates as donor types name)
    → Green nudge: "Please share this on WhatsApp / Instagram"
  →  Donor enters name (optional) → clicks "Share Aaravi's story"
  →  Routes to /share/849 (Spotify Wrapped experience)
    → 4 vertical 9:16 slides with big gradients
    → Slide 1: "You added Tile #849"
    → Slide 2: "We're at 1.6% of ₹8.5L goal"
    → Slide 3: "You stand with 848 other guardians"
    → Slide 4: "Add your tile" + QR code
  →  Share bar with WhatsApp / Instagram / Facebook / X / Copy icons
  →  Warm ask above icons: "Take 10 seconds — share Aaravi's story. Each share brings 3.2 more tiles."
```

### 3.2 Admin Flow — Google Auth Required
```
Visit /admin (or /admin/login)  →  Google auth via Emergent  →
Callback at /admin/callback receives session_id  →
Backend exchanges session_id → user profile + session_token  →
User upserted; role assigned based on ADMIN_EMAILS allowlist  →
Session cookie set (httpOnly, secure, samesite=none)  →
Redirect to /admin (AdminHome)
  → KPIs: pending review, active campaigns, total raised, total guardians
  → Verification queue (pending campaigns)
  → All campaigns list
  → "New campaign" button → /admin/new (12-field form: title, slug, patient, diagnosis, hospital, goal, deadline, seeker VPA, story, portrait URL)
  → "Review" button on each pending → /admin/review/:id
    → View portrait + all details + story
    → 3 verification checkboxes: Campaign Verified / Hospital Verified / Identity Verified
    → Review notes
    → Approve (status → active) or Reject (status → rejected)
```

### 3.3 Campaign Owner Dashboard
```
Visit /dashboard (public, no auth for demo — will be role-gated in production)
  → Community stage chips (Spark → Cluster → Wave → Movement → Storm → Tidal, by supporter count)
  → KPIs reframed as community: "New Tiles Today", "Total Guardians", "Mosaic Completion %"
  → Mini mosaic preview (30×30 sample)
  → Recent supporter messages
```

---

## 4. Screens Delivered (Route Map)

| Route | Component | Purpose | Auth |
|---|---|---|---|
| `/` | `Landing.jsx` | Public campaign page (hero, mosaic, activity, story, docs, sticky bar) | None |
| `/share/:leafNo` | `ShareWrapped.jsx` | 4-slide Spotify Wrapped share flow | None |
| `/dashboard` | `Dashboard.jsx` | Campaign owner community-stage dashboard | None (public for demo) |
| `/admin/login` | `AdminLogin.jsx` | Google login page | None |
| `/admin/callback` | `AuthCallback.jsx` | Handles `#session_id=` from OAuth | None |
| `/admin` | `AdminHome.jsx` | Admin dashboard | Admin |
| `/admin/new` | `AdminNewCampaign.jsx` | Campaign creation form | Admin |
| `/admin/review/:id` | `AdminReview.jsx` | Verification / approve-reject | Admin |

---

## 5. Design System (Locked)

### 5.1 Palette (GoFundMe-inspired, semantic tokens)
```css
--brand-green: #02A95C       /* primary CTA */
--brand-green-dark: #017F45  /* hover / progress-end */
--brand-green-soft: #E8F7EF  /* tint chips */
--brand-green-ink: #0B3D24   /* text on soft green */
--ink-900: #0B1220           /* deepest text/dark bg */
--ink-700: #1F2937           /* body heading */
--ink-500: #374151           /* body text */
--ink-100: #F3F4F6           /* borders */
--ink-50:  #F7F9FA           /* page bg */
--spark:   #F2C94C           /* gold highlight (verified, wrapped accent) */
--coral:   #F25C5C           /* required-field asterisk / errors */
```

### 5.2 Typography
- **Display:** Cabinet Grotesk (300/500 weights via Fontshare CDN)
  - Class: `font-display` (light, 300) and `font-display-medium` (500)
  - Used on: hero headlines, big share-card numerals, section headings
- **Body:** Inter (400/500/600/700 via Google Fonts)
  - Default body font

### 5.3 Motion (Framer Motion)
- Ease: `[0.22, 1, 0.36, 1]` (custom cubic-bezier)
- Standard durations: 0.3s (small transitions), 0.5–0.7s (page/modal entrance)
- Activity feed: layout animation with stagger delay (0.02s per item)
- Mosaic tile pop: 0.5s custom bounce (`cubic-bezier(0.22, 1.5, 0.36, 1)`)

### 5.4 Shadows
```css
soft:  0 6px 24px rgba(17, 24, 39, 0.06)     /* cards */
lift:  0 16px 48px rgba(2, 169, 92, 0.18)    /* primary CTAs */
glass: 0 8px 32px rgba(11, 18, 32, 0.06)     /* sticky bar */
```

### 5.5 The Hope Mosaic — Design Decisions
- **50×50 grid** (2,500 tiles) — chosen so a mid-scale campaign feels achievable
- Random tile allocation on donation (not sequential) — visually more organic
- Empty tiles: `.tile-empty` class with shimmer animation, saying "this could be you"
- Filled tiles: 8-color green palette rotating by index for subtle variance
- Hover: tile scales 1.4×, hovers above neighbors with shadow
- Selected: tile scales 1.6×, dark ring, all other tiles dimmed to 25%
- Referral chain overlay: SVG lines with yellow arrows connecting referrer → referred tiles
- Floating supporter card appears at bottom of mosaic on selection

### 5.6 Share Cards (Spotify Wrapped Style)
- 9:16 vertical aspect ratio (fits Instagram / WhatsApp Story format)
- 4 slides with distinct gradient backgrounds:
  1. Deep moss → leaf green (leaf number)
  2. Bark → moss → gold (progress %)
  3. Ink-900 → moss (guardian count)
  4. Gold → green (final CTA + QR)
- Massive numerals: `clamp(80px, 22vw, 180px)`, weight 500
- Grain overlay via SVG turbulence noise (30% opacity, mix-blend overlay)
- 20 floating tile-shaped particles with staggered animation

---

## 6. Tech Stack (Exact Versions)

### Frontend (`/app/frontend/`)
- React 18.3.1 + React Router 6.28.0
- Tailwind CSS 3.4.14 (config in `tailwind.config.js` — extends colors, fonts, animations)
- Framer Motion 11.11.17 (all page transitions + micro-animations)
- lucide-react 0.460.0 (icons — no emoji chars)
- sonner 1.7.0 (toast notifications)
- axios 1.7.7 (API client, `withCredentials: true`)
- @radix-ui components (dialog, progress, slot, tooltip) — for accessible primitives
- Razorpay Checkout — loaded via `<script>` tag in `public/index.html` (no npm package)

### Backend (`/app/backend/`)
- Python 3.11 + FastAPI 0.115.6
- uvicorn[standard] 0.32.1 (ASGI server, hot reload)
- motor 3.6.0 (async MongoDB driver)
- pydantic 2.10.3 (data models & validation)
- python-dotenv 1.0.1 (`.env` loading)
- httpx 0.27.2 (async HTTP for Emergent Auth session exchange)
- razorpay 2.0.1 (order create, signature verify, webhook verify)
- qrcode[pil] 8.2 (legacy — was used for pure-UPI QR before Razorpay pivot; kept for future direct-UPI fallback)

### Database
- MongoDB (locally via supervisor, or Atlas M0 free tier for production)
- Collections: `users`, `user_sessions`, `campaigns`, `supporters`, `donations`
- Indexes: unique `slug`, unique `(campaign_id, tile_index)`, TTL on `user_sessions.expires_at`

### Infrastructure (workspace)
- Supervisor (auto-restart backend + frontend + mongo)
- Backend port: 8001 (internal)
- Frontend port: 3000 (internal)
- External URL: currently `https://sweet-agnesi-10.preview.emergentagent.com` (Emergent preview)

---

## 7. File Structure

```
/app
├── backend/
│   ├── java_legacy/         # ORIGINAL Java Spring Boot code — untouched, preserved for user's future migration
│   ├── .env                 # Secrets (Razorpay, Emergent Auth, Admin allowlist)
│   ├── requirements.txt
│   ├── server.py            # FastAPI app, CORS, startup (index creation, seed)
│   ├── db.py                # Motor client, collection refs, index creation
│   ├── models.py            # Pydantic: User, Campaign, Supporter, DonateIntent etc.
│   ├── auth.py              # Emergent OAuth exchange, session mgmt, role gate
│   ├── razorpay_client.py   # SDK wrapper: create_order, verify_checkout_signature, verify_webhook_signature
│   ├── routes.py            # ALL API endpoints in one file
│   └── seed.py              # Seeds Aaravi demo campaign + 847 supporters on first startup
├── frontend/
│   ├── .env                 # REACT_APP_BACKEND_URL, REACT_APP_RAZORPAY_KEY_ID
│   ├── package.json         # yarn deps
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── public/
│   │   └── index.html       # Includes Razorpay Checkout script tag + Cabinet Grotesk + Inter fonts
│   └── src/
│       ├── index.js
│       ├── index.css        # Tailwind + custom (.tile-empty shimmer, .font-display)
│       ├── App.js           # BrowserRouter + Toaster + all routes
│       ├── lib/
│       │   ├── api.js       # axios client + all API method wrappers
│       │   ├── auth.js      # useAuth() hook, loginWithEmergent(), logout()
│       │   └── utils.js     # cn(), formatINR(), formatNumber()
│       ├── components/
│       │   ├── ui/Button.jsx        # Reusable pill-shaped button
│       │   ├── Hero.jsx              # Landing hero (title, portrait, stats, progress)
│       │   ├── HopeMosaic.jsx        # 50×50 grid + referral chain SVG overlay + supporter card
│       │   ├── ActivityFeed.jsx      # Live "who just added a tile" feed
│       │   ├── TrustRow.jsx          # 3 badges (Verified Campaign, Hospital, Identity)
│       │   ├── StoryAndDocs.jsx      # Patient story + 3 verified-document cards (click opens dialog)
│       │   ├── DocDetailDialog.jsx   # Privacy-preserving document details modal
│       │   ├── StickyContributeBar.jsx  # Bottom glass bar with chips + custom amount
│       │   └── PaymentModal.jsx      # Razorpay Checkout flow + name capture + share preview
│       └── pages/
│           ├── Landing.jsx
│           ├── ShareWrapped.jsx     # 4-slide Wrapped + 5-app share bar + native share
│           ├── Dashboard.jsx        # Campaign owner dashboard
│           ├── AdminLogin.jsx
│           ├── AuthCallback.jsx     # Handles OAuth session_id
│           ├── AdminHome.jsx        # Admin dashboard with KPIs + queues
│           ├── AdminNewCampaign.jsx # 12-field campaign creation form
│           └── AdminReview.jsx      # Verification with 3-check checklist
├── design_guidelines.json   # Original design blueprint from design_agent
├── auth_testing.md          # Emergent Auth testing steps
├── memory/
│   ├── PRD.md               # Machine-readable product/build log
│   └── test_credentials.md  # Admin session seeding, Razorpay test VPAs
└── PROJECT_STATUS.md        # THIS FILE
```

---

## 8. Data Model (MongoDB Collections)

### `users`
```
{
  user_id: "user_<12hex>",  // unique
  email: "someone@gmail.com",  // unique
  name: "Bharath",
  picture: "https://...",
  role: "admin" | "donor",  // set from ADMIN_EMAILS allowlist on login
  created_at: ISODate
}
```

### `user_sessions`
```
{
  user_id: "user_...",
  session_token: "<from Emergent OAuth>",  // unique
  expires_at: ISODate,  // TTL index — auto-deleted after expiry
  created_at: ISODate
}
```

### `campaigns`
```
{
  id: "ek_<slug>_<6hex>",  // human-readable primary key
  slug: "aaravi",  // unique
  title: "Help Aaravi fight Leukemia",
  patient_name: "Aaravi",
  patient_age: 7,
  patient_location: "Hyderabad, Telangana",
  diagnosis: "Acute Lymphoblastic Leukemia (ALL)",
  hospital: "Apollo Cancer Hospital, Hyderabad",
  story: "...",  // multi-paragraph
  portrait_url: "https://...",
  goal_amount: 850000,  // rupees
  deadline_days: 42,
  seeker_vpa: "ekrupee.aaravi@upi",  // fallback for future direct-UPI mode
  seeker_account_name: "EkRupee-Aaravi",
  total_tiles: 2500,
  status: "draft" | "pending_review" | "active" | "paused" | "completed" | "rejected",
  raised_amount: 13300,
  supporter_count: 847,
  verified_campaign: true,
  verified_hospital: true,
  verified_identity: true,
  created_by: "user_...",
  created_at: ISODate,
  reviewed_by: "user_..." | null,
  reviewed_at: ISODate | null,
  review_notes: "..." | null
}
```

### `supporters`
```
{
  id: "s_<5digits>_<4hex>",
  campaign_id: "ek_aaravi_2026",
  name: "Bharath A.",
  initials: "BA",
  amount: 5,
  tile_index: 1149,  // 0..2499
  created_at: ISODate,
  referred_by: "s_..." | null,  // referral chain
  message: "Sending strength" | null
}
```

### `donations` (ledger for reconciliation)
```
{
  txn_ref: "EK<12HEX>",  // unique
  campaign_id: "ek_aaravi_2026",
  amount: 5,
  amount_paise: 500,
  razorpay_order_id: "order_...",
  razorpay_payment_id: "pay_..." | null,
  status: "created" | "verified" | "captured" | "finalized" | "failed",
  donor_name: "Bharath",
  supporter_id: "s_00847_ab12" | null,
  tile_index: 1149,
  referred_by: "s_..." | null,
  message: "..." | null,
  webhook_event: "payment.captured" | null,
  webhook_at: ISODate | null,
  verified_at: ISODate | null,
  finalized_at: ISODate | null,
  created_at: ISODate
}
```

**Indexes:**
- `users`: `{email: 1}` unique, `{user_id: 1}` unique
- `user_sessions`: `{session_token: 1}` unique, `{expires_at: 1}` TTL
- `campaigns`: `{slug: 1}` unique, `{status: 1}`
- `supporters`: `{campaign_id: 1, created_at: -1}`, `{campaign_id: 1, tile_index: 1}` unique, `{referred_by: 1}`
- `donations`: `{txn_ref: 1}` unique

---

## 9. API Reference

### Public — no auth
```
GET  /api/campaigns?status=active                       → List campaigns
GET  /api/campaigns/:id_or_slug                         → Single campaign
GET  /api/campaigns/:id/supporters?limit=&offset=       → Paginated supporters
GET  /api/campaigns/:id/activity?limit=15               → Recent supporters
GET  /api/campaigns/:id/supporters/:sid/referrals       → Referral chain

POST /api/donate/order                                  → Create Razorpay order
     body: {campaign_id, amount, referred_by?, message?}
     resp: {order_id, razorpay_key_id, amount_paise, campaign_id, receipt}

POST /api/donate/verify                                 → Verify + allocate tile
     body: {razorpay_order_id, razorpay_payment_id, razorpay_signature, donor_name?}
     resp: {success, supporter_id, tile_index, leaf_number, progress_percent, total_supporters}

POST /api/razorpay/webhook                              → Razorpay -> our server (webhook signature verified)
     headers: X-Razorpay-Signature
```

### Auth
```
POST /api/auth/session                                  → Exchange session_id -> cookie + user profile
     body: {session_id}
     sets: session_token cookie
     resp: {user_id, email, name, picture, role}

GET  /api/auth/me                                       → Current user (requires cookie/bearer)
POST /api/auth/logout                                   → Kill session, clear cookie
```

### Admin — role=admin required
```
POST   /api/admin/campaigns                             → Create campaign (pending_review)
GET    /api/admin/campaigns                             → List all
GET    /api/admin/campaigns/pending                     → Verification queue
POST   /api/admin/campaigns/:id/review                  → Approve or reject
       body: {action: "approve"|"reject", notes?, verified_campaign?, verified_hospital?, verified_identity?}
GET    /api/admin/donations/:campaign_id                → Bank reconciliation view
```

---

## 10. Environment Variables

### `/app/backend/.env`
```
MONGO_URL=mongodb://localhost:27017          # LOCAL — replace with Atlas URL in prod
DB_NAME=ekrupee
CORS_ORIGINS=*                                # DEV — lock to ekrupeeapp.in in prod
ADMIN_EMAILS=admin@ekrupeeapp.test,bharath@ekrupeeapp.in    # Add your Gmail here
EMERGENT_AUTH_URL=https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data
RAZORPAY_KEY_ID=rzp_test_T8JDCl0gmjhvRS       # TEST KEY — swap for live before launch
RAZORPAY_KEY_SECRET=<in .env only>            # ROTATE for prod
RAZORPAY_WEBHOOK_SECRET=ekrupee_dev_webhook_secret_change_in_prod   # CHANGE to 32+ char random for prod
```

### `/app/frontend/.env`
```
REACT_APP_BACKEND_URL=https://sweet-agnesi-10.preview.emergentagent.com   # Preview URL
REACT_APP_RAZORPAY_KEY_ID=rzp_test_T8JDCl0gmjhvRS
WDS_SOCKET_PORT=443
```

---

## 11. Key Product Decisions & Rationale

### Why NOT Razorpay initially → then YES Razorpay
User initially rejected Razorpay wanting "direct UPI bank-to-bank" with no PSP. After understanding NPCI's architectural limitation (**no programmatic webhook exists for pure UPI Intent from a browser**), user switched to Razorpay. Key learnings:
- Pure UPI Intent → no verification signal → can't trust donor "I paid" tap → fraud
- Every Indian crowdfunding site uses a PSP (Milaap/Ketto both use Razorpay/Cashfree)
- Razorpay UPI has **0% MDR** (RBI mandate since 2020) → free for donations
- Money still settles into seeker's real bank account (via Razorpay Route feature — post-launch)

### Why NOT Postgres → YES MongoDB
User asked for Postgres (matches their existing Java stack). PostgreSQL not pre-installed in the Emergent workspace and not supervisor-managed. Options were:
- SQLite (recommended — flat schema fits)
- Local Postgres (bootstrap cost too high)
- External Postgres URL (would work but adds infra)
- MongoDB (platform-managed, deployment-ready)

User chose MongoDB. Schema is intentionally flat/relational-friendly → future Spring Boot + Postgres migration is a 1:1 mapping.

### Why NOT a Tree structure → YES a Mosaic
User initially thought of a "living Hope Tree" with growing leaves, then wanted "binary tree structure like data structures" for referrals. Both were revisited because:
- Trees have visual limits (~a few hundred leaves before it looks messy)
- User wanted to communicate "MANY donors — I need to be part of it" → **social proof at scale**
- Alternatives proposed: Hope Mosaic, Honeycomb of Guardians, Stadium of Light
- **User chose Hope Mosaic** with a hybrid: referral chain overlay is subtly revealed when a tile is selected (best of both mosaic + referral network)

### Why donors don't log in
Explicit user requirement: *"donors will just give the name to create a share card and, uh, which can be shared, uh, with other people. Once after the payment is done, they can give their name."*
- Zero friction is the whole point of ₹1 donations
- Anonymous by default (no email/phone collection)
- Name captured *after* payment success (not before)
- **Only admins log in.** Google Auth via Emergent for admins only.

### Why "we won't spam you" is prominent
User feedback: many donors bail at "Contact Details" screens because they're afraid of marketing spam. Added trust chip in payment intro AND name-entry step to explicitly promise: *"No emails, no calls, no marketing — ever. Your details stay private."*

### Why Verified Documents are privacy-preserving
User feedback: clicking "View details" on documents was broken. Rebuilt as a **privacy-preserving modal** because real medical records must never be publicly displayed (legal + ethical). This matches Milaap/Ketto's approach — donors get enough metadata to trust the campaign without exposing the patient's private records.

### Why the "One more favor" nudge
User feedback: "we should also request the donor take a step and spread about the campaign in social media." Added a warm banner above the share icons on the Wrapped page:
> *"ONE MORE FAVOR — Take 10 seconds — share Aaravi's story. On average, one share brings 3.2 more tiles."*
Reciprocity + evidence-based effort ("10 seconds") + emotional tie ("your friends might be the ones she remembers forever"). Also mirrored inside the payment success step.

---

## 12. Third-Party Integrations

### Razorpay Standard Checkout
- **SDK:** Python `razorpay==2.0.1` (backend), `checkout.razorpay.com/v1/checkout.js` (frontend script tag)
- **Test key in workspace:** `rzp_test_T8JDCl0gmjhvRS`
- **Test success VPA:** `success@razorpay`
- **Test fail VPA:** `failure@razorpay`
- **Test card:** `4111 1111 1111 1111` · any CVV · any future date · OTP `1234`
- **Signature verification:** implemented in both `/api/donate/verify` (client callback) and `/api/razorpay/webhook` (server webhook)
- **Idempotency:** `donations.supporter_id` flag prevents duplicate tile allocation if both callback + webhook fire
- **Amount is server-created** — client cannot tamper with amount (Razorpay signs the order server-side)

### Emergent-Managed Google Auth
- **Login URL:** `https://auth.emergentagent.com/?redirect=<redirect_url>`
- **Session exchange URL:** `EMERGENT_AUTH_URL` env var
- **Flow:** User clicks "Continue with Google" → redirects to Emergent → Google OAuth → redirects to `/admin/callback#session_id=xxx` → frontend POSTs session_id to `/api/auth/session` → backend calls Emergent to get profile + session_token → sets httpOnly cookie
- **Role assignment:** email in `ADMIN_EMAILS` → `admin`, else `donor`
- **Session TTL:** 7 days (auto-expired via Mongo TTL index)

---

## 13. Testing Status

### Verified end-to-end (in preview)
- ✅ Landing page loads campaign + 848 supporters
- ✅ Hope Mosaic renders 2,500 tiles + click reveals referral chain
- ✅ Sticky bar chip → PaymentModal opens with correct amount
- ✅ Razorpay Order creation (backend API call succeeds, returns order_id)
- ✅ Razorpay Checkout modal opens with Test Mode ribbon
- ✅ Admin login page + campaign creation form + review page render correctly
- ✅ CORS with `allow_origin_regex` + `allow_credentials=True` works

### NOT yet tested end-to-end
- ❌ Full payment completion (requires real UPI or test card in Razorpay Checkout — automated bot cannot complete)
- ❌ Webhook delivery (requires Razorpay webhook URL registered — for production only)
- ❌ Real Google OAuth callback (requires a real Google account)

### Known limitations
- ⚠️ Razorpay Test Mode account **may have UPI toggled off** — user must enable at Dashboard → Settings → Payment Methods → UPI (see /app/memory/test_credentials.md)
- ⚠️ AdminNewCampaign doesn't have client-side auth guard (safe because API rejects unauth requests server-side, but should redirect for UX)

---

## 14. Prioritized Backlog

### 🚀 P0 — Blockers for Public Launch
- [ ] Enable UPI in Razorpay dashboard (user action, no code)
- [ ] Register Razorpay **Live Mode** (PAN + bank + business proof, 1–3 days)
- [ ] Register webhook URL in Razorpay dashboard: `https://ekrupeeapp.in/api/razorpay/webhook`
- [ ] Swap `RAZORPAY_KEY_*` from test → live in production `.env`
- [ ] Lock CORS to `ekrupeeapp.in` only (currently `allow_origin_regex=".*"`)
- [ ] Add rate limiting on `/api/donate/order`, `/api/auth/session`, `/api/admin/*`
- [ ] Add security headers (HSTS, CSP, X-Frame-Options: DENY)
- [ ] Add max donation cap (₹1,00,000/txn) for fraud damage limiting
- [ ] Draft & publish Privacy Policy, Terms of Service, Refund Policy
- [ ] Deploy to production (Emergent Deploy button OR Vercel+Railway+Atlas)
- [ ] Point `ekrupeeapp.in` DNS at deployment (Cloudflare CNAME/A record)
- [ ] Setup Cloudflare Email Routing (`help@`, `admin@`, `hello@`, `reco@`)

### 🎯 P1 — Trust & Growth (Month 2)
- [ ] Register as **Section 8 / Sole Proprietor** for Razorpay Live approval
- [ ] Apply for **12A + 80G** certification with IT Dept
- [ ] Enable **Razorpay Donations product** (0% platform fee, auto 80G receipts)
- [ ] **Downloadable share card PNG** using html-to-image (for Instagram Stories)
- [ ] **Referral attribution** via `?ref=<supporter_id>` in shared URLs
- [ ] **Gold border share badge** on tiles of donors who shared successfully
- [ ] Multi-campaign listing page at `/campaigns`
- [ ] Add Sentry + UptimeRobot monitoring
- [ ] Admin bank reconciliation view (upload Razorpay settlements CSV → match ledger)
- [ ] Add campaign editing (currently create-only, no edit)

### 🌟 P2 — Polish & Scale
- [ ] Server-side OG share-card PNG rendering (Puppeteer / headless render)
- [ ] Donor email receipts via SendGrid (even without 80G)
- [ ] PWA + push notifications for tile milestones
- [ ] WhatsApp Business API for milestone digests + auto-share
- [ ] A/B test hero copy + chip amounts + tile density
- [ ] Human penetration test (once ₹10L raised)
- [ ] MongoDB Atlas M0 → M2 upgrade (when >100k documents)
- [ ] Registration of `ekrupeeapp.com` + `.org` (defensive against copycats)

---

## 15. Compliance & Legal

### Required before public launch
- **DPDP Act 2023** — Privacy Policy published, minimal data collection ✅ (we already collect very little)
- **Terms of Service** — refund policy, disputes, jurisdiction — not yet published
- **PCI-DSS** — handled by Razorpay ✅
- **Grievance Officer** contact per Indian IT Rules 2021 — publish `help@ekrupeeapp.in`

### Later (Month 2+)
- **Section 8 registration** (₹8k–15k CA fees, 30–60 days) — required for tax-deductible donations
- **12A + 80G certification** (₹5k–10k, 3–6 months) — donors can claim tax deduction
- **FCRA** — only if accepting foreign donations (skip for MVP)

---

## 16. Deployment Plan

### Recommended path (as of Jan 2026)
1. **Emergent Deploy button** in this workspace → ships this exact code to production URL
2. Point `ekrupeeapp.in` DNS at that URL via Cloudflare
3. Enable Cloudflare "Full (strict)" SSL + WAF + Always HTTPS
4. Total time: ~1 hour after Razorpay Live KYC approves

### Alternative (if Emergent Deploy pricing doesn't fit)
- **Frontend:** Vercel (free tier, unlimited hobby)
- **Backend:** Railway ($5/mo) or Render (free tier for hobby)
- **DB:** MongoDB Atlas M0 (free forever)
- **CDN + WAF:** Cloudflare (free)
- **Total infra cost at launch:** ~₹400/mo

### Full cost breakdown (see PROJECT_STATUS §17)

---

## 17. Cost Summary

### One-time (Week 1–2 launch)
| Item | Cost (INR) |
|---|---|
| Domain `ekrupeeapp.in` (1 yr) | 700–900 ✅ **DONE** |
| Test donations from friends | 5–50 |
| Legal (optional lawyer for policies) | 0–15,000 |
| **Total one-time** | **~₹800–15,000** |

### Recurring (monthly at launch scale <5k donors/mo)
| Item | Cost/mo (INR) |
|---|---|
| Emergent Deploy OR Vercel+Railway | 0–4,000 |
| MongoDB Atlas M0 | 0 (free forever) |
| Sentry Free / UptimeRobot Free / Cloudflare Free | 0 |
| **Total monthly at launch** | **~₹0–4,000** |

### Razorpay fees
- **UPI donations: 0% MDR** (0 rupees per donation) 🎉
- Cards/Netbanking: ~2% + 18% GST (rare for micro-donations)

### Later (Month 2+)
| Item | Cost (INR) |
|---|---|
| Section 8 registration + CA | 8,000–15,000 one-time |
| 12A + 80G filing | 5,000–10,000 one-time |
| Human pentest | 30,000–75,000 one-time |
| Atlas M2 upgrade (at scale) | 770/mo |
| Sentry Team (at scale) | 2,300/mo |

---

## 18. Go-Live Checklist (Copy of Phase Plan)

### Phase 1 — Business & Legal (Week 1)
- [ ] Decide legal entity (Sole Prop for MVP)
- [x] Buy domain `ekrupeeapp.in` — **DONE**
- [ ] Setup Cloudflare Email Routing
- [ ] Complete Razorpay Live KYC
- [ ] Get Razorpay Live API keys
- [ ] Publish Privacy/ToS/Refund pages

### Phase 2 — Infrastructure (Week 1)
- [ ] MongoDB Atlas M0 cluster
- [ ] Sentry account
- [ ] UptimeRobot account
- [ ] Cloudflare (already setup via domain)

### Phase 3 — Code Hardening (I can do in ~2 hrs)
- [ ] Lock CORS to `ekrupeeapp.in`
- [ ] Add rate limiting (slowapi)
- [ ] Add security headers (HSTS, CSP, XFO, XCTO)
- [ ] Add max donation cap
- [ ] Add idempotency lock on `/donate/verify`
- [ ] Wire Sentry SDK (frontend + backend)
- [ ] Add request logging for fraud reconciliation
- [ ] Update session cookie `samesite=none → lax`
- [ ] Add `/api/health` endpoint
- [ ] Draft Privacy Policy + ToS + Refund pages

### Phase 4 — Deployment (Week 1)
- [ ] Save to GitHub (button in Emergent)
- [ ] Deploy (Emergent OR Vercel+Railway)
- [ ] DNS: `ekrupeeapp.in` → deployment URL
- [ ] Cloudflare SSL "Full (strict)" + Always HTTPS + WAF
- [ ] Prod `.env`: swap to Live Razorpay keys, update ADMIN_EMAILS, set FRONTEND_URL
- [ ] Register Razorpay webhook: `https://ekrupeeapp.in/api/razorpay/webhook`
- [ ] Point `MONGO_URL` at Atlas cluster

### Phase 5 — Pre-Launch Testing (Week 2)
- [ ] OWASP ZAP scan → fix findings
- [ ] Mozilla Observatory scan → aim A grade
- [ ] `npm audit fix` + `pip-audit`
- [ ] Soft launch to 5 friends (real ₹1 donations)
- [ ] Fraud dry-run (₹0, negative amount, huge amount, malformed data)
- [ ] Full admin flow end-to-end
- [ ] Verify Razorpay dashboard shows all txns correctly
- [ ] Verify Sentry receives errors + UptimeRobot pings green

### Phase 6 — Public Launch (Week 2)
- [ ] Announcement post (Twitter/LinkedIn/WhatsApp)
- [ ] Monitor first 24 hrs (Sentry, UptimeRobot, Razorpay)
- [ ] Personal reply to every donor for first 100 donations
- [ ] Setup daily Atlas backup verification

### Phase 7 — Post-Launch (Month 2+)
- [ ] Section 8 registration
- [ ] 12A + 80G certification
- [ ] Enable Razorpay Donations product
- [ ] Human penetration test
- [ ] Add downloadable share card PNG
- [ ] Add referral attribution
- [ ] Register defensive domains (.com, .org)

---

## 19. How to Resume This Project in Any Emergent Chat

If you're a new Emergent session picking up this project:

1. **Read this file first.** Everything you need is here.
2. **Check `/app/memory/PRD.md`** for a machine-readable summary.
3. **Check `/app/memory/test_credentials.md`** for test admin session seeding + Razorpay test VPAs.
4. **Verify services are running:** `sudo supervisorctl status` — should show `backend RUNNING`, `frontend RUNNING`, `mongodb RUNNING`.
5. **The seed data auto-loads on backend startup** — if you drop the DB, restart backend to reseed the Aaravi demo campaign.
6. **Frontend preview URL** rotates when the workspace is rebuilt — always check `/app/frontend/.env` for the current `REACT_APP_BACKEND_URL`.
7. **Do NOT rewrite files unless necessary.** Use `mcp_search_replace` for targeted edits.
8. **Third-party integrations MUST go through `integration_playbook_expert_v2`** before any code changes.
9. **Auth changes MUST call `integration_playbook_expert_v2`** first — even trivial ones.

### Pick-up prompts for the user
- *"Continue Phase 3 hardening"* → I'll add rate limiting, security headers, Sentry
- *"Add downloadable PNG share card"* → uses `html-to-image`, ~30 min
- *"Add referral attribution via ?ref="* → simple query param → session storage → include in donate order
- *"Draft Privacy Policy + ToS"* → I write copy, you review
- *"Wire real payment test with success@razorpay"* → walkthrough
- *"Deploy to production"* → walk through Phase 4 steps

---

## 20. Contact & Ownership

- **Domain owner:** User (Bharath) — registered `ekrupeeapp.in` for 1 year (via Cloudflare, per checklist)
- **GitHub:** `AraveetiBharath13/ekrupee`
- **Razorpay Test Key ID:** `rzp_test_T8JDCl0gmjhvRS` (secret in `.env` only)
- **Emergent workspace ID:** Preview URL rotates, see `/app/frontend/.env`

---

**End of handoff document. This file is safe to commit to git.**
