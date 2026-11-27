#!/bin/sh
set -e

echo "[clarity-crm-app] Checking PostgreSQL readiness..."
node -e '
const net = require("net");
const raw = process.env.DATABASE_URL || "";
const u = new URL(raw);
const host = u.hostname || "clarity-postgres";
const port = Number(u.port || 5432);
let attempts = 0;
function tryConnect() {
  attempts++;
  const sock = net.createConnection({ host, port });
  sock.once("connect", () => { sock.end(); process.exit(0); });
  sock.once("error", () => {
    sock.destroy();
    if (attempts >= 30) {
      console.error("[clarity-crm-app] PostgreSQL did not become ready in time.");
      process.exit(1);
    }
    setTimeout(tryConnect, 2000);
  });
}
tryConnect();
'

if [ "${AUTO_MIGRATE:-true}" = "true" ]; then
  echo "[clarity-crm-app] Running database migrations..."
  node lib/migrate.js
fi

if [ "${AUTO_SEED:-false}" = "true" ]; then
  echo "[clarity-crm-app] Seeding initial database accounts..."
  node lib/seed.js
fi

echo "[clarity-crm-app] Starting Clarity CRM server..."
exec node server.js
