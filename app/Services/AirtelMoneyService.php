<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class AirtelMoneyService
{
    protected string $baseUrl;
    protected string $clientId;
    protected string $clientSecret;
    protected string $country;
    protected string $currency;
    protected string $env;

    public function __construct()
    {
        $this->env = (string) config('services.airtel.env', 'production');
        // Airtel Kenya official base URLs
        $this->baseUrl = $this->env === 'production'
            ? 'https://openapi.airtelkenya.com'
            : 'https://openapiuat.airtelkenya.com';

        $this->clientId = (string) config('services.airtel.client_id', '');
        $this->clientSecret = (string) config('services.airtel.client_secret', '');
        $this->country = (string) config('services.airtel.country', 'KE');
        $this->currency = (string) config('services.airtel.currency', 'KES');
    }

    protected function tokenCacheKey(): string
    {
        return 'airtel_oauth_token_' . $this->env;
    }

    protected function makeHttpClient(int $timeout = 15)
    {
        $client = Http::timeout($timeout);
        if (app()->isLocal()) {
            $client = $client->withoutVerifying();
        }
        return $client;
    }

    public function getAccessToken(bool $forceRefresh = false): string
    {
        if ($forceRefresh) {
            Cache::forget($this->tokenCacheKey());
        }

        if ($cached = Cache::get($this->tokenCacheKey())) {
            return $cached;
        }

        if (empty($this->clientId) || empty($this->clientSecret)) {
            throw new \Exception('Airtel Money credentials are not configured.');
        }

        $response = $this->makeHttpClient(15)
            ->withHeaders([
                'Content-Type' => 'application/json',
                'Accept' => '*/*',
            ])
            ->post("{$this->baseUrl}/auth/oauth2/token", [
                'client_id' => $this->clientId,
                'client_secret' => $this->clientSecret,
                'grant_type' => 'client_credentials',
            ]);

        if ($response->failed() || empty($response->json('access_token'))) {
            Log::error('Airtel Token Error: ' . $response->body());
            $errMsg = $response->json('message') ?? $response->json('error_description') ?? 'Failed to authenticate with Airtel Money.';
            throw new \Exception($errMsg);
        }

        $token = $response->json('access_token');
        $expiresIn = (int) ($response->json('expires_in') ?? 180);
        Cache::put($this->tokenCacheKey(), $token, max(30, $expiresIn - 30));

        return $token;
    }

    /**
     * Normalize Kenyan numbers to 9-digit MSISDN required by Airtel (e.g. 754010436).
     * Rule: Do not send country code (254) or leading zero.
     */
    public function normalizeMsisdn(string $phone): ?string
    {
        $digits = preg_replace('/\D/', '', $phone);

        if (str_starts_with($digits, '254') && strlen($digits) === 12) {
            $digits = substr($digits, 3);
        } elseif (str_starts_with($digits, '0') && strlen($digits) === 10) {
            $digits = substr($digits, 1);
        }

        if (strlen($digits) === 9 && (str_starts_with($digits, '7') || str_starts_with($digits, '1'))) {
            return $digits;
        }

        return null;
    }

    /**
     * Trigger Airtel Money USSD Push collection request.
     */
    public function ussdPush(string $phone, float $amount, string $reference, ?string $transactionId = null): array
    {
        $msisdn = $this->normalizeMsisdn($phone);
        if (!$msisdn) {
            throw new \Exception('Please enter a valid Kenyan Airtel Money number (e.g. 0754010436).');
        }

        // Airtel rule: reference must be strictly alphanumeric (A-Z, 0-9, no hyphens) and <= 64 chars
        $cleanRef = substr(preg_replace('/[^a-zA-Z0-9]/', '', $reference), 0, 64) ?: 'EVOPAY';

        // Airtel rule: transaction.id must be strictly alphanumeric and unique
        $rawTxId = $transactionId ?: ('EVP' . strtoupper(Str::random(12)));
        $cleanTxId = substr(preg_replace('/[^a-zA-Z0-9]/', '', $rawTxId), 0, 64);

        $payload = [
            'reference' => $cleanRef,
            'subscriber' => [
                'country' => $this->country,
                'currency' => $this->currency,
                'msisdn' => $msisdn,
            ],
            'transaction' => [
                'amount' => round($amount, 2),
                'country' => $this->country,
                'currency' => $this->currency,
                'id' => $cleanTxId,
            ],
        ];

        $token = $this->getAccessToken();
        $response = $this->sendCollectionRequest($token, $payload);

        if ($response->status() === 401) {
            $token = $this->getAccessToken(true);
            $response = $this->sendCollectionRequest($token, $payload);
        }

        $data = $response->json() ?? [];

        if ($response->failed() || ($data['status']['success'] ?? false) !== true) {
            Log::error('Airtel USSD Push Error: ' . $response->body());
            $msg = $data['status']['message'] ?? $data['message'] ?? 'Failed to send Airtel Money prompt.';
            throw new \Exception($msg);
        }

        return $data;
    }

    /**
     * Alias for ussdPush
     */
    public function push(string $phone, float $amount, string $reference = 'EVOPAY'): array
    {
        return $this->ussdPush($phone, $amount, $reference);
    }

    protected function sendCollectionRequest(string $token, array $payload)
    {
        return $this->makeHttpClient(20)
            ->withToken($token)
            ->withHeaders([
                'Accept' => '*/*',
                'Content-Type' => 'application/json',
                'X-Country' => $this->country,
                'X-Currency' => $this->currency,
            ])
            ->post("{$this->baseUrl}/merchant/v1/payments/", $payload);
    }

    /**
     * Query Airtel Money directly for transaction status.
     * Returns ['state' => 'paid'|'failed'|'pending', 'receipt' => string|null, 'message' => string|null].
     */
    public function queryTransaction(string $transactionId): array
    {
        $token = $this->getAccessToken();
        $cleanTxId = preg_replace('/[^a-zA-Z0-9]/', '', $transactionId);

        $response = $this->makeHttpClient(15)
            ->withToken($token)
            ->withHeaders([
                'Accept' => '*/*',
                'X-Country' => $this->country,
                'X-Currency' => $this->currency,
            ])
            ->get("{$this->baseUrl}/standard/v1/payments/{$cleanTxId}");

        if ($response->status() === 401) {
            $token = $this->getAccessToken(true);
            $response = $this->makeHttpClient(15)
                ->withToken($token)
                ->withHeaders([
                    'Accept' => '*/*',
                    'X-Country' => $this->country,
                    'X-Currency' => $this->currency,
                ])
                ->get("{$this->baseUrl}/standard/v1/payments/{$cleanTxId}");
        }

        $data = $response->json() ?? [];
        $tx = $data['data']['transaction'] ?? $data['transaction'] ?? [];
        $statusCode = strtoupper((string) ($tx['status'] ?? $tx['status_code'] ?? ''));

        if ($statusCode === 'TS') {
            return [
                'state' => 'paid',
                'receipt' => $tx['airtel_money_id'] ?? null,
                'message' => $tx['message'] ?? 'Payment confirmed.',
            ];
        }

        if (in_array($statusCode, ['TF', 'TE'], true)) {
            return [
                'state' => 'failed',
                'receipt' => null,
                'message' => $tx['message'] ?? ($statusCode === 'TE'
                    ? 'Airtel Money prompt timed out. Please try again.'
                    : 'Airtel Money payment failed or was cancelled.'),
            ];
        }

        return [
            'state' => 'pending',
            'receipt' => null,
            'message' => $tx['message'] ?? null,
        ];
    }
}