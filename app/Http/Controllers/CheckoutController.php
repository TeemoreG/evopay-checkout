<?php

namespace App\Http\Controllers;

use App\Jobs\DispatchMerchantWebhook;
use App\Mail\OrderConfirmationMail;
use App\Models\CheckoutSession;
use App\Models\Merchant;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Services\PricingService;
use App\Services\TiaraSmsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;

class CheckoutController extends Controller
{
    public function index()
    {
        $pickupLocations = config('services.evopay_shop.pickup_locations', [
            'athi_river' => [
                'id' => 'athi_river',
                'name' => 'Mombasa Cement Limited - Athi River Plant',
                'subtitle' => 'Cement manufacturer · Athi River Plant',
                'address' => 'Mombasa Cement Limited - Athi River Plant, Athi River',
            ],
            'mombasa_road' => [
                'id' => 'mombasa_road',
                'name' => 'Tuff and Steel - Mombasa Road',
                'subtitle' => 'Hardware & Steel · Mombasa Road, next to Imaara Mall',
                'address' => 'Tuffsteel Distribution Center, Mombasa Road, Nairobi',
            ],
        ]);

        return Inertia::render('Checkout/Index', [
            'pickup_locations' => array_values($pickupLocations),
        ]);
    }

    /**
     * Shop Checkout: Verifies item pricing/weights from DB, saves the order with selected
     * pickup location & scheduled collection date, and initiates the Evopay session.
     */
    public function process(Request $request, PricingService $pricing)
    {
        $data = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.productId' => 'required|integer|exists:products,id',
            'items.*.unitId' => 'required',
            'items.*.qty' => 'required|integer|min:1',
            'customer' => 'required|array',
            'customer.name' => 'required|string|max:255',
            'customer.phone' => 'required|string|max:20',
            'customer.email' => 'nullable|email|max:255',
            'delivery' => 'required|array',
            'delivery.pickup_location' => 'required|string|in:athi_river,mombasa_road',
            'delivery.pickup_date' => 'required|date|after_or_equal:today',
            'delivery.pickup_notes' => 'nullable|string|max:500',
        ], [
            'items.required' => 'Your cart is empty. Please add items before checking out.',
            'items.min' => 'Your cart is empty. Please add items before checking out.',
            'customer.name.required' => 'Please enter your full name.',
            'customer.phone.required' => 'Please enter your phone number.',
            'customer.email.email' => 'Please enter a valid email address.',
            'delivery.pickup_location.required' => 'Please choose a collection depot.',
            'delivery.pickup_date.required' => 'Please choose your scheduled collection date.',
            'delivery.pickup_date.after_or_equal' => 'Collection date must be today or a future date.',
        ]);

        $secretKey = config('services.evopay_shop.secret_key');
        if (!$secretKey) {
            return response()->json([
                'error' => 'Shop payment gateway is not configured (missing EVOPAY_SHOP_SECRET_KEY in .env).',
            ], 500);
        }

        // Recalculate subtotal and total weight strictly from DB
        $verifiedSubtotal = 0.0;
        $totalWeight = 0.0;
        $verifiedItems = [];

        foreach ($data['items'] as $item) {
            $product = Product::where('id', (int) $item['productId'])
                ->where('is_active', true)
                ->first();

            if (!$product) {
                return response()->json([
                    'error' => 'One of the products in your cart is no longer available.',
                ], 422);
            }

            $unitId = $item['unitId'];
            if (is_numeric($unitId)) {
                $unit = ProductUnit::where('id', (int) $unitId)
                    ->where('product_id', $product->id)
                    ->where('is_active', true)
                    ->first();
            } else {
                $unit = ProductUnit::where('product_id', $product->id)
                    ->where('is_active', true)
                    ->orderBy('id')
                    ->first();
            }

            if (!$unit) {
                return response()->json([
                    'error' => "Invalid unit selected for {$product->name}.",
                ], 422);
            }

            $qty = (int) $item['qty'];

            try {
                $calc = $pricing->calculate($unit, $qty);
            } catch (\InvalidArgumentException $e) {
                return response()->json(['error' => $e->getMessage()], 422);
            }

            if ($calc['requires_quote']) {
                return response()->json([
                    'error' => "{$product->name} ({$unit->label}) requires a custom quote.",
                ], 422);
            }

            $weight = (float) ($product->weight ?? 0);
            $verifiedSubtotal += (float) $calc['total'];
            $totalWeight += ($qty * $weight);

            $verifiedItems[] = [
                'productId' => $product->id,
                'productName' => $product->name,
                'image_url' => $product->image_url,
                'weight' => $weight,
                'unitId' => $unit->id,
                'unitLabel' => $unit->label,
                'qty' => $qty,
                'unitPrice' => (float) $calc['unit_price'],
                'lineTotal' => (float) $calc['total'],
            ];
        }

        // Resolve selected pickup location info from config
        $locations = config('services.evopay_shop.pickup_locations', []);
        $locKey = $data['delivery']['pickup_location'];
        $locInfo = $locations[$locKey] ?? [];

        $pickupName = $locInfo['name'] ?? ($locKey === 'athi_river'
            ? 'Mombasa Cement Limited - Athi River Plant'
            : 'Tuff and Steel - Mombasa Road');
        $pickupAddress = $locInfo['address'] ?? ($locKey === 'athi_river'
            ? 'Mombasa Cement Limited - Athi River Plant, Athi River'
            : 'Tuffsteel Distribution Center, Mombasa Road, Nairobi');

        $total = round($verifiedSubtotal, 2);

        // 1. Create Shop Order locally (Pickup only)
        $order = Order::create([
            'order_number' => 'ORD-' . strtoupper(Str::random(8)),
            'total_amount' => $total,
            'status' => 'pending',
            'payment_method' => 'evopay_gateway',
            'items' => $verifiedItems,
            'customer' => $data['customer'],
            'delivery' => [
                'method' => 'pickup',
                'fee' => 0.00,
                'pickup_location' => $locKey,
                'pickup_location_name' => $pickupName,
                'pickup_location_address' => $pickupAddress,
                'pickup_date' => $data['delivery']['pickup_date'],
                'pickup_notes' => $data['delivery']['pickup_notes'] ?? null,
                'total_weight_kg' => round($totalWeight, 2),
            ],
        ]);

        // 2. Call Evopay Payment Provider API (/api/v1/checkout/sessions)
        $gatewayUrl = rtrim((string) (config('services.evopay_shop.gateway_url') ?: url('/')), '/');

        try {
            $response = Http::withToken($secretKey)
                ->acceptJson()
                ->timeout(15)
                ->post("{$gatewayUrl}/api/v1/checkout/sessions", [
                    'amount' => $total,
                    'currency' => 'KES',
                    'merchant_reference' => $order->order_number,
                    'customer' => [
                        'name' => $data['customer']['name'],
                        'phone' => $data['customer']['phone'],
                        'email' => $data['customer']['email'] ?? null,
                    ],
                    'return_url' => route('checkout.return'),
                    'cancel_url' => route('checkout.cancel', ['order' => $order->order_number]),
                    'webhook_url' => route('shop.evopay.webhook'),
                    'metadata' => [
                        'source' => 'nyumba_cement_shop',
                        'fulfillment' => 'pickup',
                        'pickup_location' => $pickupName,
                        'pickup_date' => $data['delivery']['pickup_date'],
                    ],
                ]);

            if ($response->failed() || empty($response->json('data.checkout_url'))) {
                $errMsg = $response->json('message') ?? 'Could not connect to Evopay Payment Gateway.';
                $order->update([
                    'status' => 'failed',
                    'failure_reason' => substr((string) $errMsg, 0, 250),
                ]);

                return response()->json(['error' => $errMsg], 502);
            }

            // Store gateway session token on order
            $order->update([
                'mpesa_request_id' => $response->json('data.token'),
            ]);

            return response()->json([
                'status' => 'redirect',
                'url' => $response->json('data.checkout_url'),
                'order_number' => $order->order_number,
            ]);
        } catch (\Throwable $e) {
            Log::error("Shop -> Evopay API Error: " . $e->getMessage());
            $order->update([
                'status' => 'failed',
                'failure_reason' => substr($e->getMessage(), 0, 250),
            ]);

            return response()->json([
                'error' => 'Unable to reach Evopay Payment Gateway. Please try again.',
            ], 502);
        }
    }

    /**
     * Shop Return URL: Server-to-server verification against Evopay Gateway API
     */
    public function gatewayReturn(Request $request)
    {
        $token = $request->query('session_token');
        $reference = $request->query('reference');

        if (!$token || !$reference) {
            return redirect()->route('checkout.index', ['error' => 'Missing payment verification details.']);
        }

        $order = Order::where('order_number', $reference)->first();
        if (!$order) {
            return redirect()->route('checkout.index', ['error' => 'Order not found.']);
        }

        if ($order->status === 'paid') {
            return redirect()->route('checkout.success', ['order' => $order->order_number]);
        }

        $gatewayUrl = rtrim((string) (config('services.evopay_shop.gateway_url') ?: url('/')), '/');
        $secretKey = config('services.evopay_shop.secret_key');

        try {
            $res = Http::withToken($secretKey)
                ->acceptJson()
                ->timeout(15)
                ->get("{$gatewayUrl}/api/v1/checkout/sessions/{$token}");

            $data = $res->json('data');

            if ($res->successful() && ($data['status'] ?? null) === 'paid') {
                $this->finalizePaidOrder($order, $data);

                return redirect()->route('checkout.success', ['order' => $order->order_number]);
            }

            $reason = $data['failure_reason'] ?? 'Payment has not been confirmed yet.';
            return redirect()->route('checkout.index', ['error' => substr((string) $reason, 0, 250)]);
        } catch (\Throwable $e) {
            Log::error("Shop return verification error: " . $e->getMessage());
            return redirect()->route('checkout.index', ['error' => 'Could not verify payment status.']);
        }
    }

    /**
     * Shop Cancel URL: Cancel pending order cleanly.
     */
    public function gatewayCancel(Request $request)
    {
        $orderNumber = $request->query('order');
        if ($orderNumber) {
            $order = Order::where('order_number', $orderNumber)->first();
            if ($order && $order->status === 'pending') {
                $order->update([
                    'status' => 'cancelled',
                    'failure_reason' => 'Payment was cancelled by customer.',
                ]);
            }
        }

        return redirect()->route('checkout.index', ['error' => 'Payment was cancelled. You can try again.']);
    }

    /**
     * Shop Outbound Webhook Receiver (Evopay -> Shop)
     */
    public function shopWebhook(Request $request)
    {
        $webhookSecret = config('services.evopay_shop.webhook_secret');
        $signature = (string) $request->header('X-Evopay-Signature', '');
        $expected = $webhookSecret ? 'sha256=' . hash_hmac('sha256', $request->getContent(), $webhookSecret) : '';

        if (empty($webhookSecret) || !hash_equals($expected, $signature)) {
            Log::warning('Shop Webhook: Missing secret or invalid signature received.');
            return response()->json(['message' => 'Invalid signature'], 401);
        }

        $event = $request->input('event');
        $data = $request->input('data', []);
        $reference = $data['merchant_reference'] ?? null;

        if (!$reference) {
            return response()->json(['message' => 'Missing reference'], 400);
        }

        $order = Order::where('order_number', $reference)->first();
        if ($order && $order->status !== 'paid') {
            if ($event === 'payment.succeeded' && ($data['status'] ?? null) === 'paid') {
                $this->finalizePaidOrder($order, $data);
                Log::info("Shop Order {$order->order_number} marked PAID via Evopay webhook.");
            } elseif ($event === 'payment.failed') {
                $order->update([
                    'status' => 'failed',
                    'failure_reason' => substr((string) ($data['failure_reason'] ?? 'Payment failed.'), 0, 250),
                ]);
            }
        }

        return response()->json(['status' => 'ok']);
    }

    /**
     * Atomically mark an order as paid and trigger SMS + Email notifications once.
     */
    private function finalizePaidOrder(Order $order, array $data): void
    {
        $shouldNotify = false;

        DB::transaction(function () use ($order, $data, &$shouldNotify) {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->first();
            if (!$lockedOrder || $lockedOrder->status === 'paid') {
                return;
            }

            $lockedOrder->update([
                'status' => 'paid',
                'payment_method' => $data['payment_method'] ?? 'evopay',
                'mpesa_receipt' => $data['mpesa_receipt'] ?? null,
                'failure_reason' => null,
            ]);

            $shouldNotify = true;
        });

        if ($shouldNotify) {
            $fresh = $order->fresh();

            // 1. Send Customer Receipt SMS via Tiara Connect
            try {
                app(TiaraSmsService::class)->sendOrderReceipt($fresh);
            } catch (\Throwable $e) {
                Log::warning("Order SMS notification failed for {$fresh->order_number}: " . $e->getMessage());
            }

            // 2. Send Customer Order Confirmation Email
            if (!empty($fresh->customer['email'])) {
                try {
                    Mail::to($fresh->customer['email'])->send(new OrderConfirmationMail($fresh));
                } catch (\Throwable $e) {
                    Log::warning("Order Email notification failed for {$fresh->order_number}: " . $e->getMessage());
                }
            }
        }
    }

    // Official Public Printable Receipt
    public function showReceipt(Order $order)
    {
        $merchant = Merchant::where('slug', 'nyumba-cement')->first()
            ?? Merchant::first();

        return view('receipts.show', [
            'order' => $order,
            'merchant' => $merchant,
        ]);
    }

    // Order Receipt Success Page (Inertia)
    public function success(Request $request)
    {
        $orderNumber = $request->query('order');
        $order = $orderNumber ? Order::where('order_number', $orderNumber)->first() : null;

        return Inertia::render('Checkout/Success', [
            'order' => $order ? [
                'order_number' => $order->order_number,
                'total_amount' => (float) $order->total_amount,
                'status' => $order->status,
                'payment_method' => $order->payment_method,
                'mpesa_receipt' => $order->mpesa_receipt,
                'customer' => $order->customer,
                'delivery' => $order->delivery,
                'items' => $order->items,
                'created_at' => $order->created_at?->toIso8601String(),
            ] : null,
        ]);
    }

    // Safaricom Callback endpoint for Gateway CheckoutSessions
    public function mpesaCallback(Request $request)
    {
        Log::info('M-Pesa Callback Received:', $request->all());

        $callbackData = $request->input('Body.stkCallback');

        if (!$callbackData || empty($callbackData['CheckoutRequestID'])) {
            return response()->json(['ResultCode' => 1, 'ResultDesc' => 'Invalid payload']);
        }

        $checkoutRequestId = $callbackData['CheckoutRequestID'];
        $resultCode = (int) ($callbackData['ResultCode'] ?? 1);
        $resultDesc = $callbackData['ResultDesc'] ?? 'Payment failed.';

        $session = CheckoutSession::where('mpesa_request_id', $checkoutRequestId)->first();

        if ($session) {
            $items = $callbackData['CallbackMetadata']['Item'] ?? [];
            $receipt = collect($items)->firstWhere('Name', 'MpesaReceiptNumber')['Value'] ?? null;

            $dispatchedEvent = DB::transaction(function () use ($session, $resultCode, $resultDesc, $receipt) {
                $locked = CheckoutSession::where('id', $session->id)->lockForUpdate()->first();

                if (!$locked) {
                    return null;
                }

                if ($resultCode === 0) {
                    if ($locked->status !== 'paid') {
                        $locked->markAsPaid('mpesa', $receipt);
                        Log::info("CheckoutSession {$locked->token} paid successfully. Receipt: {$receipt}");
                        return 'payment.succeeded';
                    }

                    if (empty($locked->mpesa_receipt) && !empty($receipt)) {
                        $locked->update(['mpesa_receipt' => $receipt]);
                        Log::info("CheckoutSession {$locked->token} backfilled M-Pesa receipt after STK Query: {$receipt}");
                    }

                    return null;
                }

                if ($locked->status === 'pending') {
                    $locked->markAsFailed($this->mapMpesaError($resultCode, $resultDesc));
                    Log::warning("CheckoutSession {$locked->token} failed ({$resultCode}): {$resultDesc}");
                    return 'payment.failed';
                }

                return null;
            });

            if ($dispatchedEvent) {
                $session->refresh();
                DispatchMerchantWebhook::dispatch($session, $dispatchedEvent);
            }
        }

        return response()->json([
            'ResultCode' => 0,
            'ResultDesc' => 'Callback received successfully',
        ]);
    }

    private function mapMpesaError(int $code, string $fallback): string
    {
        return match ($code) {
            1 => 'Insufficient M-Pesa balance. Please top up and try again.',
            1032 => 'Payment cancelled. You dismissed the M-Pesa prompt.',
            1037 => 'Your phone could not be reached for the M-Pesa prompt (1037). Ensure your phone is unlocked with cellular signal, then try again.',
            2001 => 'Incorrect M-Pesa PIN entered. Please try again.',
            1019, 1025 => 'M-Pesa request timed out. Please try again.',
            default => $fallback,
        };
    }
}