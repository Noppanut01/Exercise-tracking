"""Download a backup: a consistent copy of the SQLite database plus exercise pictures, as one zip."""

import os
import sqlite3
import tempfile
import zipfile

from fastapi import APIRouter, BackgroundTasks
from fastapi.responses import FileResponse

from app.clock import today
from app.database import DATABASE_DIR
from app.media import MEDIA_DIR

router = APIRouter(tags=["backup"])


@router.get("/backup", response_class=FileResponse)
def download_backup(background: BackgroundTasks):
    """workout.db (snapshot via SQLite's backup API, safe while the app runs) + media/."""
    tmp = tempfile.mkdtemp()
    db_copy = os.path.join(tmp, "workout.db")
    src = sqlite3.connect(os.path.join(DATABASE_DIR, "workout.db"))
    dst = sqlite3.connect(db_copy)
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()

    zip_path = os.path.join(tmp, "backup.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.write(db_copy, "workout.db")
        for name in sorted(os.listdir(MEDIA_DIR)):
            z.write(os.path.join(MEDIA_DIR, name), f"media/{name}")

    def cleanup():
        for f in os.listdir(tmp):
            os.remove(os.path.join(tmp, f))
        os.rmdir(tmp)

    background.add_task(cleanup)
    return FileResponse(zip_path, media_type="application/zip", filename=f"workout-{today().isoformat()}.zip")
