<?php

namespace App\Http\Controllers;

use App\Mail\OrderConfirmationMail;
use App\Models\AppNotification;
use App\Models\NotificationLog;
use App\Models\Order;
use App\Models\PickupLocation;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\Setting;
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
        $pickupLocations = PickupLocation::active()
            ->orderBy('id')
            ->get()
            ->map(fn (PickupLocation $loc) => [
                'id' => $loc->id,
                'slug' => $loc->slug,
                'company_name' => $loc->company_name,
                'name' => $loc->name,
                'subtitle' => $loc->subtitle,
                'address' => $loc->address,
                'latitude' => $loc->latitude,
                'longitude' => $loc->longitude,
                'google_maps_url' => $loc->google_maps_url,
                'contact_phone' => $loc->contact_phone,
                'operating_hours' => $loc->operating_hours,
            ])
            ->values();

        return Inertia::render('Checkout/Index', [
            'pickup_locations' => $pickupLocations,
        ]);
    }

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
            'delivery.pickup_location' => 'required',
            'delivery.pickup_date' => 'required|date|after_or_equal:today',
            'delivery.pickup_notes' => 'nullable|string|max:500',
        ], [
            'items.required' => 'Your cart is empty. Please add items before checking out.',
            'items.min' => 'Your cart is empty. Please add items before checking out.',
            'customer.name.required' => 'Please enter your full name.',
            'customer.phone.required' => 'Please enter your phone number.',
            'customer.email.email' => 'Please enter a valid email address.',
            'delivery.pickup_location.required' => 'Please choose a collection depot.',
            'delivery.pickup_date.required' => 'Please choose your preferred collection date.',
            'delivery.pickup_date.after_or_equal' => 'Collection date must be today or a future date.',
        ]);

        $locInput = $data['delivery']['pickup_location'];
        $location = PickupLocation::active()
            ->where(function ($q) use ($locInput) {
                if (is_numeric($locInput)) {
                    $q->where('id', (int) $locInput);
                } else {
                    $q->where('slug', (string) $locInput);
                }
            })
            ->first();

        if (!$location) {
            return response()->json([
                'error' => 'Selected collection point is no longer active. Please pick another depot.',
            ], 422);
        }

        $secretKey = config('services.evopay_shop.secret_key');
        if (!$secretKey) {
            return response()->json([
                'error' => 'Shop payment gateway is not configured (missing EVOPAY_SHOP_SECRET_KEY in .env).',
            ], 500);
        }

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

        $total = round($verifiedSubtotal, 2);

        $order = Order::create([
            'order_number' => 'ORD-' . strtoupper(Str::random(8)),
            'total_amount' => $total,
            'status' => 'pending',
            'payment_method' => 'evopay_gateway',
            'items' => $verifiedItems,
            'customer' => $data['customer'],
            'pickup_location_id' => $location->id,
            'requested_pickup_date' => $data['delivery']['pickup_date'],
            'schedule_status' => 'requested',
            'delivery' => [
                'method' => 'pickup',
                'fee' => 0.00,
                'pickup_location_id' => $location->id,
                'pickup_location' => $location->slug,
                'pickup_location_company' => $location->company_name,
                'pickup_location_name' => $location->name,
                'pickup_location_address' => $location->address,
                'pickup_location_phone' => $location->contact_phone,
                'latitude' => $location->latitude,
                'longitude' => $location->longitude,
                'google_maps_url' => $location->resolved_maps_url ?? $location->google_maps_url,
                'pickup_date' => $data['delivery']['pickup_date'],
                'pickup_notes' => $data['delivery']['pickup_notes'] ?? null,
                'total_weight_kg' => round($totalWeight, 2),
            ],
        ]);

        $gatewayUrl = rtrim((string) (config('services.evopay_shop.gateway_url') ?: url('/')), '/');

        try {
            $client = Http::withToken($secretKey)
                ->acceptJson()
                ->timeout(15);

            // Bypass Windows local cURL SSL verification issues when developing locally
            if (app()->isLocal()) {
                $client = $client->withoutVerifying();
            }

            $response = $client->post("{$gatewayUrl}/api/v1/checkout/sessions", [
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
                    'pickup_location' => $location->name,
                    'requested_pickup_date' => $data['delivery']['pickup_date'],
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
            $client = Http::withToken($secretKey)
                ->acceptJson()
                ->timeout(15);

            if (app()->isLocal()) {
                $client = $client->withoutVerifying();
            }

            $res = $client->get("{$gatewayUrl}/api/v1/checkout/sessions/{$token}");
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

            try {
                app(TiaraSmsService::class)->sendOrderReceipt($fresh);
            } catch (\Throwable $e) {
                Log::warning("Order SMS notification failed for {$fresh->order_number}: " . $e->getMessage());
            }

            if (!empty($fresh->customer['email'])) {
                $subject = "Payment Receipt · {$fresh->order_number}";
                $depotName = $fresh->delivery['pickup_location_name'] ?? 'Collection Depot';
                $summary = "Receipt & collection pass for KSh " . number_format((float) $fresh->total_amount, 0) . " at {$depotName}.";

                try {
                    Mail::to($fresh->customer['email'])->send(new OrderConfirmationMail($fresh));
                    NotificationLog::create([
                        'channel' => 'email',
                        'recipient' => $fresh->customer['email'],
                        'subject' => $subject,
                        'message' => $summary,
                        'event' => 'order.paid',
                        'status' => 'sent',
                        'provider' => 'laravel_mail',
                        'order_id' => $fresh->id,
                        'sent_at' => now(),
                    ]);
                } catch (\Throwable $e) {
                    Log::warning("Order Email notification failed for {$fresh->order_number}: " . $e->getMessage());
                    try {
                        NotificationLog::create([
                            'channel' => 'email',
                            'recipient' => $fresh->customer['email'],
                            'subject' => $subject,
                            'message' => $summary,
                            'event' => 'order.paid',
                            'status' => 'failed',
                            'provider' => 'laravel_mail',
                            'error' => $e->getMessage(),
                            'order_id' => $fresh->id,
                        ]);
                    } catch (\Throwable) {
                    }
                }
            }

            try {
                $customerName = $fresh->customer['name'] ?? 'Customer';
                $amountFormatted = number_format((float) $fresh->total_amount, 0);

                AppNotification::notifyAdmin(
                    'order',
                    'New Paid Order — Confirm Pickup',
                    "{$fresh->order_number} (KSh {$amountFormatted}) paid by {$customerName}. Review and confirm the requested collection date.",
                    '/shop-admin/schedule',
                    ['order_number' => $fresh->order_number],
                    'shop_admin'
                );
            } catch (\Throwable $e) {
                Log::warning("Admin order in-app notification failed for {$fresh->order_number}: " . $e->getMessage());
            }
        }
    }

    public function showReceipt(Request $request, Order $order)
    {
        $order->loadMissing('pickupLocation');

        $shopBrand = (object) [
            'name' => Setting::get('shop_name', 'NYUMBA CEMENT'),
            'logo_url' => Setting::get('shop_logo_url'),
            'support_phone' => Setting::get('shop_support_phone', '+254 790 200 200'),
            'support_email' => Setting::get('shop_support_email', 'sales@tuffsteel.co.ke'),
        ];

        $receiptUrl = route('shop.receipt.show', ['order' => $order->order_number]);

        $nyumbaLogoPath = null;
        $possibleLogos = [
            public_path('images/nyumbalogo.jpg'),
            public_path('images/nyumbalogo.png'),
            public_path('images/nyumba-logo.png'),
            public_path('images/nyumba.png'),
        ];

        foreach ($possibleLogos as $candidate) {
            if (file_exists($candidate)) {
                $nyumbaLogoPath = $candidate;
                break;
            }
        }

        $logoBase64 = null;
        $logoWebUrl = null;

        if ($nyumbaLogoPath) {
            $ext = pathinfo($nyumbaLogoPath, PATHINFO_EXTENSION);
            $mime = strtolower($ext) === 'png' ? 'image/png' : 'image/jpeg';
            $logoBase64 = 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($nyumbaLogoPath));
            $logoWebUrl = asset('images/' . basename($nyumbaLogoPath));
        }

        $viewData = [
            'order' => $order,
            'merchant' => $shopBrand,
            'receiptUrl' => $receiptUrl,
            'logoBase64' => $logoBase64,
            'logoWebUrl' => $logoWebUrl,
        ];

        if ($request->query('format') === 'pdf' && class_exists(\Barryvdh\DomPDF\Facade\Pdf::class)) {
            $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('receipts.show', $viewData)
                ->setPaper([0, 0, 283.46, 650], 'portrait');

            return $pdf->stream("Receipt-{$order->order_number}.pdf");
        }

        return view('receipts.show', $viewData);
    }

    public function success(Request $request)
    {
        $orderNumber = $request->query('order');
        $order = $orderNumber
            ? Order::with('pickupLocation')->where('order_number', $orderNumber)->first()
            : null;

        $fallbackPhone = Setting::get('shop_support_phone', '+254 790 200 200');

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
                'requested_pickup_date' => $order->requested_pickup_date?->toDateString()
                    ?? ($order->delivery['pickup_date'] ?? null),
                'confirmed_pickup_date' => $order->confirmed_pickup_date?->toDateString(),
                'schedule_status' => $order->schedule_status ?? 'requested',
                'schedule_notes' => $order->schedule_notes,
                'pickup_phone' => $order->pickupLocation?->contact_phone
                    ?? ($order->delivery['pickup_location_phone'] ?? $fallbackPhone),
                'google_maps_url' => $order->pickupLocation?->resolved_maps_url
                    ?? ($order->delivery['google_maps_url'] ?? null),
                'created_at' => $order->created_at?->toIso8601String(),
            ] : null,
        ]);
    }

    public function requestReschedule(Request $request, Order $order)
    {
        if (!in_array($order->status, ['paid', 'picked_up'], true)) {
            return redirect()->back()->withErrors([
                'requested_pickup_date' => 'Only paid orders awaiting collection can be rescheduled.',
            ]);
        }

        $data = $request->validate([
            'requested_pickup_date' => 'required|date|after_or_equal:today',
            'reason' => 'nullable|string|max:255',
        ]);

        $delivery = $order->delivery ?? [];
        $delivery['requested_pickup_date'] = $data['requested_pickup_date'];
        $delivery['reschedule_reason'] = $data['reason'] ?? 'Customer requested reschedule';

        $order->update([
            'requested_pickup_date' => $data['requested_pickup_date'],
            'schedule_status' => 'rescheduled_by_customer',
            'delivery' => $delivery,
        ]);

        $customerName = $order->customer['name'] ?? 'Customer';
        $formattedDate = date('d M Y', strtotime($data['requested_pickup_date']));

        AppNotification::notifyAdmin(
            'schedule',
            "Reschedule Requested · {$order->order_number}",
            "{$customerName} requested a new pickup date: {$formattedDate}. Reason: " . ($data['reason'] ?: 'None provided'),
            '/shop-admin/schedule',
            ['order_number' => $order->order_number],
            'shop_admin'
        );

        return redirect()->back()->with('success', "Reschedule request submitted for {$formattedDate}. The depot will confirm shortly.");
    }
}