"""All API routes for EkRupee — Razorpay-based donation flow."""
import json
import random
import re
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Cookie, Depends, File, HTTPException, Header, Request, Response, UploadFile
from pydantic import BaseModel

import os
import secrets

from fastapi.responses import RedirectResponse, StreamingResponse
import io

import razorpay_client as rzp
from auth import (
    build_google_auth_url,
    clear_session_cookie,
    create_session,
    exchange_code_for_userinfo,
    get_current_user,
    get_optional_user,
    set_session_cookie,
    upsert_user_from_profile,
)
from db import campaigns, donations, sessions, supporters
from models import CampaignCreate, CampaignReview
from uploads import save_upload
from reports import build_campaign_report_pdf


router = APIRouter(prefix="/api")


# ---------- helpers ----------
def _public_supporter(s: dict) -> dict:
    created = s["created_at"]
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    delta = datetime.now(timezone.utc) - created
    secs = delta.total_seconds()
    if secs < 60:
        ago = "just now"
    elif secs < 3600:
        ago = f"{int(secs // 60)}m ago"
    elif secs < 86400:
        ago = f"{int(secs // 3600)}h ago"
    else:
        ago = f"{int(secs // 86400)}d ago"
    return {
        "id": s["id"],
        "name": s["name"],
        "initials": s["initials"],
        "amount": s["amount"],
        "tile_index": s["tile_index"],
        "time_ago": ago,
        "referred_by": s.get("referred_by"),
        "message": s.get("message"),
    }


def _public_campaign(c: dict) -> dict:
    keys = (
        "id slug title patient_name patient_age patient_location diagnosis "
        "hospital story portrait_url gallery_urls goal_amount deadline_days seeker_vpa "
        "seeker_account_name total_tiles status raised_amount supporter_count "
        "verified_campaign verified_hospital verified_identity ended_at end_reason"
    ).split()
    out = {k: c.get(k) for k in keys}
    # normalize gallery
    if out.get("gallery_urls") is None:
        out["gallery_urls"] = []
    return out


# ---------- Auth (Google OAuth 2.0) ----------
# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH


def _redirect_uri(request: Request) -> str:
    """Build the exact redirect_uri that must be registered in Google Console.
    Honors X-Forwarded-Proto from the ingress so the scheme matches production HTTPS.
    """
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    host = request.headers.get("x-forwarded-host") or request.url.netloc
    return f"{proto}://{host}/api/auth/google/callback"


def _frontend_origin(request: Request) -> str:
    """Where to send the user after login. Uses the request Origin/Referer if present,
    else falls back to the backend base URL (which is the same host in preview)."""
    origin = request.headers.get("origin") or request.headers.get("referer")
    if origin:
        # strip path if it's a referer
        from urllib.parse import urlparse
        p = urlparse(origin)
        return f"{p.scheme}://{p.netloc}"
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    host = request.headers.get("x-forwarded-host") or request.url.netloc
    return f"{proto}://{host}"


@router.get("/auth/google/login")
async def auth_google_login(request: Request, next: Optional[str] = "/admin"):
    """Start the Google OAuth flow. Sets an oauth_state + next-url cookie."""
    state = secrets.token_urlsafe(24)
    redirect_uri = _redirect_uri(request)
    url = build_google_auth_url(redirect_uri, state)
    resp = RedirectResponse(url, status_code=302)
    # Store state + intended next path in short-lived cookies
    resp.set_cookie("oauth_state", state, max_age=600, httponly=True, secure=True, samesite="none", path="/")
    resp.set_cookie("oauth_next", next or "/admin", max_age=600, httponly=True, secure=True, samesite="none", path="/")
    # Also remember the origin the flow started from so we can redirect back to the correct frontend host
    origin = _frontend_origin(request)
    resp.set_cookie("oauth_origin", origin, max_age=600, httponly=True, secure=True, samesite="none", path="/")
    return resp


