"""The app's idea of "today".

Servers usually run on UTC, but days are logged in the owner's local time.
`APP_TZ` (default Asia/Bangkok) keeps streaks and stats on the same calendar
as the frontend, which logs the phone's local date.
"""

import os
from datetime import date, datetime
from zoneinfo import ZoneInfo

APP_TZ = ZoneInfo(os.getenv("APP_TZ", "Asia/Bangkok"))


def today() -> date:
    return datetime.now(APP_TZ).date()
