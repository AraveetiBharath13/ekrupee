"""
EkRupee - FastAPI Mock Backend
Powers the React frontend with mocked campaign & supporter data.

NOTE: UPI bank-to-bank payment integration is intentionally COMMENTED OUT.
      Will be wired to direct UPI VPA / Intent flow (donor -> seeker bank account)
      after UI approval. See `donate` endpoint at the bottom.
"""
import os
import random
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(title="EkRupee API")
api = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Models ----------
class Supporter(BaseModel):
    id: str
    name: str
    initials: str
    amount: int
    time_ago: str
    tile_index: int
    referred_by: Optional[str] = None  # supporter id who referred this person
    message: Optional[str] = None


class Campaign(BaseModel):
    id: str
    title: str
    patient_name: str
    patient_age: int
    patient_location: str
    diagnosis: str
    hospital: str
    story: str
    portrait_url: str
    goal_amount: int
    raised_amount: int
    supporter_count: int
    deadline_days: int
    verified_campaign: bool = True
    verified_hospital: bool = True
    verified_identity: bool = True
    total_tiles: int = 2500  # Hope Mosaic grid size (50x50)


class DonateRequest(BaseModel):
    campaign_id: str
    amount: int
    name: Optional[str] = "Anonymous Guardian"
    referred_by: Optional[str] = None
    message: Optional[str] = None


class DonateResponse(BaseModel):
    success: bool
    supporter_id: str
    tile_index: int
    leaf_number: int
    progress_percent: float
    total_supporters: int
    share_token: str
    # upi_intent_url: Optional[str] = None  # COMMENTED OUT until UPI integration


# ---------- Mock data ----------
INDIAN_FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Krishna", "Ishaan",
    "Ananya", "Diya", "Aanya", "Aadhya", "Saanvi", "Pari", "Riya", "Anika",
    "Rohan", "Karan", "Priya", "Neha", "Pooja", "Anjali", "Karthik", "Suresh",
    "Ramesh", "Lakshmi", "Meera", "Kavya", "Sneha", "Rahul", "Amit", "Vikram",
    "Deepak", "Manish", "Rajesh", "Sunita", "Geeta", "Asha", "Kiran", "Ravi",
]
INDIAN_LAST_NAMES = [
    "Sharma", "Verma", "Patel", "Reddy", "Iyer", "Nair", "Singh", "Gupta",
    "Kumar", "Das", "Ghosh", "Mukherjee", "Joshi", "Rao", "Shah", "Mehta",
]
MESSAGES = [
    "Sending love & strength 💚",
    "We're with you.",
    "Stay strong!",
    "Praying for full recovery.",
    "Every leaf counts.",
    "You're not alone.",
    "Hope > fear.",
    None, None, None, None,  # most are silent
]


def _gen_supporters(count: int) -> List[Supporter]:
    random.seed(7)
    supporters: List[Supporter] = []
    tile_indices = random.sample(range(2500), min(count, 2500))
    for i in range(count):
        first = random.choice(INDIAN_FIRST_NAMES)
        last = random.choice(INDIAN_LAST_NAMES)
        name = f"{first} {last[0]}."
        initials = (first[0] + last[0]).upper()
        amount = random.choice([1, 1, 1, 2, 2, 5, 5, 10, 10, 50, 100])
        mins = i * 3 + random.randint(0, 4)
        if mins < 60:
            time_ago = f"{mins}m ago"
        elif mins < 1440:
            time_ago = f"{mins // 60}h ago"
        else:
            time_ago = f"{mins // 1440}d ago"
        referred_by = None
        if i > 5 and random.random() < 0.45:
            referred_by = supporters[random.randint(0, i - 1)].id
        supporters.append(
            Supporter(
                id=f"s_{i:05d}",
                name=name,
                initials=initials,
                amount=amount,
                time_ago=time_ago,
                tile_index=tile_indices[i],
                referred_by=referred_by,
                message=random.choice(MESSAGES),
            )
        )
    return supporters


MOCK_SUPPORTERS = _gen_supporters(847)
MOCK_RAISED = sum(s.amount for s in MOCK_SUPPORTERS)

MOCK_CAMPAIGN = Campaign(
    id="ek_aaravi_2026",
    title="Help Aaravi fight Leukemia",
    patient_name="Aaravi",
    patient_age=7,
    patient_location="Hyderabad, Telangana",
    diagnosis="Acute Lymphoblastic Leukemia (ALL)",
    hospital="Apollo Cancer Hospital, Hyderabad",
    story=(
        "Aaravi is a bright 7-year-old who loves painting butterflies and dreams of "
        "becoming an astronaut. In November, a routine check-up turned our world upside "
        "down — she was diagnosed with Acute Lymphoblastic Leukemia.\n\n"
        "Her treatment requires 2.5 years of chemotherapy. Her father is a small-shop "
        "owner, and the family has already exhausted their savings on the first cycle.\n\n"
        "Every rupee here is a leaf in a mosaic of hope. Add yours."
    ),
    portrait_url="https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=900&q=85&auto=format&fit=crop",
    goal_amount=850000,
    raised_amount=MOCK_RAISED,
    supporter_count=len(MOCK_SUPPORTERS),
    deadline_days=42,
)


