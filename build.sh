#!/bin/bash

# Build script for MCP servers

set -e

echo "🧹 Cleaning previous build..."
npm run clean

echo "📦 Installing dependencies..."
npm install

echo "🔨 Building TypeScript..."
npm run build

echo "✅ Build completed successfully!"
echo ""
echo "Available servers:"
echo "  - GitLab: node dist/servers/gitlab/index.js"
