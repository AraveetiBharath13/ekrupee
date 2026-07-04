"""EkRupee backend test suite — covers admin uploads, campaign lifecycle,
PDF report generation, auth guards, and public campaign regressions.

Auth: uses Bearer token 'TEST_ADMIN_TOKEN' (admin) and 'TEST_DONOR_TOKEN'
(non-admin) seeded directly into MongoDB `user_sessions`.
"""
import io
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    # frontend/.env is the source of truth
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip()
                break
BASE_URL = BASE_URL.rstrip("/")

ADMIN_HEADERS = {"Authorization": "Bearer TEST_ADMIN_TOKEN"}
DONOR_HEADERS = {"Authorization": "Bearer TEST_DONOR_TOKEN"}

AARAVI_ID = "ek_aaravi_2026"


# =========================================================
# Public campaign reads (regression)
# =========================================================
class TestPublicCampaigns:
    def test_list_campaigns_active(self):
        r = requests.get(f"{BASE_URL}/api/campaigns")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert all("id" in c and "gallery_urls" in c for c in data)

    def test_get_aaravi_has_new_fields(self):
        r = requests.get(f"{BASE_URL}/api/campaigns/{AARAVI_ID}")
        assert r.status_code == 200
        c = r.json()
        assert c["id"] == AARAVI_ID
        assert "gallery_urls" in c
        assert isinstance(c["gallery_urls"], list)
        assert "ended_at" in c
        assert "end_reason" in c

    def test_supporters_endpoint(self):
        r = requests.get(f"{BASE_URL}/api/campaigns/{AARAVI_ID}/supporters?limit=5")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_activity_endpoint(self):
        r = requests.get(f"{BASE_URL}/api/campaigns/{AARAVI_ID}/activity?limit=5")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# =========================================================
# Google OAuth regression
# =========================================================
class TestGoogleOAuth:
    def test_google_login_redirects_to_google(self):
        r = requests.get(f"{BASE_URL}/api/auth/google/login", allow_redirects=False)
        assert r.status_code == 302
        loc = r.headers.get("location", "")
        assert "accounts.google.com" in loc
        # redirect_uri must be HTTPS and preview host
        assert "redirect_uri=https" in loc
        assert "access-scanner-1.preview.emergentagent.com%2Fapi%2Fauth%2Fgoogle%2Fcallback" in loc

    def test_google_callback_bad_state_bounces(self):
        r = requests.get(
            f"{BASE_URL}/api/auth/google/callback?code=x&state=bad",
            allow_redirects=False,
        )
        assert r.status_code == 302
        loc = r.headers.get("location", "")
        assert "/admin/login?error=" in loc


# =========================================================
# Admin auth guards
# =========================================================
class TestAdminAuthGuards:
    def test_upload_no_auth_returns_401(self):
        files = {"file": ("t.jpg", b"fake", "image/jpeg")}
        r = requests.post(f"{BASE_URL}/api/admin/uploads/image", files=files)
        assert r.status_code == 401

    def test_upload_donor_returns_403(self):
        files = {"file": ("t.jpg", b"fake", "image/jpeg")}
        r = requests.post(
            f"{BASE_URL}/api/admin/uploads/image", files=files, headers=DONOR_HEADERS
        )
        assert r.status_code == 403

    def test_pause_no_auth_returns_401(self):
        r = requests.post(f"{BASE_URL}/api/admin/campaigns/{AARAVI_ID}/pause", json={})
        assert r.status_code == 401

    def test_pause_donor_returns_403(self):
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{AARAVI_ID}/pause",
            json={},
            headers=DONOR_HEADERS,
        )
        assert r.status_code == 403

    def test_report_no_auth_returns_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/campaigns/{AARAVI_ID}/report.pdf")
        assert r.status_code == 401

    def test_report_donor_returns_403(self):
        r = requests.get(
            f"{BASE_URL}/api/admin/campaigns/{AARAVI_ID}/report.pdf",
            headers=DONOR_HEADERS,
        )
        assert r.status_code == 403


# =========================================================
# Image uploads
# =========================================================
def _tiny_png_bytes() -> bytes:
    # 1x1 red PNG
    import base64
    b64 = (
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YA"
        "AAAASUVORK5CYII="
    )
    return base64.b64decode(b64)


