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

echo "==> [2/7] Syncing Core Laravel Files (Clean replace, no ghost files)..."
rm -rf "$APP/app"       && cp -a "$REPO/app"       "$APP/app"
rm -rf "$APP/config"    && cp -a "$REPO/config"    "$APP/config"
rm -rf "$APP/database"  && cp -a "$REPO/database"  "$APP/database"
rm -rf "$APP/resources" && cp -a "$REPO/resources" "$APP/resources"
rm -rf "$APP/routes"    && cp -a "$REPO/routes"    "$APP/routes"

cp -f "$REPO/bootstrap/app.php"       "$APP/bootstrap/app.php"
cp -f "$REPO/bootstrap/providers.php" "$APP/bootstrap/providers.php"
cp -f "$REPO/artisan"                 "$APP/artisan"
cp -f "$REPO/composer.json"           "$APP/composer.json"
cp -f "$REPO/composer.lock"           "$APP/composer.lock"

echo "==> [3/7] Syncing Public Assets Safely..."
mkdir -p "$APP/public/images"
# Clean stale Vite build hashes
rm -rf "$APP/public/build" && cp -a "$REPO/public/build" "$APP/public/build"
# Copy images, manifest, and sw.js WITHOUT deleting any existing cPanel files
cp -a "$REPO/public/images/." "$APP/public/images/"
[ -f "$REPO/public/manifest.json" ]        && cp -f "$REPO/public/manifest.json"        "$APP/public/manifest.json"
[ -f "$REPO/public/manifest.webmanifest" ] && cp -f "$REPO/public/manifest.webmanifest" "$APP/public/manifest.webmanifest"
[ -f "$REPO/public/sw.js" ]                && cp -f "$REPO/public/sw.js"                "$APP/public/sw.js"

echo "==> [4/7] Installing Composer Dependencies..."
cd "$APP"
if command -v composer >/dev/null 2>&1; then
    composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
elif [ -f "$HOME/bin/composer" ]; then
    php "$HOME/bin/composer" install --no-dev --prefer-dist --optimize-autoloader --no-interaction
else
    echo "    (composer not installed, skipping)"
fi

echo "==> [5/7] Running Database Migrations..."
php artisan migrate --force

echo "==> [6/7] Clearing & Rebuilding Laravel Caches..."
rm -f public/hot
php artisan optimize:clear > /dev/null
php artisan config:cache
php artisan route:cache
php artisan view:cache

echo "==> [7/7] Ensuring Storage Permissions..."
chmod -R 775 storage bootstrap/cache

echo "Deployment complete! Commit $DEPLOYED_SHA is live at: https://checkout.evopay.africa"