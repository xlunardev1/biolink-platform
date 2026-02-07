#!/bin/bash

# ============================================
# LinkHub Auto-Deployment Script
# Custom for: xlunardev1
# Server IP: 38.54.87.28
# ============================================

set -e  # Exit on any error

echo "╔════════════════════════════════════════╗"
echo "║   🚀 LinkHub Auto-Deployment           ║"
echo "║   User: xlunardev1                     ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
GITHUB_REPO="xlunardev1/biolink-platform"
APP_DIR="/var/www/biolink"
APP_PORT=3001

echo -e "${YELLOW}📋 Configuration:${NC}"
echo "   GitHub Repo: https://github.com/$GITHUB_REPO"
echo "   Install Directory: $APP_DIR"
echo "   App Port: $APP_PORT"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}❌ Please run as root (use sudo)${NC}"
    exit 1
fi

echo -e "${GREEN}✓${NC} Running as root"

# Step 1: Update system
echo ""
echo -e "${YELLOW}📦 Step 1/12: Updating system...${NC}"
apt update -qq
apt upgrade -y -qq
echo -e "${GREEN}✓${NC} System updated"

# Step 2: Install Node.js
echo ""
echo -e "${YELLOW}📦 Step 2/12: Installing Node.js 20...${NC}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt install -y nodejs
    echo -e "${GREEN}✓${NC} Node.js installed: $(node --version)"
else
    echo -e "${GREEN}✓${NC} Node.js already installed: $(node --version)"
fi

# Step 3: Install Git
echo ""
echo -e "${YELLOW}📦 Step 3/12: Installing Git...${NC}"
if ! command -v git &> /dev/null; then
    apt install -y git
    echo -e "${GREEN}✓${NC} Git installed"
else
    echo -e "${GREEN}✓${NC} Git already installed"
fi

# Step 4: Install PM2
echo ""
echo -e "${YELLOW}📦 Step 4/12: Installing PM2...${NC}"
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
    echo -e "${GREEN}✓${NC} PM2 installed"
else
    echo -e "${GREEN}✓${NC} PM2 already installed"
fi

# Step 5: Clone repository
echo ""
echo -e "${YELLOW}📥 Step 5/12: Cloning repository from GitHub...${NC}"
if [ -d "$APP_DIR" ]; then
    echo -e "${YELLOW}⚠${NC}  Directory exists, pulling latest changes..."
    cd $APP_DIR
    git pull
else
    git clone https://github.com/$GITHUB_REPO.git $APP_DIR
    echo -e "${GREEN}✓${NC} Repository cloned"
fi

# Step 6: Install dependencies
echo ""
echo -e "${YELLOW}📦 Step 6/12: Installing NPM dependencies...${NC}"
cd $APP_DIR/server
npm install --production
echo -e "${GREEN}✓${NC} Dependencies installed"

# Step 7: Initialize database
echo ""
echo -e "${YELLOW}🗄️  Step 7/12: Initializing SQLite database...${NC}"
if [ ! -f "$APP_DIR/server/database/biolink.db" ]; then
    npm run init-db
    echo -e "${GREEN}✓${NC} Database initialized"
else
    echo -e "${YELLOW}⚠${NC}  Database already exists, skipping..."
fi

# Step 8: Configure environment
echo ""
echo -e "${YELLOW}⚙️  Step 8/12: Configuring environment variables...${NC}"
if [ ! -f "$APP_DIR/server/.env" ]; then
    cat > $APP_DIR/server/.env << EOF
PORT=$APP_PORT
JWT_SECRET=$(openssl rand -base64 32)
DB_PATH=./database/biolink.db
UPLOAD_PATH=./uploads
NODE_ENV=production
EOF
    echo -e "${GREEN}✓${NC} Environment configured"
else
    echo -e "${YELLOW}⚠${NC}  .env already exists, skipping..."
fi

# Step 9: Setup PM2
echo ""
echo -e "${YELLOW}🔄 Step 9/12: Starting application with PM2...${NC}"
cd $APP_DIR/server

# Stop existing instance
pm2 delete biolink 2>/dev/null || true

# Start new instance
pm2 start server.js --name biolink --env production

# Save PM2 configuration
pm2 save

# Setup auto-start on reboot
env PATH=$PATH:/usr/bin pm2 startup systemd -u root --hp /root

echo -e "${GREEN}✓${NC} Application started with PM2"

# Step 10: Install and configure Nginx
echo ""
echo -e "${YELLOW}🌐 Step 10/12: Setting up Nginx reverse proxy...${NC}"
if ! command -v nginx &> /dev/null; then
    apt install -y nginx
    echo -e "${GREEN}✓${NC} Nginx installed"
fi

# Create Nginx configuration
cat > /etc/nginx/sites-available/biolink << 'EOF'
server {
    listen 80;
    server_name _;

    client_max_body_size 10M;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /uploads {
        alias /var/www/biolink/server/uploads;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Enable site
ln -sf /etc/nginx/sites-available/biolink /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test and restart Nginx
nginx -t
systemctl restart nginx
systemctl enable nginx

echo -e "${GREEN}✓${NC} Nginx configured and running"

# Step 11: Configure firewall
echo ""
echo -e "${YELLOW}🔥 Step 11/12: Configuring UFW firewall...${NC}"
ufw --force enable
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
echo -e "${GREEN}✓${NC} Firewall configured"

# Step 12: Create update script
echo ""
echo -e "${YELLOW}📝 Step 12/12: Creating update script...${NC}"
cat > /usr/local/bin/update-biolink << 'UPDATEEOF'
#!/bin/bash
echo "🔄 Updating LinkHub from GitHub..."
cd /var/www/biolink
git pull
cd server
npm install --production
pm2 restart biolink
echo "✅ Update complete!"
pm2 logs biolink --lines 20
UPDATEEOF

chmod +x /usr/local/bin/update-biolink
echo -e "${GREEN}✓${NC} Update script created"

# Get server IP
SERVER_IP=$(curl -s ifconfig.me 2>/dev/null || echo "38.54.87.28")

# Final summary
echo ""
echo "╔════════════════════════════════════════╗"
echo "║   ✅ DEPLOYMENT SUCCESSFUL!            ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🎉 Your LinkHub platform is now LIVE!${NC}"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📍 Access your app:"
echo -e "   ${GREEN}http://$SERVER_IP${NC}"
echo ""
echo "📊 Manage your app:"
echo "   pm2 status          # Check status"
echo "   pm2 logs biolink    # View logs"
echo "   pm2 restart biolink # Restart app"
echo "   pm2 monit           # Monitor resources"
echo ""
echo "🔄 Update from GitHub:"
echo "   update-biolink"
echo ""
echo "📂 File locations:"
echo "   App:      $APP_DIR"
echo "   Database: $APP_DIR/server/database/biolink.db"
echo "   Logs:     ~/.pm2/logs/"
echo "   Nginx:    /etc/nginx/sites-available/biolink"
echo ""
echo "💡 Next steps:"
echo "   1. Open http://$SERVER_IP in your browser"
echo "   2. Create your first account"
echo "   3. Add your bio and links"
echo "   4. Share your profile!"
echo ""
echo "🌐 Optional: Setup custom domain & SSL"
echo "   1. Point domain A record to $SERVER_IP"
echo "   2. Update /etc/nginx/sites-available/biolink"
echo "   3. Run: certbot --nginx -d yourdomain.com"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo -e "${GREEN}Happy linking! 🚀${NC}"
echo ""
