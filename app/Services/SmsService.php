<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsService
{
    /**
     * Normalize Kenyan phone numbers to 2547XXXXXXXX / 2541XXXXXXXX format.
     */
    public function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D/', '', trim($phone));

        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            return '254' . substr($digits, 1);
        }

        if ((str_starts_with($digits, '7') || str_starts_with($digits, '1')) && strlen($digits) === 9) {
            return '254' . $digits;
        }

        return $digits;
    }

    /**
     * Send an SMS via the configured external SMS gateway / companion system.
     */
    public function send(string $phone, string $message, array $context = []): bool
    {
        $normalized = $this->normalizePhone($phone);
        if (empty($normalized)) {
            Log::warning('SMS skipped: empty phone number.', $context);
            return false;
        }

        $enabled = (bool) config('services.sms.enabled', false);
        $endpoint = trim((string) config('services.sms.endpoint', ''));
        $apiKey = (string) config('services.sms.api_key', '');
        $senderId = (string) config('services.sms.sender_id', 'EVOPAY');

        if (!$enabled || $endpoint === '') {
            Log::info("SMS [dry-run] to {$normalized}: {$message}", $context);
            return false;
        }

        try {
            $request = Http::acceptJson()->timeout(10);

            if ($apiKey !== '') {
                $request = $request->withToken($apiKey);
            }

            $response = $request->post($endpoint, [
                'to' => $normalized,
                'sender_id' => $senderId,
                'message' => $message,
                'context' => $context,
            ]);

            if ($response->failed()) {
                Log::warning("SMS delivery failed ({$response->status()}) to {$normalized}: " . $response->body());
                return false;
            }

            Log::info("SMS sent to {$normalized}.", $context);
            return true;
        } catch (\Throwable $e) {
            Log::error("SMS exception for {$normalized}: " . $e->getMessage(), $context);
            return false;
        }
    }

    /**
     * Send shop pickup confirmation + payment receipt SMS and optionally sync to external receipt system.
     */
    public function sendOrderConfirmation(Order $order): bool
    {
        $phone = (string) ($order->customer['phone'] ?? '');
        $name = trim((string) ($order->customer['name'] ?? 'Customer'));
        $shopName = (string) ($order->delivery['pickup_location_name'] ?? 'Shop Pickup');
        $pickupDate = (string) ($order->delivery['pickup_date'] ?? 'TBD');
        $amount = number_format((float) $order->total_amount, 0);
        $receiptPart = $order->mpesa_receipt ? " Ref: {$order->mpesa_receipt}." : '';
        $feedbackUrl = url('/feedback/' . urlencode($order->order_number));

        $message = "Hi {$name}, payment of KSh {$amount} for Order {$order->order_number} is confirmed.{$receiptPart} "
            . "Pickup: {$shopName} on {$pickupDate}. Share feedback: {$feedbackUrl}";

        $sent = $this->send($phone, $message, [
            'type' => 'order_confirmation',
            'order_number' => $order->order_number,
        ]);

        $this->syncReceipt($order);

        return $sent;
    }

    /**
     * Send customer feedback prompt SMS when order is picked up / completed.
     */
    public function sendFeedbackPrompt(Order $order): bool
    {
        $phone = (string) ($order->customer['phone'] ?? '');
        $name = trim((string) ($order->customer['name'] ?? 'Customer'));
        $shopName = (string) ($order->delivery['pickup_location_name'] ?? 'our shop');
        $feedbackUrl = url('/feedback/' . urlencode($order->order_number));

        $message = "Hi {$name}, thank you for picking up Order {$order->order_number} at {$shopName}! "
            . "Please rate your experience: {$feedbackUrl}";

        return $this->send($phone, $message, [
            'type' => 'customer_feedback',
            'order_number' => $order->order_number,
        ]);
    }

    /**
     * Forward structured receipt payload to external SMS/receipts system if configured.
     */
    public function syncReceipt(Order $order): bool
    {
        $receiptEndpoint = trim((string) config('services.sms.receipt_endpoint', ''));
        if (!(bool) config('services.sms.enabled', false) || $receiptEndpoint === '') {
            return false;
        }

        $apiKey = (string) config('services.sms.api_key', '');

        try {
            $request = Http::acceptJson()->timeout(10);

            if ($apiKey !== '') {
                $request = $request->withToken($apiKey);
            }

            $response = $request->post($receiptEndpoint, [
                'order_number' => $order->order_number,
                'status' => $order->status,
                'total_amount' => (float) $order->total_amount,
                'currency' => 'KES',
                'payment_method' => $order->payment_method,
                'mpesa_receipt' => $order->mpesa_receipt,
                'customer' => $order->customer ?? [],
                'pickup' => [
                    'location_id' => $order->delivery['pickup_location'] ?? null,
                    'location_name' => $order->delivery['pickup_location_name'] ?? null,
                    'location_address' => $order->delivery['pickup_location_address'] ?? null,
                    'pickup_date' => $order->delivery['pickup_date'] ?? null,
                ],
                'items' => $order->items ?? [],
                'created_at' => $order->created_at?->toIso8601String(),
            ]);

            if ($response->failed()) {
                Log::warning("External receipt sync failed ({$response->status()}) for {$order->order_number}: " . $response->body());
                return false;
            }

            return true;
        } catch (\Throwable $e) {
            Log::error("External receipt sync exception for {$order->order_number}: " . $e->getMessage());
            return false;
        }
    }
}
