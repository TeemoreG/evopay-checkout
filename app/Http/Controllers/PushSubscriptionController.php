<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\PushSubscription;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    public function subscribe(Request $request): JsonResponse
    {
        $user = $request->user();
        $scope = $this->resolveScope($user);

        if (!$scope) {
            return response()->json(['message' => 'Push notifications are not enabled for this role.'], 403);
        }

        $data = $request->validate([
            'endpoint' => 'required|url|max:2000',
            'keys' => 'required|array',
            'keys.p256dh' => 'required|string|max:255',
            'keys.auth' => 'required|string|max:255',
            'contentEncoding' => 'nullable|string|max:30',
        ]);

        $endpointHash = hash('sha256', $data['endpoint']);

        $subscription = PushSubscription::updateOrCreate(
            ['endpoint_hash' => $endpointHash],
            [
                'user_id' => $user->id,
                'scope' => $scope,
                'merchant_id' => $scope === 'merchant' ? $user->merchant_id : null,
                'endpoint' => $data['endpoint'],
                'public_key' => $data['keys']['p256dh'],
                'auth_token' => $data['keys']['auth'],
                'content_encoding' => $data['contentEncoding'] ?? 'aesgcm',
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
                'last_used_at' => now(),
            ]
        );

        return response()->json([
            'status' => 'subscribed',
            'id' => $subscription->id,
        ]);
    }

    public function unsubscribe(Request $request): JsonResponse
    {
        $data = $request->validate([
            'endpoint' => 'required|string|max:2000',
        ]);

        PushSubscription::where('user_id', $request->user()->id)
            ->where('endpoint_hash', hash('sha256', $data['endpoint']))
            ->delete();

        return response()->json(['status' => 'unsubscribed']);
    }

    public function poll(Request $request): JsonResponse
    {
        $user = $request->user();
        $scope = $this->resolveScope($user);

        if (!$scope) {
            return response()->json([
                'unread_count' => 0,
                'latest_id' => 0,
                'items' => [],
                'new_items' => [],
            ]);
        }

        $base = AppNotification::where('scope', $scope);
        if ($scope === 'merchant') {
            $base->where('merchant_id', $user->merchant_id);
        }

        $sinceId = max(0, (int) $request->query('since_id', 0));
        $unreadCount = (clone $base)->unread()->count();
        $latestItems = (clone $base)->latest()->limit(15)->get();

        $mapItem = fn (AppNotification $n) => [
            'id' => $n->id,
            'scope' => $n->scope,
            'category' => $n->category,
            'title' => $n->title,
            'body' => $n->body,
            'action_url' => $n->action_url,
            'read_at' => $n->read_at?->toIso8601String(),
            'created_at' => $n->created_at?->toIso8601String(),
        ];

        $newItems = $sinceId > 0
            ? (clone $base)->where('id', '>', $sinceId)->unread()->latest()->limit(5)->get()->map($mapItem)->values()
            : collect();

        return response()->json([
            'unread_count' => $unreadCount,
            'latest_id' => (int) ($latestItems->first()?->id ?? 0),
            'items' => $latestItems->map($mapItem)->values(),
            'new_items' => $newItems,
        ]);
    }

    private function resolveScope($user): ?string
    {
        if (!$user) {
            return null;
        }
        if ($user->isAdmin()) {
            return 'admin';
        }
        if ($user->isShopAdmin()) {
            return 'shop_admin';
        }
        if ($user->isMerchant() && $user->merchant_id) {
            return 'merchant';
        }
        return null;
    }
}