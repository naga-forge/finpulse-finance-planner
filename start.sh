#!/usr/bin/env zsh
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  source "$ROOT_DIR/.env"
  set +a
fi
export PATH="/opt/homebrew/bin:/Users/nagakarthikreddy/.nvm/versions/node/v24.21.0/bin:$PATH"
export JAVA_HOME="/Library/Java/JavaVirtualMachines/jdk-25.jdk/Contents/Home"

cleanup() {
  echo "\nShutting down FinPulse..."
  [ -n "$BACK_PID" ] && kill "$BACK_PID" 2>/dev/null || true
  [ -n "$FRONT_PID" ] && kill "$FRONT_PID" 2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

echo "Starting FinPulse Backend (Spring Boot on :8080)..."
(cd "$ROOT_DIR/backend" && mvn spring-boot:run) > "$ROOT_DIR/backend.log" 2>&1 &
BACK_PID=$!

echo "Waiting for backend to be ready..."
for i in {1..45}; do
  if curl -s http://localhost:8080/api-docs >/dev/null 2>&1; then
    echo "Backend is ready!"
    break
  fi
  sleep 2
done

echo "Starting FinPulse Frontend (Vite on :5173)..."
(cd "$ROOT_DIR/frontend" && npm run dev) &
FRONT_PID=$!

sleep 2
open http://localhost:5173 2>/dev/null || true

echo ""
echo "FinPulse is running!"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:8080"
echo "  Swagger:  http://localhost:8080/swagger-ui.html"
echo "  Logs:     $ROOT_DIR/backend.log"
echo "Press Ctrl+C to stop both servers."

wait
