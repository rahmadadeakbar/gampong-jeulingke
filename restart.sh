#!/bin/bash

# Default port is 3011, but can be overridden by the first argument
PORT=${1:-3011}

# Find and stop any process running on the specified port
echo "Checking for existing processes on port $PORT..."
PORT_PIDS=$(lsof -t -i tcp:$PORT)

if [ -n "$PORT_PIDS" ]; then
  echo "Found process(es) on port $PORT: $PORT_PIDS"
  echo "Stopping process(es)..."
  kill -9 $PORT_PIDS 2>/dev/null || true
else
  echo "No process running on port $PORT."
fi

# Clean up other next-related dev processes for that port to ensure a clean state
echo "Cleaning up Next.js dev processes for port $PORT..."
pkill -f "next dev --port $PORT" 2>/dev/null || true
pkill -f "next dev -p $PORT" 2>/dev/null || true
pkill -f "next-server" 2>/dev/null || true

# Wait 2 seconds for the port to be fully released
sleep 2

# Start the clean Next.js development server on the specified port in the background
echo "Starting Next.js dev server on port $PORT..."
npm run dev -- --port $PORT
#npm run dev -- --port $PORT &

echo "Restart script completed successfully. Server is running in the background on http://localhost:$PORT"

