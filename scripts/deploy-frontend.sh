#!/bin/bash
# Build and deploy the frontend to GitHub Pages.
# Run from the project root: bash scripts/deploy-frontend.sh
#
# "npm run deploy" first runs predeploy: backend URL check, lint, tests and build.

set -e

cd "$(dirname "$0")/../frontend"
npm ci
npm run deploy

echo "Done. https://getshortlisted.me updates in 1-2 minutes."
