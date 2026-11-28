# Workout Logger API. Build context: backend/
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATABASE_DIR=/data \
    APP_TZ=Asia/Bangkok \
    PORT=8000

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app

# Mount a persistent volume at /data, or every deploy starts with an empty database.
VOLUME ["/data"]
EXPOSE 8000

# "::" listens on IPv6 and IPv4, so Railway's private network can reach it.
CMD ["sh", "-c", "exec uvicorn app.main:app --host :: --port ${PORT}"]
