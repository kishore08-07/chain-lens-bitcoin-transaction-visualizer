#!/usr/bin/env bash
set -euo pipefail

###############################################################################
# setup.sh — Install project dependencies
#
# Add your install commands below (e.g., npm install, pip install, cargo build).
# This script is run once before grading to set up the environment.
###############################################################################

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Decompress block fixtures if not already present
for gz in fixtures/blocks/*.dat.gz; do
  dat="${gz%.gz}"
  if [[ ! -f "$dat" ]]; then
    echo "Decompressing $(basename "$gz")..."
    gunzip -k "$gz"
  fi
done

# Install and build web visualizer
echo "Installing web dependencies..."
cd "$SCRIPT_DIR/web"
npm install --legacy-peer-deps
echo "Building web frontend..."
npm run build

echo "Setup complete"
