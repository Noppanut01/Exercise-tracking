#!/usr/bin/env bash
# Run Workout Logger on this Mac, always on, reachable from your phone over Tailscale.
#
#   deploy/home/workout-logger.sh install    # first time: copy app + data, build, start at login
#   deploy/home/workout-logger.sh update     # after merging into main: pull, build, restart
#   deploy/home/workout-logger.sh status     # are both services up?
#   deploy/home/workout-logger.sh logs       # last lines of both logs
#   deploy/home/workout-logger.sh uninstall  # stop and remove the services (keeps your data)
#
# Layout (outside the dev checkout, so `npm run dev` and this never touch each other):
#   ~/WorkoutLogger/app    a clone of this repo on `main` (pulled from the dev checkout)
#   ~/WorkoutLogger/data   workout.db + media/  <- your real data; back this folder up
#   ~/WorkoutLogger/logs   backend.log, frontend.log
#
# Both services listen on 127.0.0.1 only (backend 8100, frontend 3100).
# `tailscale serve --bg 3100` publishes the frontend over HTTPS to your tailnet only.
set -euo pipefail

ROOT="${WORKOUT_LOGGER_HOME:-$HOME/WorkoutLogger}"
APP="$ROOT/app"
DATA="$ROOT/data"
LOGS="$ROOT/logs"
SRC_REPO="$(cd "$(dirname "$0")/../.." && pwd)"
BACKEND_PORT=8100
FRONTEND_PORT=3100
APP_TZ="${APP_TZ:-Asia/Bangkok}"
AGENTS="$HOME/Library/LaunchAgents"
LABEL_BACKEND="com.workoutlogger.backend"
LABEL_FRONTEND="com.workoutlogger.frontend"
DOMAIN="gui/$(id -u)"

say() { printf '\n==> %s\n' "$*"; }

need() {
  command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1. $2" >&2; exit 1; }
}

build() {
  say "Backend: Python packages"
  if [ ! -x "$APP/backend/.venv/bin/python" ]; then
    python3 -m venv "$APP/backend/.venv"
  fi
  "$APP/backend/.venv/bin/python" -m pip install -q --upgrade pip
  "$APP/backend/.venv/bin/python" -m pip install -q -r "$APP/backend/requirements.txt"

  say "Frontend: npm ci + production build (a minute or two)"
  (cd "$APP/frontend" && npm ci --no-audit --no-fund --loglevel=error && npm run build >/dev/null)
  # The standalone server needs public/ and the static chunks next to it.
  rm -rf "$APP/frontend/.next/standalone/public" "$APP/frontend/.next/standalone/.next/static"
  cp -R "$APP/frontend/public" "$APP/frontend/.next/standalone/public"
  cp -R "$APP/frontend/.next/static" "$APP/frontend/.next/standalone/.next/static"
}

write_agents() {
  local node; node="$(command -v node)"
  mkdir -p "$AGENTS" "$LOGS"

  cat >"$AGENTS/$LABEL_BACKEND.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL_BACKEND</string>
  <key>WorkingDirectory</key><string>$APP/backend</string>
  <key>ProgramArguments</key><array>
    <string>$APP/backend/.venv/bin/python</string><string>-m</string><string>uvicorn</string>
    <string>app.main:app</string><string>--host</string><string>127.0.0.1</string>
    <string>--port</string><string>$BACKEND_PORT</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    <key>DATABASE_DIR</key><string>$DATA</string>
    <key>APP_TZ</key><string>$APP_TZ</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOGS/backend.log</string>
  <key>StandardErrorPath</key><string>$LOGS/backend.log</string>
</dict></plist>
EOF

  cat >"$AGENTS/$LABEL_FRONTEND.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL_FRONTEND</string>
  <key>WorkingDirectory</key><string>$APP/frontend/.next/standalone</string>
  <key>ProgramArguments</key><array>
    <string>$node</string><string>server.js</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    <key>PORT</key><string>$FRONTEND_PORT</string>
    <key>HOSTNAME</key><string>127.0.0.1</string>
    <key>BACKEND_URL</key><string>http://127.0.0.1:$BACKEND_PORT</string>
    <key>NODE_ENV</key><string>production</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOGS/frontend.log</string>
  <key>StandardErrorPath</key><string>$LOGS/frontend.log</string>
</dict></plist>
EOF
}

