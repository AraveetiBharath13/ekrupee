# EkRupee — PRD & Build Log

## Original Problem
Build a world-class crowdfunding platform for **EkRupee** — viral ₹1 micro-donations for Indian medical fundraisers, reimagined as a community movement (not a transaction). Started as a rebuild of an existing Java Spring Boot repo; frontend + FastAPI + MongoDB stack now runs the workspace, Java code preserved in `/app/backend/java_legacy/` for the user's future migration.

## Architecture
- **Frontend**: React 18 + React Router 6 + Tailwind + Framer Motion + lucide-react + sonner + axios. Cabinet Grotesk Light display + Inter body. GoFundMe-inspired green palette (#02A95C).
- **Backend**: FastAPI + Motor (async MongoDB). Modular files: `server.py`, `routes.py`, `db.py`, `auth.py`, `models.py`, `razorpay_client.py`, `seed.py`.
- **Payments**: **Razorpay Standard Checkout** (Test Mode, key `rzp_test_T8JD...`) — creates Order → opens Checkout.js → verifies signature client-side → webhook confirms authoritatively.
- **Auth**: **Google OAuth 2.0 (Authorization Code + backend session cookie)** for admins only, using own Google Cloud Console credentials. Donors need NO auth.
- **DB**: MongoDB collections — `users`, `user_sessions`, `campaigns`, `supporters`, `donations`. Indexes: unique slug, unique tile per campaign, TTL on session expiry.

## User Personas
- **Donor / Guardian**: lands on `/`, no login, taps ₹1–₹100 or custom, opens Razorpay Checkout, pays via UPI/card/netbanking, gets a tile in the Hope Mosaic + Spotify-Wrapped share card.
- **Campaign Owner Admin**: signs in via Google → creates campaign draft → sends for verification → dashboard reviews other admins' pending campaigns → approves/rejects.
- **Root admin** (email in `ADMIN_EMAILS`): reviews all campaigns, verifies KYC/hospital docs.

## Screens Shipped
- `/` — Landing (Hero, Hope Mosaic 50×50, live activity, trust badges, story + verified docs, supporter wall, sticky contribute bar with amount chips)
- `/share/:leafNo` — Spotify Wrapped–style multi-slide vertical share card
- `/dashboard` — Campaign owner community-stage dashboard
- `/admin/login` — Google sign-in
- `/admin` — Admin home with KPIs, pending queue, all campaigns
- `/admin/new` — Campaign creation form
- `/admin/review/:id` — Verification / approve-reject with document checks

## Core Flows Working
1. ✅ **Public donation via Razorpay** — donor taps chip → modal opens → Razorpay Order → Checkout.js → payment → signature verified → tile allocated → share card
2. ✅ **Webhook idempotency** — `payment.captured` webhook safely re-runs finalize if client callback missed
3. ✅ **Admin Google login (OAuth 2.0)** — Authorization Code flow via user's own Google Cloud Console credentials, backend exchanges code, sets httpOnly session_token cookie (secure, samesite=none)
4. ✅ **Role gate** — non-allowlisted emails are bounced back to `/admin/login?error=...`. Only emails in `ADMIN_EMAILS` env get role=admin. Others get 403 on `/api/admin/*`.
5. ✅ **Campaign lifecycle** — draft → pending_review → active → completed, unique slugs, review notes
6. ✅ **Referral chain overlay** — tap a mosaic tile → yellow arrows to referrer & referred set
7. ✅ **Auto seed** — server startup seeds Aaravi demo campaign + 847 supporters if DB empty

## What's Implemented (Jan 2026)
- Full Razorpay integration (order create, signature verification client + webhook, MongoDB txn state machine `created → verified/captured → finalized`)
- Emergent Google Auth (session exchange, role assignment, cookie-based sessions, TTL cleanup)
- MongoDB persistence with proper indexes
- Admin dashboard (KPIs: pending review, active, total raised, guardians)

## Jan 2026 — Auth switch: Emergent Auth → Google OAuth 2.0
- Replaced Emergent-managed Google Auth with standard Google OAuth 2.0 Authorization Code flow.
- Backend uses `httpx` to hit `https://oauth2.googleapis.com/token` + `https://www.googleapis.com/oauth2/v3/userinfo` directly (no `authlib` dependency needed, no session middleware needed — state is stored in a short-lived httpOnly cookie).
- New endpoints: `GET /api/auth/google/login` (302 → Google) and `GET /api/auth/google/callback` (exchanges code, sets `session_token` cookie, redirects to `/admin`).
- Removed old `/api/auth/session` (Emergent session_id exchange) and `/admin/callback` frontend page.
- `redirect_uri` honors `X-Forwarded-Proto` header so HTTPS is preserved behind the ingress.
- Allowlisted admin email for testing: `help@ekrupeeapp.in` in `ADMIN_EMAILS`.
- Non-admin Google accounts get bounced back to `/admin/login?error=Your%20account%20is%20not%20authorized%20as%20admin.`.

- Campaign creation form + verification queue with 3-doc checklist
- Public landing with Hope Mosaic, referral chain overlay, sticky contribute bar, Spotify Wrapped share cards
- CORS configured for credentials (`allow_origin_regex=".*"` + `allow_credentials=True`)
- Preview endpoint pinned in frontend `.env`

## Prioritized Backlog
### P0 — Before public launch
- [ ] Register Razorpay Live Mode (add PAN + bank account) → switch keys in `.env`
- [ ] Register webhook URL in Razorpay dashboard + verify signature works
- [ ] Configure per-campaign settlement (Razorpay Route) so money lands in the seeker's bank
- [ ] Buy domain (`ekrupee.in` recommended) + point at deployment
- [ ] Rate limit `/api/donate/order` to prevent abuse

### P1 — Trust & growth
- [ ] NGO / Section 8 registration + 12A + 80G → enables Razorpay Donations product + auto tax receipts
- [ ] WhatsApp Business API for milestone digests + auto-share
- [ ] Referral attribution via `?ref=` share tokens (backend already stores `referred_by`)
- [ ] Multi-campaign listing page at `/campaigns`
- [ ] Server-side OG share-card image generation (Puppeteer or headless render)

### P2 — Polish & scale
- [ ] Admin reconciliation view (Razorpay dashboard export vs our ledger)
- [ ] Donor email receipts (SendGrid) — even without 80G
- [ ] A/B test on hero copy, chip amounts, tile density
- [ ] PWA + Push notifications for tile milestones

## Files of Note
- `/app/backend/routes.py` — all API endpoints (auth, campaigns, donations, admin, razorpay webhook)
- `/app/backend/razorpay_client.py` — Razorpay SDK wrapper
- `/app/backend/auth.py` — Emergent session exchange + role gate
- `/app/backend/seed.py` — demo Aaravi campaign + 847 supporters
- `/app/frontend/src/components/PaymentModal.jsx` — Razorpay Checkout invocation + name capture + share preview
- `/app/frontend/src/components/HopeMosaic.jsx` — 50×50 grid + referral SVG overlay
- `/app/frontend/src/pages/AdminHome.jsx` — admin dashboard
- `/app/frontend/src/lib/auth.js` — Emergent OAuth + useAuth hook
- `/app/memory/test_credentials.md` — test admin session seeding + Razorpay test VPAs

## User Choices Locked
- Structure: **Hope Mosaic** (not tree) with referral chain overlay
- Font: **Cabinet Grotesk Light** display
- Palette: **GoFundMe-inspired green** (#02A95C)
- Payment: **Razorpay Standard Checkout** (user reversed initial "no Razorpay" after understanding NPCI browser-callback limitation)
- DB: **MongoDB** (platform-managed here; SQL-friendly schema for future Postgres migration)
- Admin auth: **Emergent Google Auth**
- Campaign creation: **Admin-only**
- Website URL: Not yet purchased; using preview URL for Razorpay Test Mode
