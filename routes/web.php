<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\GatewayController;
use App\Http\Controllers\HostedCheckoutController;
use App\Http\Controllers\MerchantPortalController;
use App\Http\Controllers\TransporterController;
use App\Http\Controllers\TransporterPortalController;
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

Route::post('/api/mpesa/callback', [CheckoutController::class, 'mpesaCallback']);

// ============================================================================
// Merchant Portal (Protected)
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
});

// ============================================================================
// Transporter Portal (Protected)
// ============================================================================
Route::prefix('transporter')->middleware(['auth', 'role:transporter'])->name('transporter.')->group(function () {
    Route::get('/', [TransporterPortalController::class, 'dashboard'])->name('dashboard');
    Route::post('/availability', [TransporterPortalController::class, 'toggleAvailability'])->name('availability');
    Route::post('/rates', [TransporterPortalController::class, 'updateRates'])->name('rates');
    Route::post('/profile', [TransporterPortalController::class, 'updateProfile'])->name('profile');
    Route::post('/orders/{order}/delivered', [TransporterPortalController::class, 'markOrderDelivered'])->name('orders.delivered');
});

// ============================================================================
// Platform Admin (Protected)
// ============================================================================
Route::prefix('admin')->middleware(['auth', 'role:admin'])->name('admin.')->group(function () {
    Route::get('/', [AdminController::class, 'merchants'])->name('index');
    Route::get('/merchants', [AdminController::class, 'merchants'])->name('merchants');
    Route::post('/merchants', [AdminController::class, 'storeMerchant'])->name('merchants.store');
    Route::post('/merchants/{merchant}/login', [AdminController::class, 'createMerchantLogin'])->name('merchants.login');
    Route::post('/merchants/{merchant}/toggle', [AdminController::class, 'toggleMerchantStatus'])->name('merchants.toggle');
    Route::get('/transactions', [AdminController::class, 'transactions'])->name('transactions');

    Route::get('/demo-shop', [AdminController::class, 'index'])->name('demo-shop');
    Route::get('/orders', [AdminController::class, 'orders'])->name('orders');
    Route::post('/orders/{order}/status', [AdminController::class, 'updateOrderStatus'])->name('orders.status');
    Route::get('/settings', [AdminController::class, 'settings'])->name('settings');
    Route::post('/settings', [AdminController::class, 'updateSettings'])->name('settings.update');
    Route::post('/products', [AdminController::class, 'storeProduct'])->name('products.store');
    Route::put('/products/{product}', [AdminController::class, 'updateProduct'])->name('products.update');
    Route::delete('/products/{product}', [AdminController::class, 'destroyProduct'])->name('products.destroy');

    Route::get('/transporters', [AdminController::class, 'transporters'])->name('transporters');
    Route::post('/transporters', [AdminController::class, 'storeTransporter'])->name('transporters.store');
    Route::put('/transporters/{transporter}', [AdminController::class, 'updateTransporter'])->name('transporters.update');
    Route::get('/transporters/{transporter}/id-document', [AdminController::class, 'viewTransporterIdDocument'])->name('transporters.id-document');
    Route::post('/transporters/{transporter}/login', [AdminController::class, 'createTransporterLogin'])->name('transporters.login');
    Route::post('/transporters/{transporter}/approve', [AdminController::class, 'approveTransporter'])->name('transporters.approve');
    Route::post('/transporters/{transporter}/toggle', [AdminController::class, 'toggleTransporterStatus'])->name('transporters.toggle');
    Route::delete('/transporters/{transporter}', [AdminController::class, 'destroyTransporter'])->name('transporters.destroy');
});

// ============================================================================
// Shop & PWA Helpers
// ============================================================================
Route::get('/shop', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('product.show');
Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
Route::post('/checkout/process', [CheckoutController::class, 'process'])->middleware('throttle:public-api')->name('checkout.process');
Route::post('/checkout/distance', [CheckoutController::class, 'getDistance'])->middleware('throttle:public-api')->name('checkout.distance');
Route::get('/checkout/return', [CheckoutController::class, 'gatewayReturn'])->name('checkout.return');
Route::get('/checkout/cancel', [CheckoutController::class, 'gatewayCancel'])->name('checkout.cancel');
Route::get('/checkout/success', [CheckoutController::class, 'success'])->name('checkout.success');
Route::post('/api/shop/webhook', [CheckoutController::class, 'shopWebhook'])->name('shop.evopay.webhook');
Route::get('/shop/transporters/register', [TransporterController::class, 'create'])->name('transporters.register');
Route::post('/shop/transporters/register', [TransporterController::class, 'store'])->middleware('throttle:public-api')->name('transporters.register.store');

// Serve PWA assets directly bypassing the Laravel framework logic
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