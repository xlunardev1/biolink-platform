#!/bin/bash

# LinkHub Quick Start Script
# This script will set up everything automatically

echo "╔════════════════════════════════════════╗"
echo "║   🚀 LinkHub Setup Script              ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null
then
    echo "❌ Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"
echo ""

# Navigate to server directory
cd server || exit

echo "📦 Installing dependencies..."
npm install

echo ""
echo "🗄️ Initializing database..."
npm run init-db

echo ""
echo "╔════════════════════════════════════════╗"
echo "║   ✅ Setup Complete!                   ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "🚀 To start the server:"
echo "   cd server"
echo "   npm start"
echo ""
echo "🌐 Then open client/index.html in your browser"
echo ""
echo "📚 Read README.md for full documentation"
echo ""
