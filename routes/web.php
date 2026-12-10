<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\GatewayController;
use App\Http\Controllers\HostedCheckoutController;
use App\Http\Controllers\MerchantPortalController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\ShopAdminController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// ============================================================================
// Evopay Payment Provider Public Pages
// ============================================================================
Route::get('/', [GatewayController::class, 'home'])->name('home');
Route::post('/request-access', [GatewayController::class, 'requestAccess'])
    ->middleware('throttle:public-api')
    ->name('request-access');
Route::get('/developers', fn () => Inertia::render('Gateway/Developers'))->name('developers');
Route::get('/pricing', fn () => Inertia::render('Gateway/Pricing'))->name('pricing');

Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login')
    ->name('login.attempt');
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

// ============================================================================
// Authenticated Web Push & Live Notification Polling
// ============================================================================
Route::middleware('auth')->group(function () {
    Route::post('/push/subscribe', [PushSubscriptionController::class, 'subscribe'])->name('push.subscribe');
    Route::post('/push/unsubscribe', [PushSubscriptionController::class, 'unsubscribe'])->name('push.unsubscribe');
    Route::get('/notifications/poll', [PushSubscriptionController::class, 'poll'])->name('notifications.poll');
});

// ============================================================================
// Evopay Hosted Checkout Gateway (/c/{token})
// ============================================================================
Route::prefix('c/{token}')->name('gateway.')->group(function () {
    Route::get('/', [HostedCheckoutController::class, 'show'])->name('show');
    Route::get('/mpesa', [HostedCheckoutController::class, 'mpesaShow'])->name('mpesa');
    Route::post('/mpesa/stk-push', [HostedCheckoutController::class, 'mpesaStkPush'])
        ->middleware('throttle:payment-init')
        ->name('mpesa.push');
    Route::get('/airtel', [HostedCheckoutController::class, 'airtelShow'])->name('airtel');
    Route::post('/airtel/push', [HostedCheckoutController::class, 'airtelPush'])
        ->middleware('throttle:payment-init')
        ->name('airtel.push');
    Route::get('/status', [HostedCheckoutController::class, 'checkStatus'])
        ->middleware('throttle:status-poll')
        ->name('status');

    Route::post('/mpgs/init', [HostedCheckoutController::class, 'mpgsInit'])
        ->middleware('throttle:payment-init')
        ->name('mpgs.init');
    Route::get('/mpgs/pay', [HostedCheckoutController::class, 'mpgsPay'])->name('mpgs.pay');
    Route::get('/mpgs/callback', [HostedCheckoutController::class, 'mpgsCallback'])->name('mpgs.callback');
    Route::get('/mpgs/cancel', [HostedCheckoutController::class, 'mpgsCancel'])->name('mpgs.cancel');
    Route::get('/success', [HostedCheckoutController::class, 'success'])->name('success');
});

Route::post('/api/mpesa/callback', [HostedCheckoutController::class, 'mpesaCallback']);

// ============================================================================
// Universal Merchant Portal (Protected · APK Installable)
// ============================================================================
Route::prefix('merchant')->middleware(['auth', 'role:merchant'])->name('merchant.')->group(function () {
    Route::get('/', [MerchantPortalController::class, 'dashboard'])->name('dashboard');
    Route::get('/developers', [MerchantPortalController::class, 'developers'])->name('developers');
    Route::post('/payment-links', [MerchantPortalController::class, 'createPaymentLink'])->name('payment-links.create');
    Route::put('/payment-links/{session}', [MerchantPortalController::class, 'updatePaymentLink'])->name('payment-links.update');
    Route::delete('/payment-links/{session}', [MerchantPortalController::class, 'destroyPaymentLink'])->name('payment-links.destroy');
    Route::post('/settings', [MerchantPortalController::class, 'updateSettings'])->name('settings.update');
    Route::post('/api-keys', [MerchantPortalController::class, 'createApiKey'])->name('api-keys.create');
    Route::delete('/api-keys/{apiKey}', [MerchantPortalController::class, 'revokeApiKey'])->name('api-keys.revoke');
    Route::post('/webhook-secret', [MerchantPortalController::class, 'rotateWebhookSecret'])->name('webhook-secret.rotate');
    Route::post('/webhooks/{delivery}/retry', [MerchantPortalController::class, 'retryWebhook'])->name('webhooks.retry');
    Route::post('/withdraw', [MerchantPortalController::class, 'withdraw'])->name('withdraw');
    Route::post('/sessions/{session}/refund', [MerchantPortalController::class, 'refund'])->name('refund');
    Route::get('/links', [MerchantPortalController::class, 'links'])->name('links');
    Route::get('/payouts', [MerchantPortalController::class, 'payouts'])->name('payouts');
    Route::get('/profile', [MerchantPortalController::class, 'profile'])->name('profile');
    Route::post('/profile', [MerchantPortalController::class, 'updateProfile'])->name('profile.update');
    Route::post('/notifications/{notification}/read', [MerchantPortalController::class, 'markNotificationRead'])->name('notifications.read');
    Route::post('/payout-methods', [MerchantPortalController::class, 'updatePayoutMethods'])->name('payout-methods.update');
    Route::post('/notifications/read-all', [MerchantPortalController::class, 'markAllNotificationsRead'])->name('notifications.read-all');
});

