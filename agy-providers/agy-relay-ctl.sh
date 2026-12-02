#!/bin/sh
# agy-relay-ctl.sh — Manage local AGY Multi-Provider Relay
set -e
HOME_DIR="${HOME:-/data/user/0/com.agy/files}"
USR_DIR="${USR:-$(dirname "$HOME_DIR")/usr}"
export PATH="$USR_DIR/bin:$PATH"
export LD_LIBRARY_PATH="$USR_DIR/lib:${LD_LIBRARY_PATH:-}"
PORT="${AGY_RELAY_PORT:-48156}"
PID_FILE="$HOME_DIR/.agy_relay.pid"
LOG_FILE="$HOME_DIR/.agy_relay.log"
SCRIPT="$HOME_DIR/.agy_providers_relay.js"

if [ ! -f "$SCRIPT" ] && [ -f "$(dirname "$0")/agy-relay.js" ]; then
  cp "$(dirname "$0")/agy-relay.js" "$SCRIPT"
fi

is_running() {
  if [ -f "$PID_FILE" ]; then
    pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      return 0
    fi
  fi
  return 1
}

start_relay() {
  if is_running; then
    echo "agy-relay already running (pid $(cat "$PID_FILE"))"
    return 0
  fi
  nohup node "$SCRIPT" >>"$LOG_FILE" 2>&1 &
  echo $! > "$PID_FILE"
  sleep 0.3
  if is_running; then
    echo "agy-relay started on 127.0.0.1:$PORT (pid $(cat "$PID_FILE"))"
  else
    echo "agy-relay failed to start; check $LOG_FILE" >&2
    return 1
  fi
}

stop_relay() {
  if is_running; then
    kill "$(cat "$PID_FILE")" 2>/dev/null || true
    rm -f "$PID_FILE"
    echo "agy-relay stopped"
  else
    echo "agy-relay not running"
  fi
}

case "${1:-status}" in
  start)   start_relay ;;
  stop)    stop_relay ;;
  restart) stop_relay; start_relay ;;
  status)
    if is_running; then
      echo "running (pid $(cat "$PID_FILE"))"
    else
      echo "stopped"
      exit 1
    fi
    ;;
  *)
    echo "Usage: $0 {start|stop|restart|status}"
    exit 2
    ;;
esac
