"""EkRupee — FastAPI server (production-ready)."""
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
