"""MongoDB connection + helpers."""
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

_client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = _client[os.environ["DB_NAME"]]

# Collections
users = db.users
sessions = db.user_sessions
campaigns = db.campaigns
supporters = db.supporters
donations = db.donations  # ledger of intent-confirmed payments


async def ensure_indexes():
    await users.create_index("email", unique=True)
    await users.create_index("user_id", unique=True)
    await sessions.create_index("session_token", unique=True)
    await sessions.create_index("expires_at", expireAfterSeconds=0)
    await campaigns.create_index("slug", unique=True)
    await campaigns.create_index("status")
    await supporters.create_index([("campaign_id", 1), ("created_at", -1)])
    await supporters.create_index([("campaign_id", 1), ("tile_index", 1)], unique=True)
    await supporters.create_index("referred_by")
    await donations.create_index("txn_ref", unique=True)
