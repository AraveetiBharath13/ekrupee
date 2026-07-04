"""Google OAuth 2.0 (Authorization Code flow) — server-side session cookie.

REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
"""
import os
import secrets
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional
from urllib.parse import urlencode

import httpx
from fastapi import Cookie, Header, HTTPException, Request, Response

from db import users as users_col, sessions as sessions_col

GOOGLE_CLIENT_ID = os.environ["GOOGLE_CLIENT_ID"]
GOOGLE_CLIENT_SECRET = os.environ["GOOGLE_CLIENT_SECRET"]

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"

ADMIN_EMAILS = {
    e.strip().lower() for e in os.environ.get("ADMIN_EMAILS", "").split(",") if e.strip()
}


def build_google_auth_url(redirect_uri: str, state: str) -> str:
    """Build the Google consent URL. redirect_uri must be registered in Google Console."""
    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "online",
        "prompt": "select_account",
    }
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"


async def exchange_code_for_userinfo(code: str, redirect_uri: str) -> dict:
    """Exchange the auth code for tokens, then fetch the user profile."""
    async with httpx.AsyncClient(timeout=10) as client:
        token_res = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        if token_res.status_code != 200:
            raise HTTPException(401, f"Token exchange failed: {token_res.text}")
        tokens = token_res.json()
        access_token = tokens.get("access_token")
        if not access_token:
            raise HTTPException(401, "No access token from Google")

        user_res = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if user_res.status_code != 200:
            raise HTTPException(401, "Failed to fetch Google userinfo")
        return user_res.json()


async def upsert_user_from_profile(profile: dict) -> dict:
    """Upsert user by email. Assigns admin role if email is allowlisted."""
    email = profile["email"].lower()
    existing = await users_col.find_one({"email": email}, {"_id": 0})
    role = "admin" if email in ADMIN_EMAILS else "donor"
    name = profile.get("name") or email.split("@")[0]
    picture = profile.get("picture")
    if existing:
        await users_col.update_one(
            {"email": email},
            {"$set": {"name": name, "picture": picture, "role": role}},
        )
        existing["name"] = name
        existing["picture"] = picture
        existing["role"] = role
        return existing

    user = {
        "user_id": f"user_{uuid.uuid4().hex[:12]}",
        "email": email,
        "name": name,
        "picture": picture,
        "role": role,
        "created_at": datetime.now(timezone.utc),
    }
    await users_col.insert_one(user)
    user.pop("_id", None)
    return user


async def create_session(user_id: str) -> str:
    """Create a random session token and persist it. Returns the token."""
    session_token = secrets.token_urlsafe(48)
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await sessions_col.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })
    return session_token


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
