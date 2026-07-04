"""EkRupee — FastAPI server (production-ready)."""
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from db import ensure_indexes
from routes import router as api_router
from seed import seed_demo_if_empty

load_dotenv()

app = FastAPI(title="EkRupee API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await ensure_indexes()
    await seed_demo_if_empty()


@app.get("/")
def health():
    return {"app": "EkRupee", "status": "ok"}


app.include_router(api_router)

# Serve locally-uploaded campaign images at /api/uploads/<filename>.
# Files live under /app/backend/uploads. The ingress routes /api/* to this backend.
UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
