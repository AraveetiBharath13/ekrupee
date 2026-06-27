# EkRupee — PRD & Build Log

## Original Problem
Build a world-class crowdfunding frontend for **EkRupee** — a viral micro-donation platform for Indian medical/patient fundraisers. Reimagines medical fundraising as a community movement, not a transaction. Started as ₹1/₹2 micro-donations with WhatsApp virality. Existing repo had only a Java Spring Boot backend.

## Architecture
- **Frontend**: React 18 + React Router 6 + Tailwind CSS + Framer Motion + lucide-react + sonner toasts. Cabinet Grotesk Light display font + Inter body. GoFundMe-inspired green palette (#02A95C primary).
- **Backend**: Python FastAPI (mock data) at `/app/backend/server.py`. Mongo configured but not yet used. Java Spring Boot legacy code preserved at `/app/backend/java_legacy/`.
- **Payment**: UPI direct bank-to-bank intent (`upi://pay?pa=...`) — **scaffolded but COMMENTED OUT** in both backend `server.py` (`donate` endpoint) and frontend `Landing.jsx` (`handleDonate`).

## User Personas
- **Donor / Guardian**: lands on campaign, sees mosaic of thousands of supporters, FOMO → adds ₹1+ tile → gets Spotify Wrapped–style share card → shares on WhatsApp.
- **Campaign Owner**: views simplified dashboard reframing metrics as community growth (Wave / Movement / Storm stages).
- **Admin** (future): create/verify campaigns.

## Core Requirements (static)
- Only 3–4 screens. Cool, premium UI.
- Hope Mosaic structure (not tree) — 50×50 grid, every ₹1 = 1 tile, tap any tile to see supporter + referral chain.
- Spotify Wrapped–style multi-slide vertical share card.
- Clean GoFundMe-inspired green palette + Cabinet Grotesk Light.
- UPI direct bank-to-bank flow (no Razorpay) — commented out for now.

## What's Implemented (June 2026)
- ✅ Landing page (`/`) — Hero, Hope Mosaic (50×50 = 2,500 interactive tiles), Live Activity feed, Trust badges, Story + verified docs, Sticky contribute bar with ₹1–100 chips + custom amount.
- ✅ Hope Mosaic with **referral chain overlay** — tap a tile, see who they invited (yellow arrows) + who invited them.
- ✅ Spotify Wrapped share flow (`/share/:leafNo`) — 4 vertical 9:16 slides with bold gradients, oversized numerals, QR card, WhatsApp share button.
- ✅ Campaign Owner Dashboard (`/dashboard`) — community stages chips, key metrics, mini mosaic preview, recent supporter messages.
- ✅ FastAPI mock backend with 847 seeded supporters + referral relationships.
- ✅ All interactive elements have `data-testid` attributes.

## Prioritized Backlog
### P0 — Before launch
- [ ] Wire **UPI bank-to-bank** payment (uncomment + implement: verified seeker VPA registry, txn ref generation, webhook listener for confirmation, idempotent settlement).
- [ ] Persist data to MongoDB (currently in-memory mock).
- [ ] Campaign creation flow + admin verification queue.

### P1 — Trust & growth
- [ ] WhatsApp Business API integration for auto-share + milestone digests.
- [ ] Referral attribution via share tokens in URL (`?ref=`).
- [ ] Multi-campaign support + campaign listing page.
- [ ] PWA + offline fallback.

### P2 — Polish
- [ ] Server-side render share card images (OG meta + downloadable PNG).
- [ ] A/B test mosaic palettes.
- [ ] Email receipts (SendGrid) + 80G tax receipt.

## Files of Note
- `/app/backend/server.py` — FastAPI with mock data, UPI block commented at `donate()`
- `/app/frontend/src/components/HopeMosaic.jsx` — 50×50 grid + referral SVG overlay
- `/app/frontend/src/pages/ShareWrapped.jsx` — Spotify Wrapped slides
- `/app/frontend/src/pages/Landing.jsx` — UPI commented at `handleDonate()`
- `/app/design_guidelines.json` — original design blueprint

## Test Credentials
None — no authentication implemented yet.
