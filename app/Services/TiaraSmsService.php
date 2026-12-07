<?php

namespace App\Services;

use App\Models\NotificationLog;
use App\Models\Order;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TiaraSmsService
{
    protected ?string $endpoint;
    protected ?string $apiKey;
    protected string $senderId;
    protected bool $enabled;

    public function __construct()
    {
        $this->enabled = (bool) config('services.sms.enabled', false);
        $this->endpoint = config('services.sms.endpoint') ?: 'https://api2.tiaraconnect.io/api/messaging/sendsms';
        $this->apiKey = config('services.sms.api_key');
        $this->senderId = config('services.sms.sender_id') ?: 'EVOPAY';
    }

    /**
     * Normalize Kenyan phone numbers strictly to 2547XXXXXXXX or 2541XXXXXXXX.
     */
    public function normalizePhone(?string $phone): ?string
    {
        if (!$phone) {
            return null;
        }

        $raw = trim((string) $phone);

        if (!preg_match('/^[+\d\s\-()]+$/', $raw)) {
            return null;
        }

        $cleaned = preg_replace('/\D/', '', $raw);

        if (str_starts_with($cleaned, '254')) {
            $cleaned = substr($cleaned, 3);
        }

        if (strlen($cleaned) === 10) {
            if (!preg_match('/^0[17]\d{8}$/', $cleaned)) {
                return null;
            }
            $cleaned = substr($cleaned, 1);
        } elseif (strlen($cleaned) !== 9) {
            return null;
        }

        if (!preg_match('/^[17]\d{8}$/', $cleaned)) {
            return null;
        }

        return '254' . $cleaned;
    }

    /**
     * Send a single SMS via Tiara Connect and record the result in notification_logs.
     */
    public function sendSms(string $to, string $message, ?string $refId = null, array $context = []): array
    {
        $phone = $this->normalizePhone($to);

        if (!$this->enabled || !$this->apiKey) {
            Log::info("[Tiara SMS] Skipped (SMS disabled or missing API key) for {$to}");
            $this->recordLog([
                'recipient' => $phone ?: $to,
                'subject' => $refId,
                'message' => $message,
                'event' => $context['event'] ?? null,
                'status' => 'skipped',
                'error' => 'SMS disabled or missing API key',
                'order_id' => $context['order_id'] ?? null,
                'checkout_session_id' => $context['checkout_session_id'] ?? null,
            ]);

            return ['success' => false, 'error' => 'SMS disabled or missing API key'];
        }

        if (!$phone) {
            Log::warning("[Tiara SMS] Invalid phone format: {$to}");
            $this->recordLog([
                'recipient' => $to,
                'subject' => $refId,
                'message' => $message,
                'event' => $context['event'] ?? null,
                'status' => 'failed',
                'error' => "Invalid phone format: {$to}",
                'order_id' => $context['order_id'] ?? null,
                'checkout_session_id' => $context['checkout_session_id'] ?? null,
            ]);

            return ['success' => false, 'error' => "Invalid phone: {$to}"];
        }

        $payload = array_filter([
            'from' => $this->senderId,
            'to' => $phone,
            'message' => $message,
            'refId' => $refId,
        ]);

        try {
            $response = Http::timeout(15)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'Authorization' => 'Bearer ' . $this->apiKey,
                ])
                ->post($this->endpoint, $payload);

            $data = $response->json() ?? [];
            $status = strtoupper((string) ($data['status'] ?? ''));
            $statusCode = (string) ($data['statusCode'] ?? '');

            if ($status === 'SUCCESS' || $statusCode === '0') {
                Log::info("[Tiara SMS] Sent to {$phone} (Ref: {$refId})");
                $this->recordLog([
                    'recipient' => $phone,
                    'subject' => $refId,
                    'message' => $message,
                    'event' => $context['event'] ?? null,
                    'status' => 'sent',
                    'provider_response' => $data,
                    'order_id' => $context['order_id'] ?? null,
                    'checkout_session_id' => $context['checkout_session_id'] ?? null,
                    'sent_at' => now(),
                ]);

                return ['success' => true, 'data' => $data];
            }

            $desc = $data['desc'] ?? $data['message'] ?? 'Tiara rejected request';
            Log::warning("[Tiara SMS] Rejected for {$phone}: {$desc}");
            $this->recordLog([
                'recipient' => $phone,
                'subject' => $refId,
                'message' => $message,
                'event' => $context['event'] ?? null,
                'status' => 'failed',
                'provider_response' => $data,
                'error' => $desc,
                'order_id' => $context['order_id'] ?? null,
                'checkout_session_id' => $context['checkout_session_id'] ?? null,
            ]);

            return ['success' => false, 'error' => $desc];
        } catch (\Throwable $e) {
            Log::error("[Tiara SMS] Exception sending to {$phone}: " . $e->getMessage());
            $this->recordLog([
                'recipient' => $phone,
                'subject' => $refId,
                'message' => $message,
                'event' => $context['event'] ?? null,
                'status' => 'failed',
                'error' => $e->getMessage(),
                'order_id' => $context['order_id'] ?? null,
                'checkout_session_id' => $context['checkout_session_id'] ?? null,
            ]);

            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Build and send customer order confirmation SMS with depot, requested/confirmed date, and PDF receipt link.
     */
    public function sendOrderReceipt(Order $order): array
    {
        $rawPhone = $order->customer['phone'] ?? null;
        if (!$rawPhone) {
            return ['success' => false, 'error' => 'No phone number on order'];
        }

        $customerName = trim((string) ($order->customer['name'] ?? ''));
        $nameParts = explode(' ', $customerName);
        $firstName = $nameParts[0] ?? '';
        $greeting = $firstName ? "Hi {$firstName}, " : 'Hi, ';

        $amount = number_format((float) $order->total_amount, 0);
        $pickupLoc = $order->delivery['pickup_location_name'] ?? 'Store';

        $dateRaw = $order->confirmed_pickup_date?->format('Y-m-d')
            ?? $order->requested_pickup_date?->format('Y-m-d')
            ?? ($order->delivery['pickup_date'] ?? null);

        $pickupDate = $dateRaw ? date('d M Y', strtotime($dateRaw)) : 'Scheduled Date';
        $schedLabel = in_array($order->schedule_status, ['confirmed', 'rescheduled'], true)
            ? "Pickup confirmed: {$pickupLoc} on {$pickupDate}."
            : "Depot: {$pickupLoc}. Requested: {$pickupDate} (awaiting depot confirmation).";

        $receiptUrl = route('shop.receipt.show', ['order' => $order->order_number]);
        $message = "{$greeting}payment of KSh {$amount} for {$order->order_number} confirmed! {$schedLabel} Receipt PDF: {$receiptUrl}";

        return $this->sendSms($rawPhone, $message, "auto-{$order->order_number}", [
            'event' => 'order.paid',
            'order_id' => $order->id,
        ]);
    }

    private function recordLog(array $attributes): void
    {
        try {
            NotificationLog::create(array_merge([
                'channel' => 'sms',
                'provider' => 'tiara_sms',
            ], $attributes));
        } catch (\Throwable $e) {
            Log::warning('NotificationLog SMS write failed: ' . $e->getMessage());
        }
    }
}