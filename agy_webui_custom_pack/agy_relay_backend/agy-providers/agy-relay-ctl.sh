#!/system/bin/sh
# Antigravity Local Relay Control Script (start | stop | status | ensure)

HOME_DIR="${HOME:-/data/user/0/com.agyru.t2/files}"
RELAY_JS="$HOME_DIR/agy-providers/agy-relay.js"
PID_FILE="$HOME_DIR/agy-providers/agy-relay.pid"
LOG_FILE="$HOME_DIR/logs/relay.log"
PORT="${AGY_RELAY_PORT:-48159}"
NODE_BIN="$HOME_DIR/runtime/bin/node"
PY_BIN="$HOME_DIR/usr/bin/python3"

[ -x "$NODE_BIN" ] || NODE_BIN="node"
[ -x "$PY_BIN" ] || PY_BIN="python3"

is_alive() {
  "$PY_BIN" - "$PORT" <<'PY' >/dev/null 2>&1
import sys, urllib.request
port = int(sys.argv[1])
with urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=1.2) as r:
    sys.exit(0 if r.status == 200 else 1)
PY
}

start_relay() {
  if is_alive; then
    echo "agy-relay already running on 127.0.0.1:$PORT"
    return 0
  fi
  mkdir -p "$(dirname "$LOG_FILE")"
  "$PY_BIN" - "$NODE_BIN" "$RELAY_JS" "$PID_FILE" "$LOG_FILE" <<'PY'
import os, sys, time
node_bin, relay_js, pid_file, log_file = sys.argv[1:5]

if os.path.exists(pid_file):
    try:
        old = int(open(pid_file).read().strip())
        os.kill(old, 15)
        time.sleep(0.2)
    except Exception:
        pass

pid = os.fork()
if pid > 0:
    sys.exit(0)
os.setsid()
pid2 = os.fork()
if pid2 > 0:
    sys.exit(0)

devnull = os.open("/dev/null", os.O_RDONLY)
os.dup2(devnull, 0)
os.close(devnull)
logfd = os.open(log_file, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
os.dup2(logfd, 1)
os.dup2(logfd, 2)
os.close(logfd)

with open(pid_file, "w") as f:
    f.write(str(os.getpid()))

os.execv(node_bin, [node_bin, relay_js])
PY
  i=0
  while [ "$i" -lt 20 ]; do
    if is_alive; then
      echo "agy-relay started on 127.0.0.1:$PORT (pid=$(cat "$PID_FILE" 2>/dev/null))"
      return 0
    fi
    sleep 0.1
    i=$((i + 1))
  done
  echo "agy-relay failed to become ready; check $LOG_FILE" >&2
  return 1
}

stop_relay() {
  if [ -f "$PID_FILE" ]; then
    pid=$(cat "$PID_FILE" 2>/dev/null)
    if [ -n "$pid" ]; then
      kill "$pid" 2>/dev/null || true
    fi
    rm -f "$PID_FILE"
  fi
  echo "agy-relay stopped"
}

case "${1:-ensure}" in
  start|ensure)
    start_relay
    ;;
  stop)
    stop_relay
    ;;
  restart)
    stop_relay
    start_relay
    ;;
  status)
    if is_alive; then
      echo "RUNNING 127.0.0.1:$PORT pid=$(cat "$PID_FILE" 2>/dev/null)"
    else
      echo "STOPPED"
      exit 1
    fi
    ;;
  *)
    echo "Usage: $0 {start|stop|restart|status|ensure}" >&2
    exit 2
    ;;
esac
