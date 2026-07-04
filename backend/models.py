"""Pydantic models for EkRupee."""
from datetime import datetime
from typing import Optional, Literal, List
from pydantic import BaseModel, Field


# ---------- Users / Auth ----------
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: Literal["donor", "admin"] = "donor"
    created_at: datetime


# ---------- Campaign ----------
CampaignStatus = Literal["draft", "pending_review", "active", "paused", "completed", "rejected"]


class CampaignCreate(BaseModel):
    title: str
    slug: str
    patient_name: str
    patient_age: int
    patient_location: str
    diagnosis: str
    hospital: str
    story: str
    portrait_url: str
    gallery_urls: List[str] = Field(default_factory=list, description="Extra images shown on the campaign page")
    goal_amount: int
    deadline_days: int = 60
    seeker_vpa: str = Field(..., description="UPI VPA of the seeker bank account, e.g. seeker@upi")
    seeker_account_name: str = Field(..., description="Display name on UPI (e.g. EkRupee-Aaravi)")
    total_tiles: int = 2500


class Campaign(CampaignCreate):
    id: str
    status: CampaignStatus = "pending_review"
    raised_amount: int = 0
    supporter_count: int = 0
    verified_campaign: bool = False
    verified_hospital: bool = False
    verified_identity: bool = False
    created_by: str  # user_id
    created_at: datetime
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_notes: Optional[str] = None
    ended_at: Optional[datetime] = None
    end_reason: Optional[Literal["goal_reached", "deadline_passed", "manual"]] = None


class CampaignReview(BaseModel):
    action: Literal["approve", "reject"]
    notes: Optional[str] = None
    verified_campaign: bool = True
    verified_hospital: bool = True
    verified_identity: bool = True


# ---------- Supporter / Donation ----------
class Supporter(BaseModel):
    id: str
    campaign_id: str
    name: str
    initials: str
    amount: int
    tile_index: int
    time_ago: str = "just now"
    created_at: datetime
    referred_by: Optional[str] = None
    message: Optional[str] = None


class DonateIntentRequest(BaseModel):
    campaign_id: str
    amount: int
    name: Optional[str] = "Anonymous Guardian"
    referred_by: Optional[str] = None
    message: Optional[str] = None


class DonateIntentResponse(BaseModel):
    txn_ref: str
    upi_intent_url: str
    qr_data_url: str  # base64 PNG
    amount: int
    seeker_vpa: str
    seeker_name: str


class DonateConfirmRequest(BaseModel):
    txn_ref: str
    upi_txn_id: Optional[str] = None  # user can paste UTR if they want


class DonateConfirmResponse(BaseModel):
    success: bool
    supporter_id: str
    tile_index: int
    leaf_number: int
    progress_percent: float
    total_supporters: int
