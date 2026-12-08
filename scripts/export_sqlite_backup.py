"""Turn the old app's SQLite data into a backup file the new (Netlify) app can restore.

Usage:
    python3 scripts/export_sqlite_backup.py [DATA_DIR] [OUT_FILE]

DATA_DIR defaults to ~/WorkoutLogger/data (workout.db + media/).
OUT_FILE defaults to ~/Desktop/workout-logger-backup.json.

Then open the new app → Your data → Restore → choose that file. Restore only works while the
new app is empty. The file holds your personal data: don't commit it or share it.
"""
import base64
import json
import os
import re
import sqlite3
import sys
from datetime import datetime, timezone

FORMAT, VERSION = "workout-logger-backup", 1
MEDIA_RE = re.compile(r"^[0-9a-f]{32}\.(jpg|png|gif|webp)$")

data_dir = os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else "~/WorkoutLogger/data")
out_file = os.path.expanduser(sys.argv[2] if len(sys.argv) > 2 else "~/Desktop/workout-logger-backup.json")

db = sqlite3.connect(f"file:{os.path.join(data_dir, 'workout.db')}?mode=ro", uri=True)
db.row_factory = sqlite3.Row


def rows(sql):
    return [dict(r) for r in db.execute(sql)]


def ts(v):
    """SQLite func.now() wrote UTC as 'YYYY-MM-DD HH:MM:SS'."""
    if v is None:
        return None
    dt = datetime.fromisoformat(str(v).replace("Z", ""))
    return dt.replace(tzinfo=timezone.utc).isoformat().replace("+00:00", "Z")


exercises = []
for r in rows("SELECT * FROM exercises"):
    files = json.loads(r.get("image_files") or "[]")
    exercises.append({
        "id": r["id"], "name": r["name"], "category": r["category"].lower(), "description": r["description"],
        "image_files": files, "image_source": r.get("image_source"), "created_at": ts(r["created_at"]),
    })

sets = [{**r, "created_at": ts(r["created_at"]), "updated_at": ts(r["updated_at"])} for r in rows("SELECT * FROM sets")]
set_exercises = [{**r, "type": r["type"].lower()} for r in rows("SELECT * FROM set_exercises")]
logs = [{**r, "is_rest_day": bool(r["is_rest_day"]), "created_at": ts(r["created_at"])} for r in rows("SELECT * FROM workout_logs")]
log_sets = [{**r, "completed_at": ts(r["completed_at"])} for r in rows("SELECT * FROM workout_log_sets")]
try:
    activities = [{**r, "category": r["category"].lower(), "created_at": ts(r["created_at"])} for r in rows("SELECT * FROM activities")]
except sqlite3.OperationalError:
    activities = []

used = {f for e in exercises for f in e["image_files"]}
media = {}
media_dir = os.path.join(data_dir, "media")
for name in sorted(used):
    path = os.path.join(media_dir, name)
    if MEDIA_RE.match(name) and os.path.isfile(path):
        with open(path, "rb") as f:
            media[name] = base64.b64encode(f.read()).decode()

backup = {
    "format": FORMAT, "version": VERSION, "exported_at": datetime.now(timezone.utc).isoformat(),
    "exercises": exercises, "sets": sets, "set_exercises": set_exercises,
    "workout_logs": logs, "workout_log_sets": log_sets, "activities": activities, "media": media,
}
with open(out_file, "w") as f:
    json.dump(backup, f, ensure_ascii=False)

missing = sorted(used - set(media))
print(f"Wrote {out_file} ({os.path.getsize(out_file) / 1e6:.1f} MB): {len(exercises)} exercises, {len(sets)} sets, "
      f"{len(logs)} days, {len(log_sets)} completed sets, {len(activities)} activities, {len(media)} pictures")
if missing:
    print("Pictures listed but not found:", ", ".join(missing))
