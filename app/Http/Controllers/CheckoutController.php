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
use Illuminate\Support\Facades\Cache;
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

    /**
     * Shop Checkout: Verifies item pricing/weights from DB, saves the order with selected
     * collection point & requested pickup date, and initiates the Evopay payment session via REST API.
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
                'latitude' => $location->latitude,
                'longitude' => $location->longitude,
                'google_maps_url' => $location->google_maps_url,
                'pickup_date' => $data['delivery']['pickup_date'],
                'pickup_notes' => $data['delivery']['pickup_notes'] ?? null,
                'total_weight_kg' => round($totalWeight, 2),
            ],
        ]);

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
     * Atomically mark an order as paid and trigger SMS + Email + In-App notifications once.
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

            // 1. Send Customer Receipt SMS via Tiara Connect (logged in notification_logs)
            try {
                app(TiaraSmsService::class)->sendOrderReceipt($fresh);
            } catch (\Throwable $e) {
                Log::warning("Order SMS notification failed for {$fresh->order_number}: " . $e->getMessage());
            }

            // 2. Send Customer Order Confirmation Email (with PDF receipt + notification_logs)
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

            // 3. In-app Notification for Nyumba Shop Admin
            try {
                $customerName = $fresh->customer['name'] ?? 'Customer';
                $amountFormatted = number_format((float) $fresh->total_amount, 0);
                AppNotification::notifyAdmin(
                    'order',
                    'New Paid Order — Confirm Pickup',
                    "{$fresh->order_number} (KSh {$amountFormatted}) paid by {$customerName}. Review and confirm the requested collection date.",
                    '/admin/orders',
                    ['order_number' => $fresh->order_number],
                    'shop_admin'
                );
            } catch (\Throwable $e) {
                Log::warning("Admin order in-app notification failed for {$fresh->order_number}: " . $e->getMessage());
            }
        }
    }

    /**
     * Official Public PDF Receipt (linked from SMS & Email).
     * Streams a real PDF via DomPDF when installed, or renders HTML fallback.
     */
    import { useState } from 'react';
