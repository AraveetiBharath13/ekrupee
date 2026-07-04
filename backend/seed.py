"""Seed a demo campaign + supporters so the public landing has content on first boot."""
import random
import uuid
from datetime import datetime, timezone, timedelta
from db import campaigns, supporters, users


INDIAN_FIRST = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Krishna", "Ishaan",
    "Ananya", "Diya", "Aanya", "Aadhya", "Saanvi", "Pari", "Riya", "Anika",
    "Rohan", "Karan", "Priya", "Neha", "Pooja", "Anjali", "Karthik", "Suresh",
    "Ramesh", "Lakshmi", "Meera", "Kavya", "Sneha", "Rahul", "Amit", "Vikram",
    "Deepak", "Manish", "Rajesh", "Sunita", "Geeta", "Asha", "Kiran", "Ravi",
]
INDIAN_LAST = [
    "Sharma", "Verma", "Patel", "Reddy", "Iyer", "Nair", "Singh", "Gupta",
    "Kumar", "Das", "Ghosh", "Mukherjee", "Joshi", "Rao", "Shah", "Mehta",
]
MESSAGES = [
    "Sending love & strength.", "We're with you.", "Stay strong!",
    "Praying for full recovery.", "Every tile counts.", "You're not alone.",
    "Hope > fear.", None, None, None, None, None,
]


async def seed_demo_if_empty():
    if await campaigns.count_documents({}) > 0:
        return  # already seeded
    now = datetime.now(timezone.utc)
    seeker_uid = f"user_{uuid.uuid4().hex[:12]}"
    await users.insert_one({
        "user_id": seeker_uid,
        "email": "seeker-demo@ekrupeeapp.in",
        "name": "EkRupee Demo Seed",
        "role": "admin",
        "created_at": now,
    })

    campaign = {
        "id": "ek_aaravi_2026",
        "slug": "aaravi",
        "title": "Help Aaravi fight Leukemia",
        "patient_name": "Aaravi",
        "patient_age": 7,
        "patient_location": "Hyderabad, Telangana",
        "diagnosis": "Acute Lymphoblastic Leukemia (ALL)",
        "hospital": "Apollo Cancer Hospital, Hyderabad",
        "story": (
            "Aaravi is a bright 7-year-old who loves painting butterflies and dreams of "
            "becoming an astronaut. In November, a routine check-up turned our world upside "
            "down — she was diagnosed with Acute Lymphoblastic Leukemia.\n\n"
            "Her treatment requires 2.5 years of chemotherapy. Her father is a small-shop "
            "owner, and the family has already exhausted their savings on the first cycle.\n\n"
            "Every rupee here is a tile in a mosaic of hope. Add yours."
        ),
        "portrait_url": "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=900&q=85&auto=format&fit=crop",
        "goal_amount": 850000,
        "deadline_days": 42,
        "seeker_vpa": "ekrupee.aaravi@upi",
        "seeker_account_name": "EkRupee-Aaravi",
        "total_tiles": 2500,
        "status": "active",
        "raised_amount": 0,
        "supporter_count": 0,
        "verified_campaign": True,
        "verified_hospital": True,
        "verified_identity": True,
        "created_by": seeker_uid,
        "created_at": now,
        "reviewed_by": seeker_uid,
        "reviewed_at": now,
        "review_notes": "seeded",
    }
    await campaigns.insert_one(campaign)

    # Seed 847 supporters
    random.seed(7)
    tile_indices = random.sample(range(2500), 847)
    docs = []
    raised = 0
    for i in range(847):
        first = random.choice(INDIAN_FIRST)
        last = random.choice(INDIAN_LAST)
        amount = random.choice([1, 1, 1, 2, 2, 5, 5, 10, 10, 50, 100])
        raised += amount
        s_id = f"s_{i:05d}"
        created = now - timedelta(minutes=(847 - i) * 3 + random.randint(0, 4))
        referred_by = None
        if i > 5 and random.random() < 0.45:
            referred_by = f"s_{random.randint(0, i - 1):05d}"
        docs.append({
            "id": s_id,
            "campaign_id": campaign["id"],
            "name": f"{first} {last[0]}.",
            "initials": (first[0] + last[0]).upper(),
            "amount": amount,
            "tile_index": tile_indices[i],
            "created_at": created,
            "referred_by": referred_by,
            "message": random.choice(MESSAGES),
        })
    await supporters.insert_many(docs)
    await campaigns.update_one(
        {"id": campaign["id"]},
        {"$set": {"raised_amount": raised, "supporter_count": 847}},
    )
    print(f"[seed] demo campaign + 847 supporters inserted (₹{raised} raised)")
