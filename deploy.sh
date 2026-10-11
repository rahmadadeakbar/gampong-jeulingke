#!/bin/bash

# ─────────────────────────────────────────────
#  deploy.sh — Direct deploy to Vercel production
#  Project  : project_app
#  Account  : aazni (team: thexplor3r-4053)
# ─────────────────────────────────────────────

set -e  # exit immediately on error

# ── Colors ────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# ── Helpers ───────────────────────────────────
info()    { echo -e "${CYAN}[INFO]${NC}  $1"; }
success() { echo -e "${GREEN}[OK]${NC}    $1"; }
warn()    { echo -e "${YELLOW}[WARN]${NC}  $1"; }
error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# ─────────────────────────────────────────────
echo -e "\n${BOLD}🚀  Vercel Production Deploy — project_app${NC}"
echo -e "────────────────────────────────────────────\n"

# 1. Check npx CLI
info "Checking npx availability..."
if ! command -v npx > /dev/null 2>&1; then
  error "npx not found. Please install Node.js/npm."
fi
success "Vercel CLI available via npx: $(npx vercel --version 2>&1 | head -1)"

# 2. Check login
info "Checking Vercel login status..."
WHOAMI=$(npx vercel whoami 2>&1)
if echo "$WHOAMI" | grep -q "Error\|not logged"; then
  error "Not logged in to Vercel. Run: vercel login"
fi
success "Logged in as: $(echo "$WHOAMI" | grep 'Logged in' | sed 's/.*Logged in as //')"

# 3. Verify .vercel/project.json exists (project already linked)
info "Checking project link..."
if [ ! -f ".vercel/project.json" ]; then
  warn ".vercel/project.json not found. Running 'vercel link'..."
  npx vercel link --yes || error "Failed to link project. Run 'npx vercel link' manually."
else
  PROJECT_NAME=$(cat .vercel/project.json | grep '"projectName"' | sed 's/.*: *"\(.*\)".*/\1/')
  success "Project linked: ${BOLD}${PROJECT_NAME}${NC}"
fi

# 4. Optional: run build check locally first (skip with --no-build)
if [[ "$1" != "--no-build" ]]; then
  info "Running local build check (pass --no-build to skip)..."
  npm run build || error "Local build failed. Fix errors before deploying."
  success "Local build passed."
else
  warn "Skipping local build check (--no-build flag)."
fi

# 5. Deploy to production
echo ""
info "Deploying to Vercel PRODUCTION..."
echo -e "────────────────────────────────────────────"

npx vercel --prod --yes 2>&1 | tee /tmp/vercel_deploy_output.txt

DEPLOY_EXIT=${PIPESTATUS[0]}
echo -e "────────────────────────────────────────────"

if [ $DEPLOY_EXIT -ne 0 ]; then
  error "Deploy failed! Check output above."
fi

# 6. Extract and display deployment URL
DEPLOY_URL=$(grep -oE 'https://[a-zA-Z0-9._-]+\.vercel\.app' /tmp/vercel_deploy_output.txt | tail -1)

echo ""
echo -e "${GREEN}${BOLD}✅  Deploy successful!${NC}"
if [ -n "$DEPLOY_URL" ]; then
  echo -e "    URL: ${CYAN}${BOLD}${DEPLOY_URL}${NC}"
fi
echo ""