@router.get("/auth/google/callback")
async def auth_google_callback(
    request: Request,
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    oauth_state: Optional[str] = Cookie(default=None),
    oauth_next: Optional[str] = Cookie(default=None),
    oauth_origin: Optional[str] = Cookie(default=None),
):
    """Google redirects here with ?code=&state=. We exchange, upsert, set session cookie, redirect."""
    origin = oauth_origin or _frontend_origin(request)

    def _bounce_to_login(err_msg: str) -> RedirectResponse:
        from urllib.parse import quote
        url = f"{origin}/admin/login?error={quote(err_msg)}"
        r = RedirectResponse(url, status_code=302)
        r.delete_cookie("oauth_state", path="/")
        r.delete_cookie("oauth_next", path="/")
        r.delete_cookie("oauth_origin", path="/")
        return r

    if error:
        return _bounce_to_login(error)
    if not code or not state:
        return _bounce_to_login("Missing code or state")
    if not oauth_state or state != oauth_state:
        return _bounce_to_login("Invalid OAuth state")

    redirect_uri = _redirect_uri(request)
    try:
        profile = await exchange_code_for_userinfo(code, redirect_uri)
    except HTTPException as e:
        return _bounce_to_login(e.detail if isinstance(e.detail, str) else "OAuth exchange failed")
    except Exception as e:
        return _bounce_to_login(f"OAuth exchange error: {e}")

    if not profile.get("email"):
        return _bounce_to_login("Google account has no email")

    user = await upsert_user_from_profile(profile)
    if user.get("role") != "admin":
        return _bounce_to_login("Your account is not authorized as admin.")

    session_token = await create_session(user["user_id"])
    target = f"{origin}{oauth_next or '/admin'}"
    resp = RedirectResponse(target, status_code=302)
    set_session_cookie(resp, session_token)
    resp.delete_cookie("oauth_state", path="/")
    resp.delete_cookie("oauth_next", path="/")
    resp.delete_cookie("oauth_origin", path="/")
    return resp


@router.get("/auth/me")
async def auth_me(user: dict = Depends(get_current_user)):
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user["name"],
        "picture": user.get("picture"),
        "role": user.get("role", "donor"),
    }


@router.post("/auth/logout")
async def auth_logout(response: Response, user: Optional[dict] = Depends(get_optional_user)):
    if user:
        await sessions.delete_many({"user_id": user["user_id"]})
    clear_session_cookie(response)
    return {"success": True}


# ---------- Public campaign reads ----------
@router.get("/campaigns")
async def list_campaigns(status: str = "active"):
    cursor = campaigns.find({"status": status}, {"_id": 0}).sort("created_at", -1)
    return [_public_campaign(c) async for c in cursor]


@router.get("/campaigns/{campaign_id}")
async def get_campaign(campaign_id: str):
    c = await campaigns.find_one(
        {"$or": [{"id": campaign_id}, {"slug": campaign_id}]}, {"_id": 0}
    )
    if not c:
        raise HTTPException(404, "Campaign not found")
    return _public_campaign(c)


@router.get("/campaigns/{campaign_id}/supporters")
async def get_supporters(campaign_id: str, limit: int = 3000, offset: int = 0):
    cursor = (
        supporters.find({"campaign_id": campaign_id}, {"_id": 0})
        .sort("created_at", -1)
        .skip(offset)
        .limit(limit)
    )
    return [_public_supporter(s) async for s in cursor]


@router.get("/campaigns/{campaign_id}/activity")
async def get_activity(campaign_id: str, limit: int = 15):
    cursor = (
        supporters.find({"campaign_id": campaign_id}, {"_id": 0})
        .sort("created_at", -1)
        .limit(limit)
    )
    return [_public_supporter(s) async for s in cursor]


@router.get("/campaigns/{campaign_id}/supporters/{supporter_id}/referrals")
async def get_referrals(campaign_id: str, supporter_id: str):
    cursor = supporters.find(
        {"campaign_id": campaign_id, "referred_by": supporter_id}, {"_id": 0}
    )
    return [_public_supporter(s) async for s in cursor]


# ============================================================
# Razorpay Donation Flow (donors: NO auth required)
# Flow: create-order → checkout → verify → allocate tile
# Truth is established by webhook (payment.captured) OR by
# checkout signature verification — whichever arrives first.
# ============================================================


class OrderRequest(BaseModel):
    campaign_id: str
    amount: int  # rupees (min 1)
    referred_by: Optional[str] = None
    message: Optional[str] = None


class OrderResponse(BaseModel):
    order_id: str
    razorpay_key_id: str
    amount_paise: int
    campaign_id: str
    receipt: str


class VerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    donor_name: Optional[str] = None


class VerifyResponse(BaseModel):
    success: bool
    supporter_id: str
    tile_index: int
    leaf_number: int
    progress_percent: float
    total_supporters: int