import { router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const formatStatusText = (status) => {
    switch (status) {
        case 'paid': return 'Paid';
        case 'picked_up': return 'Ready for Pickup';
        case 'delivered': return 'Collected';
        case 'pending': return 'Pending';
        case 'cancelled': return 'Cancelled';
        case 'failed': return 'Failed';
        default: return status;
    }
};

export default function AdminOrders({ orders = [] }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [editingOrder, setEditingOrder] = useState(null);
    const [newStatus, setNewStatus] = useState('');
    const [saving, setSaving] = useState(false);

    const counts = {
        all: orders.length,
        paid: orders.filter((o) => o.status === 'paid' || o.status === 'picked_up').length,
        collected: orders.filter((o) => o.status === 'delivered').length,
        pending: orders.filter((o) => o.status === 'pending').length,
    };

    const filtered = orders.filter((order) => {
        if (filter === 'paid' && order.status !== 'paid' && order.status !== 'picked_up') return false;
        if (filter === 'collected' && order.status !== 'delivered') return false;
        if (filter === 'pending' && order.status !== 'pending') return false;

        const q = search.trim().toLowerCase();
        if (!q) return true;

        return (
            order.order_number?.toLowerCase().includes(q) ||
            order.mpesa_receipt?.toLowerCase().includes(q) ||
            order.customer?.name?.toLowerCase().includes(q) ||
            order.customer?.phone?.toLowerCase().includes(q)
        );
    });

    const openEdit = (order) => {
        setEditingOrder(order);
        setNewStatus(order.status);
    };

    const handleSaveStatus = (e) => {
        e.preventDefault();
        if (!editingOrder) return;
        setSaving(true);

        router.post(
            `/admin/orders/${editingOrder.id}/status`,
            { status: newStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingOrder(null);
                    setSaving(false);
                },
                onError: () => setSaving(false),
            }
        );
    };

    return (
        <AdminLayout title="Shop Orders — Nyumba Admin" workspace="shop">
            {/* Header */}
            <div className="mb-6 pb-4 border-b border-gray-200 flex flex-wrap justify-between items-end gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                        Orders Directory
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                        Overview of customer orders, payments, and fulfillment.
                    </p>
                </div>
            </div>

            {/* Filter Tabs & Search */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
                        {[
                            { key: 'all', label: 'All Orders' },
                            { key: 'paid', label: 'Active Paid' },
                            { key: 'collected', label: 'Collected' },
                            { key: 'pending', label: 'Pending' },
                        ].map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setFilter(t.key)}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                                    filter === t.key
                                        ? 'bg-white text-gray-900 shadow-xs border border-gray-200'
                                        : 'text-gray-500 hover:text-gray-900'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span className="text-[10px] text-gray-400 font-normal">
                                    {counts[t.key] ?? 0}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full sm:w-64">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search orders..."
                            className="w-full bg-white border border-gray-200 rounded-lg pl-3 pr-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-gray-900"
                        />
                    </div>
                </div>

                {/* Table */}
                {filtered.length === 0 ? (
                    <div className="p-10 text-center text-xs text-gray-400">No matching orders found.</div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filtered.map((order) => (
                            <div key={order.id} className="p-3.5 sm:p-4 hover:bg-gray-50/60 transition flex flex-wrap items-center justify-between gap-3">
                                {/* Order Info */}
                                <div className="space-y-1 min-w-[200px]">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-sm text-gray-900">
                                            {order.order_number}
                                        </span>
                                        <span className="text-[11px] font-medium text-gray-600 border border-gray-200 rounded px-1.5 py-0.5">
                                            {formatStatusText(order.status)}
                                        </span>
                                        {order.mpesa_receipt && (
                                            <span className="text-[11px] text-gray-500">
                                                · {order.mpesa_receipt}
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-xs text-gray-500">
                                        <strong className="text-gray-800 font-semibold">{order.customer?.name || 'Customer'}</strong>
                                        {order.customer?.phone ? ` · ${order.customer.phone}` : ''}
                                        <span className="text-gray-400"> · {order.delivery?.pickup_location_name || 'Depot'}</span>
                                    </p>
                                </div>

                                {/* Amount & Quiet Edit Button */}
                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <p className="text-sm font-extrabold text-gray-900">
                                            {formatKES(order.total_amount)}
                                        </p>
                                        <p className="text-[10px] text-gray-400">
                                            {new Date(order.created_at).toLocaleDateString('en-KE')}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <a
                                            href={`/receipts/${encodeURIComponent(order.order_number)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-md transition"
                                            title="View Receipt"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                <polyline points="14 2 14 8 20 8" />
                                            </svg>
                                        </a>

                                        <button
                                            type="button"
                                            onClick={() => openEdit(order)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-xs font-semibold transition cursor-pointer"
                                            title="Edit Order"
                                        >
                                            <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                            </svg>
                                            <span>Edit</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Quiet Edit Modal */}
            {editingOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl border border-gray-200 p-5 max-w-sm w-full shadow-xl space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="font-extrabold text-sm text-gray-900">{editingOrder.order_number}</h3>
                                <p className="text-xs text-gray-500">{editingOrder.customer?.name} · {formatKES(editingOrder.total_amount)}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingOrder(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer text-xs"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveStatus} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-semibold text-gray-700 mb-1">Update Status</label>
                                <select
                                    value={newStatus}
                                    onChange={(e) => setNewStatus(e.target.value)}
                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-gray-900"
                                >
                                    <option value="pending">Pending Payment</option>
                                    <option value="paid">Paid</option>
                                    <option value="picked_up">Ready for Pickup</option>
                                    <option value="delivered">Collected</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>

                            {/* Order Items Snapshot */}
                            <div className="border border-gray-100 rounded-lg p-2.5 bg-gray-50/50 space-y-1">
                                <p className="text-[10px] font-bold uppercase text-gray-400">Order Items</p>
                                {(editingOrder.items || []).map((it, idx) => (
                                    <div key={idx} className="flex justify-between text-gray-700 text-[11px]">
                                        <span>{it.qty} × {it.productName}</span>
                                        <span className="font-semibold">{formatKES(it.lineTotal)}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingOrder(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-2/3 bg-gray-900 text-white py-2 rounded-lg font-semibold hover:bg-black transition cursor-pointer disabled:opacity-50"
                                >
                                    {saving ? 'Updating...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

    // Order Receipt Success Page (Inertia)
    public function success(Request $request)
    {
        $orderNumber = $request->query('order');
        $order = $orderNumber
            ? Order::with('pickupLocation')->where('order_number', $orderNumber)->first()
            : null;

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
                'google_maps_url' => $order->pickupLocation?->google_maps_url
                    ?? ($order->delivery['google_maps_url'] ?? null),
                'created_at' => $order->created_at?->toIso8601String(),
            ] : null,
        ]);
    }
}