start_agents() {
  for label in "$LABEL_BACKEND" "$LABEL_FRONTEND"; do
    launchctl bootout "$DOMAIN/$label" 2>/dev/null || true
    # bootout returns before the job is gone; bootstrapping too early fails with "5: Input/output error".
    for _ in $(seq 1 20); do
      launchctl print "$DOMAIN/$label" >/dev/null 2>&1 || break
      sleep 0.5
    done
    for attempt in 1 2 3; do
      launchctl bootstrap "$DOMAIN" "$AGENTS/$label.plist" 2>/dev/null && break
      [ "$attempt" = 3 ] && { echo "Couldn't start $label. Try: $0 update" >&2; return 1; }
      sleep 1
    done
  done
}

wait_up() {
  say "Waiting for the app"
  for _ in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:$FRONTEND_PORT/healthz" >/dev/null 2>&1 &&
       curl -fsS "http://127.0.0.1:$FRONTEND_PORT/api/health" >/dev/null 2>&1; then
      echo "Up: http://127.0.0.1:$FRONTEND_PORT"
      return 0
    fi
    sleep 1
  done
  echo "Not answering yet. See: $0 logs" >&2
  return 1
}

cmd_install() {
  need git "Install Xcode Command Line Tools."
  need python3 "Install Python 3.11+."
  need node "Install Node 20+."
  need npm "Install Node 20+."
  mkdir -p "$ROOT" "$LOGS"

  if [ ! -d "$APP/.git" ]; then
    say "Cloning main from $SRC_REPO"
    git clone --quiet --branch main "$SRC_REPO" "$APP"
  else
    git -C "$APP" pull --ff-only --quiet
  fi

  if [ ! -d "$DATA" ]; then
    mkdir -p "$DATA"
    if [ -f "$SRC_REPO/data/workout.db" ]; then
      say "Copying your current data from $SRC_REPO/data (one time)"
      cp "$SRC_REPO/data/workout.db" "$DATA/"
      [ -d "$SRC_REPO/data/media" ] && cp -R "$SRC_REPO/data/media" "$DATA/"
    fi
  else
    say "Keeping existing data in $DATA"
  fi

  build
  write_agents
  start_agents
  wait_up
  cat <<EOF

Done. Workout Logger now starts by itself when you log in.
Next, publish it to your phone (once):  tailscale serve --bg $FRONTEND_PORT
EOF
}

cmd_update() {
  [ -d "$APP/.git" ] || { echo "Not installed. Run: $0 install" >&2; exit 1; }
  say "Pulling main"
  git -C "$APP" pull --ff-only
  build
  write_agents   # picks up a new node path after an nvm upgrade
  start_agents
  wait_up
}

cmd_status() {
  for label in "$LABEL_BACKEND" "$LABEL_FRONTEND"; do
    if launchctl print "$DOMAIN/$label" >/dev/null 2>&1; then
      state="$(launchctl print "$DOMAIN/$label" | awk -F'= ' '/^\tstate/{print $2; exit}')"
      echo "$label: ${state:-loaded}"
    else
      echo "$label: not installed"
    fi
  done
  curl -fsS "http://127.0.0.1:$FRONTEND_PORT/api/health" >/dev/null 2>&1 && echo "app: answering on 127.0.0.1:$FRONTEND_PORT" || echo "app: not answering"
  [ -d "$APP/.git" ] && echo "version: $(git -C "$APP" log --oneline -1)"
}

cmd_logs() {
  tail -n 30 "$LOGS/backend.log" "$LOGS/frontend.log" 2>/dev/null || echo "No logs yet."
}

cmd_uninstall() {
  for label in "$LABEL_BACKEND" "$LABEL_FRONTEND"; do
    launchctl bootout "$DOMAIN/$label" 2>/dev/null || true
    rm -f "$AGENTS/$label.plist"
  done
  echo "Services stopped and removed. Your data is still in $DATA; the app copy is in $APP."
}

case "${1:-}" in
  install) cmd_install ;;
  update) cmd_update ;;
  status) cmd_status ;;
  logs) cmd_logs ;;
  uninstall) cmd_uninstall ;;
  *) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