async def _allocate_tile(campaign_id: str) -> int:
    """Return the next free tile index for the campaign (random from unused)."""
    c = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Campaign not found")
    used = await supporters.distinct("tile_index", {"campaign_id": campaign_id})
    used_set = set(used)
    free = [i for i in range(c["total_tiles"]) if i not in used_set]
    if not free:
        raise HTTPException(409, "Mosaic full")
    return random.choice(free)


async def _finalize_donation(donation_doc: dict, donor_name: Optional[str]) -> dict:
    """Idempotently create a supporter tile for a paid donation. Returns supporter."""
    # Idempotency: if we've already finalized this txn, return the existing supporter
    if donation_doc.get("supporter_id"):
        s = await supporters.find_one({"id": donation_doc["supporter_id"]}, {"_id": 0})
        if s:
            return s

    campaign_id = donation_doc["campaign_id"]
    tile = await _allocate_tile(campaign_id)
    now = datetime.now(timezone.utc)
    count = await supporters.count_documents({"campaign_id": campaign_id})
    sup_id = f"s_{count:05d}_{uuid.uuid4().hex[:4]}"
    name = (donor_name or donation_doc.get("donor_name") or "Anonymous Guardian").strip()[:40] or "Anonymous Guardian"
    first_two = (name.replace(" ", "") + "AG")[:2]

    supporter_doc = {
        "id": sup_id,
        "campaign_id": campaign_id,
        "name": name,
        "initials": first_two.upper(),
        "amount": donation_doc["amount"],
        "tile_index": tile,
        "created_at": now,
        "referred_by": donation_doc.get("referred_by"),
        "message": donation_doc.get("message"),
    }
    await supporters.insert_one(supporter_doc)
    await donations.update_one(
        {"txn_ref": donation_doc["txn_ref"]},
        {"$set": {
            "supporter_id": sup_id,
            "tile_index": tile,
            "donor_name": name,
            "finalized_at": now,
            "status": "finalized",
        }},
    )
    await campaigns.update_one(
        {"id": campaign_id},
        {"$inc": {"raised_amount": donation_doc["amount"], "supporter_count": 1}},
    )

    # Auto-end when goal reached
    c_after = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if (
        c_after
        and c_after.get("status") == "active"
        and c_after.get("goal_amount")
        and c_after.get("raised_amount", 0) >= c_after["goal_amount"]
    ):
        await campaigns.update_one(
            {"id": campaign_id, "status": "active"},
            {"$set": {
                "status": "completed",
                "ended_at": datetime.now(timezone.utc),
                "end_reason": "goal_reached",
            }},
        )
    return supporter_doc


