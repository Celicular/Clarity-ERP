@echo off
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo [Clarity CRM] node_modules not found. Running npm install...
  call npm install
  if errorlevel 1 exit /b 1
)

if not exist ".env.local" if not exist ".env" (
  echo [Clarity CRM] Warning: neither .env.local nor .env was found.
)

echo [Clarity CRM] Running database migrations...
call npm run db:migrate
if errorlevel 1 (
  echo [Clarity CRM] Migration warning: check PostgreSQL connection before using the app.
)

echo [Clarity CRM] Launching WebSocket server and Next.js dev server in separate windows...
start "Clarity WS Server (Port 3001)" cmd /k "cd /d ""%~dp0"" && npm run ws"
start "Clarity Next.js Dev (Port 3000)" cmd /k "cd /d ""%~dp0"" && npx next dev --turbopack"

echo [Clarity CRM] Both windows started.
endlocal
