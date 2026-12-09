"""Exercise pictures on disk (next to the database, so they live on the same volume)."""

import os
import re
import uuid

from app.database import DATABASE_DIR

MEDIA_DIR = os.path.join(DATABASE_DIR, "media")
os.makedirs(MEDIA_DIR, exist_ok=True)

MAX_BYTES = 8 * 1024 * 1024
NAME_RE = re.compile(r"^[0-9a-f]{32}\.(jpg|png|gif|webp)$")
MEDIA_TYPES = {"jpg": "image/jpeg", "png": "image/png", "gif": "image/gif", "webp": "image/webp"}


def sniff(data: bytes) -> str | None:
    """File extension from the magic bytes; never trust the uploaded name or type."""
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def save(data: bytes, ext: str) -> str:
    name = f"{uuid.uuid4().hex}.{ext}"
    with open(os.path.join(MEDIA_DIR, name), "wb") as f:
        f.write(data)
    return name


def path_for(name: str) -> str | None:
    return os.path.join(MEDIA_DIR, name) if NAME_RE.match(name) else None


def delete_files(names: list[str]) -> None:
    for n in names:
        p = path_for(n)
        if p and os.path.exists(p):
            os.remove(p)