@router.post("/donate/order", response_model=OrderResponse)
async def create_donation_order(req: OrderRequest):
    if req.amount < 1:
        raise HTTPException(400, "Minimum ₹1")
    c = await campaigns.find_one({"id": req.campaign_id, "status": "active"}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Active campaign not found")

    txn_ref = f"EK{uuid.uuid4().hex[:12].upper()}"
    amount_paise = req.amount * 100
    try:
        order = rzp.create_order(
            amount_paise=amount_paise,
            receipt=txn_ref,
            notes={"campaign_id": req.campaign_id, "txn_ref": txn_ref, "patient": c["patient_name"]},
        )
    except Exception as e:
        raise HTTPException(502, f"Razorpay order failed: {e}")

    await donations.insert_one({
        "txn_ref": txn_ref,
        "campaign_id": req.campaign_id,
        "amount": req.amount,
        "amount_paise": amount_paise,
        "razorpay_order_id": order["id"],
        "referred_by": req.referred_by,
        "message": req.message,
        "status": "created",
        "created_at": datetime.now(timezone.utc),
    })

    return OrderResponse(
        order_id=order["id"],
        razorpay_key_id=rzp._KEY_ID,
        amount_paise=amount_paise,
        campaign_id=req.campaign_id,
        receipt=txn_ref,
    )


@router.post("/donate/verify", response_model=VerifyResponse)
async def verify_payment(req: VerifyRequest):
    """Called by frontend after Razorpay Checkout success handler fires.
    Verifies the signature and finalizes the tile allocation.
    """
    if not rzp.verify_checkout_signature(
        req.razorpay_order_id, req.razorpay_payment_id, req.razorpay_signature
    ):
        raise HTTPException(400, "Invalid signature")

    donation = await donations.find_one(
        {"razorpay_order_id": req.razorpay_order_id}, {"_id": 0}
    )
    if not donation:
        raise HTTPException(404, "Order not found")

    # Update status + payment_id (idempotent)
    await donations.update_one(
        {"razorpay_order_id": req.razorpay_order_id},
        {"$set": {
            "razorpay_payment_id": req.razorpay_payment_id,
            "status": donation.get("status") if donation.get("status") == "finalized" else "verified",
            "verified_at": datetime.now(timezone.utc),
        }},
    )
    donation = await donations.find_one({"razorpay_order_id": req.razorpay_order_id}, {"_id": 0})
    supporter = await _finalize_donation(donation, req.donor_name)

    c = await campaigns.find_one({"id": donation["campaign_id"]}, {"_id": 0})
    progress = (c["raised_amount"] / c["goal_amount"]) * 100
    return VerifyResponse(
        success=True,
        supporter_id=supporter["id"],
        tile_index=supporter["tile_index"],
        leaf_number=c["supporter_count"],
        progress_percent=round(progress, 2),
        total_supporters=c["supporter_count"],
    )


@router.post("/razorpay/webhook")
async def razorpay_webhook(request: Request, x_razorpay_signature: str = Header(None)):
    """Razorpay -> our server. Source of truth. Signature verified."""
    body = await request.body()
    if not x_razorpay_signature or not rzp.verify_webhook_signature(body, x_razorpay_signature):
        raise HTTPException(400, "Invalid webhook signature")

    payload = json.loads(body)
    event = payload.get("event")
    entity = payload.get("payload", {}).get("payment", {}).get("entity", {})
    order_id = entity.get("order_id")
    payment_id = entity.get("id")

    if not order_id:
        return {"ok": True, "ignored": event}

    donation = await donations.find_one({"razorpay_order_id": order_id}, {"_id": 0})
    if not donation:
        return {"ok": True, "unknown_order": order_id}

    now = datetime.now(timezone.utc)
    if event == "payment.captured":
        await donations.update_one(
            {"razorpay_order_id": order_id},
            {"$set": {
                "razorpay_payment_id": payment_id,
                "webhook_event": event,
                "webhook_at": now,
                "status": donation.get("status") if donation.get("status") == "finalized" else "captured",
            }},
        )
        donation = await donations.find_one({"razorpay_order_id": order_id}, {"_id": 0})
        await _finalize_donation(donation, donation.get("donor_name"))
    elif event == "payment.failed":
        await donations.update_one(
            {"razorpay_order_id": order_id},
            {"$set": {"status": "failed", "webhook_event": event, "webhook_at": now}},
        )
    else:
        await donations.update_one(
            {"razorpay_order_id": order_id},
            {"$set": {"webhook_event": event, "webhook_at": now}},
        )

    return {"ok": True, "event": event}


# ---------- Admin: campaign CRUD + verification ----------
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")


@router.post("/admin/campaigns")
async def admin_create_campaign(payload: CampaignCreate, user: dict = Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    if not SLUG_RE.match(payload.slug):
        raise HTTPException(400, "Slug must be lowercase, alphanumeric, may contain '-'")
    if await campaigns.find_one({"slug": payload.slug}, {"_id": 0}):
        raise HTTPException(409, "Slug already exists")

    now = datetime.now(timezone.utc)
    doc = payload.model_dump()
    doc.update({
        "id": f"ek_{payload.slug}_{uuid.uuid4().hex[:6]}",
        "status": "pending_review",
        "raised_amount": 0,
        "supporter_count": 0,
        "verified_campaign": False,
        "verified_hospital": False,
        "verified_identity": False,
        "created_by": user["user_id"],
        "created_at": now,
        "reviewed_by": None,
        "reviewed_at": None,
        "review_notes": None,
        "ended_at": None,
        "end_reason": None,
    })
    await campaigns.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.get("/admin/campaigns/pending")
async def admin_pending(user: dict = Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    cursor = campaigns.find({"status": "pending_review"}, {"_id": 0}).sort("created_at", 1)
    return [c async for c in cursor]


@router.get("/admin/campaigns")
async def admin_all(user: dict = Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    cursor = campaigns.find({}, {"_id": 0}).sort("created_at", -1)
    return [c async for c in cursor]


@router.post("/admin/campaigns/{campaign_id}/review")
async def admin_review(
    campaign_id: str,
    payload: CampaignReview,
    user: dict = Depends(get_current_user),
):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    c = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Campaign not found")
    new_status = "active" if payload.action == "approve" else "rejected"
    update = {
        "status": new_status,
        "reviewed_by": user["user_id"],
        "reviewed_at": datetime.now(timezone.utc),
        "review_notes": payload.notes,
    }
    if payload.action == "approve":
        update.update({
            "verified_campaign": payload.verified_campaign,
            "verified_hospital": payload.verified_hospital,
            "verified_identity": payload.verified_identity,
        })
    await campaigns.update_one({"id": campaign_id}, {"$set": update})
    return {"success": True, "status": new_status}


@router.get("/admin/donations/{campaign_id}")
async def admin_donations(campaign_id: str, user: dict = Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    cursor = donations.find({"campaign_id": campaign_id}, {"_id": 0}).sort("created_at", -1)
    return [d async for d in cursor]


# ---------- Admin: image uploads ----------
@router.post("/admin/uploads/image")
async def admin_upload_image(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    result = await save_upload(file)
    return result


# ---------- Admin: campaign lifecycle (pause / resume / end) ----------
class LifecycleRequest(BaseModel):
    reason: Optional[str] = None


@router.post("/admin/campaigns/{campaign_id}/pause")
async def admin_pause_campaign(
    campaign_id: str,
    payload: LifecycleRequest,
    user: dict = Depends(get_current_user),
):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    c = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Campaign not found")
    if c.get("status") not in {"active"}:
        raise HTTPException(400, f"Cannot pause a campaign in status '{c.get('status')}'")
    await campaigns.update_one(
        {"id": campaign_id},
        {"$set": {"status": "paused", "review_notes": payload.reason or c.get("review_notes")}},
    )
    return {"success": True, "status": "paused"}


@router.post("/admin/campaigns/{campaign_id}/resume")
async def admin_resume_campaign(
    campaign_id: str,
    user: dict = Depends(get_current_user),
):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    c = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Campaign not found")
    if c.get("status") != "paused":
        raise HTTPException(400, f"Cannot resume a campaign in status '{c.get('status')}'")
    await campaigns.update_one({"id": campaign_id}, {"$set": {"status": "active"}})
    return {"success": True, "status": "active"}


@router.post("/admin/campaigns/{campaign_id}/end")
async def admin_end_campaign(
    campaign_id: str,
    payload: LifecycleRequest,
    user: dict = Depends(get_current_user),
):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    c = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Campaign not found")
    if c.get("status") in {"completed", "rejected"}:
        raise HTTPException(400, f"Campaign already {c.get('status')}")
    await campaigns.update_one(
        {"id": campaign_id},
        {"$set": {
            "status": "completed",
            "ended_at": datetime.now(timezone.utc),
            "end_reason": "manual",
            "review_notes": payload.reason or c.get("review_notes"),
        }},
    )
    return {"success": True, "status": "completed", "end_reason": "manual"}


# ---------- Admin: PDF report ----------
@router.get("/admin/campaigns/{campaign_id}/report.pdf")
async def admin_campaign_report(
    campaign_id: str,
    user: dict = Depends(get_current_user),
):
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    c = await campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Campaign not found")

    # Latest 500 donations for the ledger + stats
    donations_cursor = donations.find({"campaign_id": campaign_id}, {"_id": 0}).sort("created_at", -1).limit(500)
    donations_list = [d async for d in donations_cursor]

    # Top referrers: group supporters by referred_by
    supporters_cursor = supporters.find({"campaign_id": campaign_id}, {"_id": 0})
    refer_counts: dict[str, int] = {}
    async for s in supporters_cursor:
        rb = s.get("referred_by")
        if rb:
            refer_counts[rb] = refer_counts.get(rb, 0) + 1
    top_referrers = []
    for sid, count in sorted(refer_counts.items(), key=lambda x: -x[1])[:10]:
        s = await supporters.find_one({"id": sid}, {"_id": 0})
        if s:
            top_referrers.append({
                "name": s.get("name", "Anonymous"),
                "amount": s.get("amount", 0),
                "referrals": count,
            })

    pdf_bytes = build_campaign_report_pdf(c, donations_list, top_referrers)
    filename = f"ekrupee-{c.get('slug', 'campaign')}-report.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
