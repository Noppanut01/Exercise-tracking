"""Download a consistent copy of the SQLite database."""

import os
import sqlite3
import tempfile

from fastapi import APIRouter, BackgroundTasks
from fastapi.responses import FileResponse

from app.clock import today
from app.database import DATABASE_DIR

router = APIRouter(tags=["backup"])


@router.get("/backup", response_class=FileResponse)
def download_backup(background: BackgroundTasks):
    """Snapshot workout.db with SQLite's backup API (safe while the app is running)."""
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    src = sqlite3.connect(os.path.join(DATABASE_DIR, "workout.db"))
    dst = sqlite3.connect(path)
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()
    background.add_task(os.remove, path)
    return FileResponse(
        path,
        media_type="application/vnd.sqlite3",
        filename=f"workout-{today().isoformat()}.db",
    )