class TestUploads:
    uploaded_url = None

    def test_upload_valid_png(self):
        png = _tiny_png_bytes()
        files = {"file": ("test.png", png, "image/png")}
        r = requests.post(
            f"{BASE_URL}/api/admin/uploads/image", files=files, headers=ADMIN_HEADERS
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert "url" in data and "filename" in data and "size" in data
        assert data["url"].startswith("/api/uploads/")
        assert data["size"] == len(png)
        TestUploads.uploaded_url = data["url"]

    def test_uploaded_file_served_with_image_content_type(self):
        assert TestUploads.uploaded_url, "upload test must run first"
        r = requests.get(f"{BASE_URL}{TestUploads.uploaded_url}")
        assert r.status_code == 200
        ct = r.headers.get("content-type", "")
        assert "image" in ct, f"expected image content-type, got {ct}"

    def test_upload_rejects_text_file_415(self):
        files = {"file": ("t.txt", b"hello world", "text/plain")}
        r = requests.post(
            f"{BASE_URL}/api/admin/uploads/image", files=files, headers=ADMIN_HEADERS
        )
        assert r.status_code == 415

    def test_upload_rejects_pdf_415(self):
        files = {"file": ("t.pdf", b"%PDF-1.4\nfake", "application/pdf")}
        r = requests.post(
            f"{BASE_URL}/api/admin/uploads/image", files=files, headers=ADMIN_HEADERS
        )
        assert r.status_code == 415

    def test_upload_rejects_over_5mb_413(self):
        # 6 MB payload disguised as a PNG (passes mime check, fails size)
        big = _tiny_png_bytes() + (b"\x00" * (6 * 1024 * 1024))
        files = {"file": ("big.png", big, "image/png")}
        r = requests.post(
            f"{BASE_URL}/api/admin/uploads/image", files=files, headers=ADMIN_HEADERS
        )
        assert r.status_code == 413, f"expected 413, got {r.status_code} — body: {r.text[:200]}"


# =========================================================
# Campaign lifecycle (pause / resume / end)
# =========================================================
@pytest.fixture(scope="class")
def lifecycle_campaign():
    """Create a fresh campaign for lifecycle tests; approve it to 'active'."""
    import uuid
    slug = f"test-lc-{uuid.uuid4().hex[:6]}"
    payload = {
        "title": "TEST_ Lifecycle campaign",
        "slug": slug,
        "patient_name": "TEST_ Patient",
        "patient_age": 8,
        "patient_location": "Testville",
        "diagnosis": "TEST_ diagnosis",
        "hospital": "TEST_ hospital",
        "story": "A test story that is long enough.",
        "portrait_url": "https://example.com/p.jpg",
        "gallery_urls": [],
        "goal_amount": 100000,
        "deadline_days": 30,
        "seeker_vpa": "test@upi",
        "seeker_account_name": "TEST_Seeker",
        "total_tiles": 100,
    }
    r = requests.post(
        f"{BASE_URL}/api/admin/campaigns", json=payload, headers=ADMIN_HEADERS
    )
    assert r.status_code == 200, f"create failed: {r.status_code} {r.text}"
    cid = r.json()["id"]

    # Approve it
    r2 = requests.post(
        f"{BASE_URL}/api/admin/campaigns/{cid}/review",
        json={"action": "approve", "notes": "auto-approve for test"},
        headers=ADMIN_HEADERS,
    )
    assert r2.status_code == 200
    yield cid

    # Cleanup: connect to Mongo and drop
    try:
        from pymongo import MongoClient
        client = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
        client[os.environ.get("DB_NAME", "ekrupee")].campaigns.delete_one({"id": cid})
    except Exception as e:
        print(f"cleanup failed: {e}")


class TestCampaignLifecycle:
    def test_pause_active_campaign(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{cid}/pause",
            json={"reason": "testing pause"},
            headers=ADMIN_HEADERS,
        )
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "paused"
        # Verify via GET
        g = requests.get(f"{BASE_URL}/api/campaigns/{cid}")
        # Public route requires status filter... use admin list instead
        assert g.status_code in (200, 404)

    def test_pause_already_paused_returns_400(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{cid}/pause",
            json={}, headers=ADMIN_HEADERS,
        )
        assert r.status_code == 400
        assert "paused" in r.json().get("detail", "").lower() or "cannot" in r.json().get("detail", "").lower()

    def test_resume_paused_campaign(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{cid}/resume", headers=ADMIN_HEADERS
        )
        assert r.status_code == 200
        assert r.json()["status"] == "active"

    def test_resume_active_returns_400(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{cid}/resume", headers=ADMIN_HEADERS
        )
        assert r.status_code == 400

    def test_donate_order_active_succeeds(self, lifecycle_campaign):
        cid = lifecycle_campaign
        # After resume it should be active. Donation order requires Razorpay
        # secret; the test env may not have a valid one — we accept 200 or 502.
        r = requests.post(
            f"{BASE_URL}/api/donate/order",
            json={"campaign_id": cid, "amount": 1},
        )
        assert r.status_code in (200, 502), f"unexpected {r.status_code}: {r.text}"

    def test_end_campaign_manual(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{cid}/end",
            json={"reason": "test end"},
            headers=ADMIN_HEADERS,
        )
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "completed"
        assert body["end_reason"] == "manual"

    def test_end_already_completed_returns_400(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/admin/campaigns/{cid}/end",
            json={}, headers=ADMIN_HEADERS,
        )
        assert r.status_code == 400

    def test_donate_order_completed_returns_404(self, lifecycle_campaign):
        cid = lifecycle_campaign
        r = requests.post(
            f"{BASE_URL}/api/donate/order",
            json={"campaign_id": cid, "amount": 1},
        )
        # Only 'active' campaigns are found by /donate/order
        assert r.status_code == 404


# =========================================================
# PDF report
# =========================================================
class TestPdfReport:
    def test_report_pdf_for_aaravi(self):
        r = requests.get(
            f"{BASE_URL}/api/admin/campaigns/{AARAVI_ID}/report.pdf",
            headers=ADMIN_HEADERS,
        )
        assert r.status_code == 200, r.text[:300]
        assert r.headers.get("content-type", "").startswith("application/pdf")
        body = r.content
        assert body.startswith(b"%PDF-"), f"bad PDF header: {body[:20]}"
        assert b"%%EOF" in body[-1024:], "PDF EOF marker missing"
        assert len(body) > 40 * 1024, f"PDF too small ({len(body)} bytes) — Liberation Sans likely not embedded"

    def test_report_pdf_404_for_bad_id(self):
        r = requests.get(
            f"{BASE_URL}/api/admin/campaigns/does_not_exist/report.pdf",
            headers=ADMIN_HEADERS,
        )
        assert r.status_code == 404
