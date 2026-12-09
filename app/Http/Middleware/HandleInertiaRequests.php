<?php

namespace App\Http\Middleware;

use App\Models\AppNotification;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'google_maps_key' => config('services.google_maps.api_key'),
            'vapid_public_key' => config('services.webpush.public_key'),
            'notifications' => fn () => $this->resolveNotifications($request),
        ];
    }

    private function resolveNotifications(Request $request): array
    {
        $user = $request->user();
        if (!$user) {
            return ['unread_count' => 0, 'items' => []];
        }

        try {
            if ($user->isMerchant() && $user->merchant_id) {
                $base = AppNotification::where('scope', 'merchant')
                    ->where('merchant_id', $user->merchant_id);

                return [
                    'unread_count' => (clone $base)->unread()->count(),
                    'items' => (clone $base)->latest()->limit(15)->get()->map(fn (AppNotification $n) => [
                        'id' => $n->id,
                        'category' => $n->category,
                        'title' => $n->title,
                        'body' => $n->body,
                        'action_url' => $n->action_url,
                        'read_at' => $n->read_at?->toIso8601String(),
                        'created_at' => $n->created_at?->toIso8601String(),
                    ])->values(),
                ];
            }

            if ($user->isShopAdmin()) {
                $base = AppNotification::where('scope', 'shop_admin');

                return [
                    'unread_count' => (clone $base)->unread()->count(),
                    'items' => (clone $base)->latest()->limit(15)->get()->map(fn (AppNotification $n) => [
                        'id' => $n->id,
                        'scope' => $n->scope,
                        'category' => $n->category,
                        'title' => $n->title,
                        'body' => $n->body,
                        'action_url' => $n->action_url,
                        'read_at' => $n->read_at?->toIso8601String(),
                        'created_at' => $n->created_at?->toIso8601String(),
                    ])->values(),
                ];
            }

            if ($user->isAdmin()) {
                $base = AppNotification::where('scope', 'admin');

                return [
                    'unread_count' => (clone $base)->unread()->count(),
                    'items' => (clone $base)->latest()->limit(15)->get()->map(fn (AppNotification $n) => [
                        'id' => $n->id,
                        'scope' => $n->scope,
                        'category' => $n->category,
                        'title' => $n->title,
                        'body' => $n->body,
                        'action_url' => $n->action_url,
                        'read_at' => $n->read_at?->toIso8601String(),
                        'created_at' => $n->created_at?->toIso8601String(),
                    ])->values(),
                ];
            }
        } catch (\Throwable $e) {
            return ['unread_count' => 0, 'items' => []];
        }

        return ['unread_count' => 0, 'items' => []];
    }
}