"""Local disk image uploads for admin campaign creation.

Files land at /app/backend/uploads/<uuid>.<ext> and are served at
`{BACKEND_URL}/api/uploads/<filename>` via FastAPI StaticFiles.

TODO(prod): Move to Cloudinary / S3 for durability across workspace rebuilds.
"""
import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXT = {"jpg", "jpeg", "png", "webp"}
ALLOWED_MIME = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}


def _ext_for(filename: str, content_type: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext in ALLOWED_EXT:
        return "jpg" if ext == "jpeg" else ext
    if content_type == "image/jpeg":
        return "jpg"
    if content_type == "image/png":
        return "png"
    if content_type == "image/webp":
        return "webp"
    raise HTTPException(415, f"Unsupported file type: {content_type or ext or 'unknown'}")


async def save_upload(file: UploadFile) -> dict:
    """Persist one uploaded image. Returns {'url': '/api/uploads/<name>', 'filename': ..., 'size': ...}."""
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME:
        raise HTTPException(415, f"Only jpg, jpeg, png, webp allowed (got {file.content_type})")

    ext = _ext_for(file.filename or "", (file.content_type or "").lower())
    name = f"{uuid.uuid4().hex}.{ext}"
    dest = UPLOAD_DIR / name

    # Read in chunks so we can enforce max size without loading full file first.
    written = 0
    with dest.open("wb") as out:
        while True:
            chunk = await file.read(64 * 1024)
            if not chunk:
                break
            written += len(chunk)
            if written > MAX_BYTES:
                out.close()
                try:
                    dest.unlink()
                except FileNotFoundError:
                    pass
                raise HTTPException(413, "File too large — max 5 MB")
            out.write(chunk)

    return {
        "url": f"/api/uploads/{name}",
        "filename": name,
        "size": written,
    }
