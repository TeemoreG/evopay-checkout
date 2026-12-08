#!/bin/bash
set -e

REPO=/home/evopayaf/checkout-deploy
APP=/home/evopayaf/evopay-checkout

echo "==> [1/7] Fetching latest commit from GitHub..."
cd "$REPO"
git fetch origin main
git reset --hard origin/main
DEPLOYED_SHA=$(git rev-parse --short HEAD)
echo "    Deployed commit: $DEPLOYED_SHA"

echo "==> [2/7] Syncing Core Application Code (Deleting removed ghost files)..."
# rsync with --delete cleanly removes deleted files without touching .env or storage
rsync -av --delete "$REPO/app/"           "$APP/app/"
rsync -av --delete "$REPO/bootstrap/"     "$APP/bootstrap/"
rsync -av --delete "$REPO/config/"        "$APP/config/"
rsync -av --delete "$REPO/database/"      "$APP/database/"
rsync -av --delete "$REPO/resources/"     "$APP/resources/"
rsync -av --delete "$REPO/routes/"        "$APP/routes/"

# Copy single root files
cp "$REPO/artisan"          "$APP/"
cp "$REPO/composer.json"    "$APP/"
cp "$REPO/composer.lock"    "$APP/"

echo "==> [3/7] Syncing Public Assets (build, images, manifest, sw.js)..."
# Sync the entire public folder so images, manifest.json, sw.js, and build/ are always 100% in sync
rsync -av --exclude='.htaccess' "$REPO/public/" "$APP/public/"

echo "==> [4/7] Installing / Updating Composer Dependencies..."
cd "$APP"
# Installs new packages (like DomPDF) if composer.lock changed, optimized for production
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction --quiet

echo "==> [5/7] Running Database Migrations..."
# Safely executes any new migrations automatically
php artisan migrate --force

echo "==> [6/7] Optimizing Laravel Framework & Clearing Stale Cache..."
rm -f public/hot
php artisan optimize:clear > /dev/null
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Ensure storage directories have proper write permissions
chmod -R 775 storage bootstrap/cache

echo "==> [7/7] Deployment Complete!"
echo "Live at: https://checkout.evopay.africa (Commit: $DEPLOYED_SHA)"