#!/bin/bash
# Quick start script for the backend server

cd "$(dirname "$0")/backend"

echo "🚀 Starting Lyzr Enterprise Search Backend..."
echo "📍 Location: $(pwd)"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  Warning: .env file not found!"
    echo "   Please create backend/.env with:"
    echo "   - MONGODB_URI"
    echo "   - MONGODB_DB_NAME=lyzr-enterprise"
    echo "   - NANGO_SECRET_KEY"
    echo "   - NANGO_BASE_URL"
    echo ""
fi

# Check if port 8000 is in use
if lsof -ti:8000 > /dev/null 2>&1; then
    echo "⚠️  Port 8000 is already in use. Killing existing process..."
    lsof -ti:8000 | xargs kill -9 2>/dev/null
    sleep 1
fi

# Start the server
echo "✅ Starting FastAPI server on http://localhost:8000"
echo ""
python3 main.py

