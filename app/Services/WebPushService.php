<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\PushSubscription;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

class WebPushService
{
    public function isConfigured(): bool
    {
        return class_exists(WebPush::class)
            && !empty(config('services.webpush.public_key'))
            && !empty(config('services.webpush.private_key'));
    }

    public function sendForNotification(AppNotification $notification): int
    {
        if (!$this->isConfigured()) {
            return 0;
        }

        $this->ensureWindowsOpenSslConf();

        $query = PushSubscription::query()->where('scope', $notification->scope);

        if ($notification->scope === 'merchant') {
            if (!$notification->merchant_id) {
                return 0;
            }
            $query->where('merchant_id', $notification->merchant_id);
        }

        $subscriptions = $query->get();

        if ($subscriptions->isEmpty()) {
            return 0;
        }

        $payload = json_encode([
            'id' => $notification->id,
            'title' => $notification->title,
            'body' => $notification->body,
            'category' => $notification->category,
            'url' => $notification->action_url ?: $this->defaultUrlForScope($notification->scope),
            'tag' => "evopay-{$notification->scope}-{$notification->id}",
            'icon' => '/images/icon-192.png',
            'badge' => '/images/favicon.png',
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        $auth = [
            'VAPID' => [
                'subject' => (string) config('services.webpush.subject', 'mailto:support@evopay.africa'),
                'publicKey' => (string) config('services.webpush.public_key'),
                'privateKey' => (string) config('services.webpush.private_key'),
            ],
        ];

        $webPush = new WebPush($auth, ['TTL' => 3600]);
        $webPush->setReuseVAPIDHeaders(true);

        $byEndpoint = [];

        foreach ($subscriptions as $sub) {
            $byEndpoint[$sub->endpoint] = $sub;
            $webPush->queueNotification(
                Subscription::create([
                    'endpoint' => $sub->endpoint,
                    'publicKey' => $sub->public_key,
                    'authToken' => $sub->auth_token,
                    'contentEncoding' => $sub->content_encoding ?: 'aesgcm',
                ]),
                $payload
            );
        }

        $sentCount = 0;

        foreach ($webPush->flush() as $report) {
            $endpoint = $report->getRequest()->getUri()->__toString();
            $sub = $byEndpoint[$endpoint] ?? null;

            if ($report->isSuccess()) {
                $sentCount++;
                if ($sub) {
                    $sub->updateQuietly(['last_used_at' => now()]);
                }
                continue;
            }

            if ($report->isSubscriptionExpired() && $sub) {
                $sub->delete();
                continue;
            }

            Log::warning('WebPush delivery failed', [
                'endpoint' => substr($endpoint, 0, 80),
                'reason' => $report->getReason(),
            ]);
        }

        return $sentCount;
    }

    private function ensureWindowsOpenSslConf(): void
    {
        if (PHP_OS_FAMILY !== 'Windows' || getenv('OPENSSL_CONF')) {
            return;
        }

        $phpDir = dirname(PHP_BINARY);
        $candidates = [
            $phpDir . DIRECTORY_SEPARATOR . 'extras' . DIRECTORY_SEPARATOR . 'ssl' . DIRECTORY_SEPARATOR . 'openssl.cnf',
            $phpDir . DIRECTORY_SEPARATOR . 'openssl.cnf',
            'C:\\xampp\\apache\\conf\\openssl.cnf',
            'C:\\xampp\\php\\extras\\ssl\\openssl.cnf',
        ];

        foreach ($candidates as $path) {
            if (is_file($path)) {
                putenv("OPENSSL_CONF={$path}");
                $_ENV['OPENSSL_CONF'] = $path;
                break;
            }
        }
    }

    private function defaultUrlForScope(string $scope): string
    {
        return match ($scope) {
            'shop_admin' => '/shop-admin/orders',
            'admin' => '/admin',
            default => '/merchant',
        };
    }
}