# ---------- Routes ----------
@api.get("/")
def root():
    return {"app": "EkRupee", "status": "ok"}


@api.get("/campaigns/{campaign_id}", response_model=Campaign)
def get_campaign(campaign_id: str):
    if campaign_id != MOCK_CAMPAIGN.id:
        raise HTTPException(404, "Campaign not found")
    return MOCK_CAMPAIGN


@api.get("/campaigns/{campaign_id}/supporters", response_model=List[Supporter])
def get_supporters(campaign_id: str, limit: int = 1000, offset: int = 0):
    if campaign_id != MOCK_CAMPAIGN.id:
        raise HTTPException(404, "Campaign not found")
    return MOCK_SUPPORTERS[offset:offset + limit]


@api.get("/campaigns/{campaign_id}/activity", response_model=List[Supporter])
def get_recent_activity(campaign_id: str, limit: int = 12):
    if campaign_id != MOCK_CAMPAIGN.id:
        raise HTTPException(404, "Campaign not found")
    # latest = highest index in our mock (we generated chronologically reversed)
    return MOCK_SUPPORTERS[:limit]


@api.get("/campaigns/{campaign_id}/supporters/{supporter_id}/referrals",
         response_model=List[Supporter])
def get_referrals(campaign_id: str, supporter_id: str):
    """Returns the supporters who joined because of this supporter (referral chain)."""
    if campaign_id != MOCK_CAMPAIGN.id:
        raise HTTPException(404, "Campaign not found")
    return [s for s in MOCK_SUPPORTERS if s.referred_by == supporter_id]


@api.post("/donate", response_model=DonateResponse)
def donate(req: DonateRequest):
    """
    Records a donation and returns share data.

    !!! UPI INTEGRATION COMMENTED OUT !!!
    Will be replaced with direct UPI bank-to-bank intent generation
    (donor's UPI app -> seeker's verified bank VPA).

    # ---- TODO: UPI direct bank-to-bank transfer ----
    # seeker_vpa = get_seeker_vpa(req.campaign_id)
    # txn_ref = generate_txn_ref()
    # upi_intent = (
    #     f"upi://pay?pa={seeker_vpa}"
    #     f"&pn=EkRupee-{MOCK_CAMPAIGN.patient_name}"
    #     f"&am={req.amount}"
    #     f"&cu=INR"
    #     f"&tn=EkRupee+{txn_ref}"
    # )
    # await record_pending_payment(txn_ref, req)
    # return DonateResponse(..., upi_intent_url=upi_intent)
    # -------------------------------------------------
    """
    if req.campaign_id != MOCK_CAMPAIGN.id:
        raise HTTPException(404, "Campaign not found")
    if req.amount < 1:
        raise HTTPException(400, "Minimum donation is ₹1")

    new_id = f"s_{len(MOCK_SUPPORTERS):05d}"
    leaf_number = len(MOCK_SUPPORTERS) + 1
    used_tiles = {s.tile_index for s in MOCK_SUPPORTERS}
    free_tiles = [i for i in range(MOCK_CAMPAIGN.total_tiles) if i not in used_tiles]
    tile_index = random.choice(free_tiles) if free_tiles else 0

    first = req.name.split()[0] if req.name else "G"
    initials = (first[:2]).upper()
    new_supporter = Supporter(
        id=new_id,
        name=req.name or "Anonymous Guardian",
        initials=initials,
        amount=req.amount,
        time_ago="just now",
        tile_index=tile_index,
        referred_by=req.referred_by,
        message=req.message,
    )
    MOCK_SUPPORTERS.insert(0, new_supporter)
    MOCK_CAMPAIGN.raised_amount += req.amount
    MOCK_CAMPAIGN.supporter_count += 1

    progress = (MOCK_CAMPAIGN.raised_amount / MOCK_CAMPAIGN.goal_amount) * 100
    return DonateResponse(
        success=True,
        supporter_id=new_id,
        tile_index=tile_index,
        leaf_number=leaf_number,
        progress_percent=round(progress, 2),
        total_supporters=MOCK_CAMPAIGN.supporter_count,
        share_token=f"share_{new_id}",
    )


app.include_router(api)
