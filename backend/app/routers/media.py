"""Exercise how-to pictures: upload your own, or copy from the free-exercise-db library."""

import json
import threading
import urllib.request

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app import media
from app.database import get_db
from app.models import Exercise
from app.schemas import Exercise as ExerciseSchema

router = APIRouter(tags=["media"])

# free-exercise-db (Unlicense / public domain): https://github.com/yuhonas/free-exercise-db
LIBRARY_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main"
_library: list[dict] | None = None
_library_lock = threading.Lock()


def _load_library() -> list[dict]:
    global _library
    with _library_lock:
        if _library is None:
            try:
                with urllib.request.urlopen(f"{LIBRARY_BASE}/dist/exercises.json", timeout=15) as r:
                    _library = json.load(r)
            except Exception:
                raise HTTPException(status_code=502, detail="The picture library can't be reached right now.")
        return _library


def _fetch(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=15) as r:
        data = r.read(media.MAX_BYTES + 1)
    if len(data) > media.MAX_BYTES:
        raise HTTPException(status_code=413, detail="That picture is too large.")
    return data


def _get_exercise(db: Session, exercise_id: str) -> Exercise:
    ex = db.query(Exercise).filter(Exercise.id == exercise_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Exercise not found")
    return ex


def _replace_images(db: Session, ex: Exercise, files: list[str], source: str | None) -> Exercise:
    old = ex.images
    ex.image_files = json.dumps(files) if files else None
    ex.image_source = source if files else None
    db.commit()
    db.refresh(ex)
    media.delete_files([f for f in old if f not in files])
    return ex


@router.get("/media/{name}")
def get_media(name: str):
    path = media.path_for(name)
    if not path:
        raise HTTPException(status_code=404, detail="Not found")
    try:
        return FileResponse(
            path,
            media_type=media.MEDIA_TYPES[name.rsplit(".", 1)[1]],
            headers={"Cache-Control": "private, max-age=31536000, immutable"},
        )
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Not found")


@router.get("/library/search")
def search_library(q: str = "", limit: int = 12):
    """Name search in free-exercise-db. Image URLs point at GitHub, for previews only."""
    words = q.lower().split()
    if not words:
        return []
    hits = [e for e in _load_library() if e.get("images") and all(w in e["name"].lower() for w in words)]
    hits.sort(key=lambda e: (not e["name"].lower().startswith(words[0]), len(e["name"])))
    return [
        {
            "id": e["id"],
            "name": e["name"],
            "category": e.get("category"),
            "equipment": e.get("equipment"),
            "images": [f"{LIBRARY_BASE}/exercises/{p}" for p in e["images"]],
        }
        for e in hits[: max(1, min(limit, 30))]
    ]


class LibraryPick(BaseModel):
    library_id: str


@router.post("/exercises/{exercise_id}/image/library", response_model=ExerciseSchema)
def use_library_image(exercise_id: str, pick: LibraryPick, db: Session = Depends(get_db)):
    """Copy a library exercise's frames to our own storage (no hotlinking at run time)."""
    ex = _get_exercise(db, exercise_id)
    entry = next((e for e in _load_library() if e["id"] == pick.library_id), None)
    if not entry or not entry.get("images"):
        raise HTTPException(status_code=404, detail="That library exercise has no pictures.")
    files = []
    try:
        for p in entry["images"]:
            data = _fetch(f"{LIBRARY_BASE}/exercises/{p}")
            ext = media.sniff(data)
            if not ext:
                raise HTTPException(status_code=502, detail="The library sent a file that isn't a picture.")
            files.append(media.save(data, ext))
    except HTTPException:
        media.delete_files(files)
        raise
    except Exception:
        media.delete_files(files)
        raise HTTPException(status_code=502, detail="The picture library can't be reached right now.")
    return _replace_images(db, ex, files, f"library:{entry['id']}")


@router.post("/exercises/{exercise_id}/image", response_model=ExerciseSchema)
async def upload_image(exercise_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Your own picture or GIF (JPEG, PNG, GIF or WebP, up to 8 MB)."""
    ex = _get_exercise(db, exercise_id)
    data = await file.read(media.MAX_BYTES + 1)
    if len(data) > media.MAX_BYTES:
        raise HTTPException(status_code=413, detail="That picture is larger than 8 MB.")
    ext = media.sniff(data)
    if not ext:
        raise HTTPException(status_code=415, detail="Use a JPEG, PNG, GIF or WebP picture.")
    return _replace_images(db, ex, [media.save(data, ext)], "upload")


@router.delete("/exercises/{exercise_id}/image", response_model=ExerciseSchema)
def remove_image(exercise_id: str, db: Session = Depends(get_db)):
    ex = _get_exercise(db, exercise_id)
    return _replace_images(db, ex, [], None)
