#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# MAS Digital Converter v6 — Deploy Helper
# Jalankan di server production (Ubuntu + HestiaCP)
# ═══════════════════════════════════════════════════════════════════

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN} MAS Digital Converter v6 — Setup${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"

# ── STEP 1: PostgreSQL ─────────────────────────────────────
echo ""
echo -e "${YELLOW}[1/6] Install PostgreSQL...${NC}"

if command -v psql &>/dev/null; then
  echo "PostgreSQL already installed: $(psql --version)"
else
  sudo apt update -qq
  sudo apt install -y postgresql postgresql-contrib
  sudo systemctl start postgresql
  sudo systemctl enable postgresql
  echo "PostgreSQL installed."
fi

# ── STEP 2: Buat Database & User ───────────────────────────
echo ""
echo -e "${YELLOW}[2/6] Setup database...${NC}"

read -p "Database user [mas_converter]: " DB_USER
DB_USER=${DB_USER:-mas_converter}

read -sp "Database password: " DB_PASS
echo ""

read -p "Database name [mas_converter_db]: " DB_NAME
DB_NAME=${DB_NAME:-mas_converter_db}

sudo -u postgres psql -c "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1 && \
  echo "User '$DB_USER' already exists." || \
  sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';"

sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw $DB_NAME && \
  echo "Database '$DB_NAME' already exists." || \
  sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
echo "Database ready: $DB_NAME"

# ── STEP 3: Install Node.js (jika belum) ──────────────────
echo ""
echo -e "${YELLOW}[3/6] Check Node.js...${NC}"

if command -v node &>/dev/null; then
  echo "Node.js already installed: $(node --version)"
else
  echo "Installing Node.js 22 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt install -y nodejs
fi

# ── STEP 4: Install Bun (jika belum) ─────────────────────
echo ""
echo -e "${YELLOW}[4/6] Check Bun...${NC}"

if command -v bun &>/dev/null; then
  echo "Bun already installed: $(bun --version)"
else
  echo "Installing Bun..."
  curl -fsSL https://bun.sh/install | bash
  source ~/.bashrc
fi

# ── STEP 5: Update .env ────────────────────────────────────
echo ""
echo -e "${YELLOW}[5/6] Configure .env...${NC}"

read -p "App domain [tools.masconsulting.co.id]: " APP_DOMAIN
APP_DOMAIN=${APP_DOMAIN:-tools.masconsulting.co.id}

cat > .env << EOF
# ── Database (PostgreSQL) ──────────────────────────────
DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}?schema=public

# ── App ────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=https://${APP_DOMAIN}

# ── Midtrans ───────────────────────────────────────────
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false

# ── Email / SMTP ───────────────────────────────────────
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
EOF

echo ".env created (lengkapi Midtrans & SMTP sebelum production)"

# ── STEP 6: Build & Push Schema ────────────────────────────
echo ""
echo -e "${YELLOW}[6/6] Install dependencies & push schema...${NC}"

bun install
npx prisma generate
npx prisma db push

# Seed data
echo ""
read -p "Run seed data? (y/N): " RUN_SEED
if [[ "$RUN_SEED" =~ ^[Yy]$ ]]; then
  bun run prisma/seed.ts
  echo "Seed data inserted."
fi

echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN} Setup selesai!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo "Langkah selanjutnya:"
echo "  1. Lengkapi .env (Midtrans, SMTP)"
echo "  2. Build: bun run build"
echo "  3. Start: bun run start  (atau setup systemd)"
echo "  4. Setup Nginx reverse proxy → ${APP_DOMAIN}"
echo ""