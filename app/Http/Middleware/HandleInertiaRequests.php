<?php

namespace App\Http\Middleware;

use App\Models\AppNotification;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'google_maps_key' => config('services.google_maps.api_key'),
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

            if ($user->isAdmin()) {
                $base = AppNotification::whereIn('scope', ['admin', 'shop_admin']);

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