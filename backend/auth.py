"""Emergent Google Auth — server-side session exchange + role gate.

REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
"""
import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional

import httpx
from fastapi import Cookie, Header, HTTPException, Request, Response, status

from db import users as users_col, sessions as sessions_col

EMERGENT_AUTH_URL = os.environ["EMERGENT_AUTH_URL"]
ADMIN_EMAILS = {
    e.strip().lower() for e in os.environ.get("ADMIN_EMAILS", "").split(",") if e.strip()
}


async def exchange_session_id(session_id: str) -> dict:
    """Call Emergent's session-data endpoint with X-Session-ID, return profile + session_token."""
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(EMERGENT_AUTH_URL, headers={"X-Session-ID": session_id})
    if r.status_code != 200:
        raise HTTPException(401, "Invalid session_id")
    return r.json()


async def upsert_user_from_profile(profile: dict) -> dict:
    """Upsert user by email. Assigns admin role if email is allowlisted."""
    email = profile["email"].lower()
    existing = await users_col.find_one({"email": email}, {"_id": 0})
    role = "admin" if email in ADMIN_EMAILS else "donor"
    if existing:
        # Update profile + role (in case allowlist changes)
        await users_col.update_one(
            {"email": email},
            {"$set": {"name": profile["name"], "picture": profile.get("picture"), "role": role}},
        )
        existing["name"] = profile["name"]
        existing["picture"] = profile.get("picture")
        existing["role"] = role
        return existing

    user = {
        "user_id": f"user_{uuid.uuid4().hex[:12]}",
        "email": email,
        "name": profile["name"],
        "picture": profile.get("picture"),
        "role": role,
        "created_at": datetime.now(timezone.utc),
    }
    await users_col.insert_one(user)
    user.pop("_id", None)
    return user


async def create_session(user_id: str, session_token: str) -> dict:
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    }
    await sessions_col.update_one(
        {"session_token": session_token}, {"$set": doc}, upsert=True
    )
    return doc


def set_session_cookie(resp: Response, session_token: str):
    resp.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )


def clear_session_cookie(resp: Response):
    resp.delete_cookie("session_token", path="/")


async def _resolve_token(
    session_token_cookie: Optional[str], authorization: Optional[str]
) -> Optional[str]:
    if session_token_cookie:
        return session_token_cookie
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    return None


async def get_current_user(
    request: Request,
    session_token: Optional[str] = Cookie(default=None),
    authorization: Optional[str] = Header(default=None),
) -> dict:
    token = await _resolve_token(session_token, authorization)
    if not token:
        raise HTTPException(401, "Not authenticated")
    sess = await sessions_col.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        raise HTTPException(401, "Session not found")
    expires_at = sess["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(401, "Session expired")
    user = await users_col.find_one({"user_id": sess["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


async def get_optional_user(
    request: Request,
    session_token: Optional[str] = Cookie(default=None),
    authorization: Optional[str] = Header(default=None),
) -> Optional[dict]:
    try:
        return await get_current_user(request, session_token, authorization)
    except HTTPException:
        return None


async def require_admin(user: dict) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin access required")
    return user