// ============================================================================
// Evopay Platform Gateway Admin (Protected · Gateway Only)
// ============================================================================
Route::prefix('admin')->middleware(['auth', 'role:admin'])->name('admin.')->group(function () {
    Route::get('/', [AdminController::class, 'merchants'])->name('index');
    Route::get('/merchants', [AdminController::class, 'merchants'])->name('merchants');
    Route::post('/merchants', [AdminController::class, 'storeMerchant'])->name('merchants.store');
    Route::post('/merchants/{merchant}/login', [AdminController::class, 'createMerchantLogin'])->name('merchants.login');
    Route::post('/merchants/{merchant}/toggle', [AdminController::class, 'toggleMerchantStatus'])->name('merchants.toggle');
    Route::get('/transactions', [AdminController::class, 'transactions'])->name('transactions');

    Route::post('/notifications/{notification}/read', [AdminController::class, 'markNotificationRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [AdminController::class, 'markAllNotificationsRead'])->name('notifications.read-all');
});

// ============================================================================
// Nyumba Cement Shop Admin (Protected · Separate Credentials · Responsive Web)
// ============================================================================
Route::prefix('shop-admin')->middleware(['auth', 'role:shop_admin'])->name('shop-admin.')->group(function () {
    Route::get('/', [ShopAdminController::class, 'orders'])->name('index');
    Route::get('/orders', [ShopAdminController::class, 'orders'])->name('orders');
    Route::get('/schedule', [ShopAdminController::class, 'schedule'])->name('schedule');
    Route::post('/orders/{order}/status', [ShopAdminController::class, 'updateOrderStatus'])->name('orders.status');
    Route::post('/orders/{order}/schedule', [ShopAdminController::class, 'updateOrderSchedule'])->name('orders.schedule');

    Route::get('/catalog', [ShopAdminController::class, 'index'])->name('catalog');
    Route::post('/products', [ShopAdminController::class, 'storeProduct'])->name('products.store');
    Route::put('/products/{product}', [ShopAdminController::class, 'updateProduct'])->name('products.update');
    Route::delete('/products/{product}', [ShopAdminController::class, 'destroyProduct'])->name('products.destroy');

    Route::get('/settings', [ShopAdminController::class, 'settings'])->name('settings');
    Route::post('/settings', [ShopAdminController::class, 'updateSettings'])->name('settings.update');
    Route::post('/pickup-locations', [ShopAdminController::class, 'storePickupLocation'])->name('pickup-locations.store');
    Route::put('/pickup-locations/{pickupLocation}', [ShopAdminController::class, 'updatePickupLocation'])->name('pickup-locations.update');
    Route::delete('/pickup-locations/{pickupLocation}', [ShopAdminController::class, 'destroyPickupLocation'])->name('pickup-locations.destroy');

    Route::post('/notifications/{notification}/read', [ShopAdminController::class, 'markNotificationRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [ShopAdminController::class, 'markAllNotificationsRead'])->name('notifications.read-all');
});

// ============================================================================
// Nyumba Shop Public Storefront & PWA Helpers
// ============================================================================
Route::get('/shop', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('product.show');
Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
Route::post('/checkout/process', [CheckoutController::class, 'process'])->middleware('throttle:public-api')->name('checkout.process');
Route::get('/checkout/return', [CheckoutController::class, 'gatewayReturn'])->name('checkout.return');
Route::get('/checkout/cancel', [CheckoutController::class, 'gatewayCancel'])->name('checkout.cancel');
Route::get('/checkout/success', [CheckoutController::class, 'success'])->name('checkout.success');
Route::post('/api/shop/webhook', [CheckoutController::class, 'shopWebhook'])->name('shop.evopay.webhook');

// Public Official Receipt Pass & Customer Reschedule
Route::get('/receipts/{order:order_number}', [CheckoutController::class, 'showReceipt'])->name('shop.receipt.show');
Route::post('/receipts/{order:order_number}/reschedule', [CheckoutController::class, 'requestReschedule'])
    ->middleware('throttle:public-api')
    ->name('shop.receipt.reschedule');

// Serve PWA assets directly bypassing framework logic
Route::get('/manifest.json', function () {
    return response(file_get_contents(public_path('manifest.json')), 200, [
        'Content-Type' => 'application/manifest+json',
    ]);
});

Route::get('/manifest.webmanifest', function () {
    return response(file_get_contents(public_path('manifest.json')), 200, [
        'Content-Type' => 'application/manifest+json',
    ]);
});

Route::get('/sw.js', function () {
    return response(file_get_contents(public_path('sw.js')), 200, [
        'Content-Type' => 'application/javascript',
        'Service-Worker-Allowed' => '/',
    ]);
});