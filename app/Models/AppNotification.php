<?php

namespace App\Models;

use App\Services\WebPushService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Log;

class AppNotification extends Model
{
    protected $fillable = [
        'scope',
        'merchant_id',
        'user_id',
        'category',
        'title',
        'body',
        'action_url',
        'metadata',
        'read_at',
    ];

    protected $casts = [
        'metadata' => 'array',
        'read_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::created(function (AppNotification $notification) {
            try {
                app(WebPushService::class)->sendForNotification($notification);
            } catch (\Throwable $e) {
                Log::warning('WebPush dispatch error: ' . $e->getMessage());
            }
        });
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeUnread(Builder $query): Builder
    {
        return $query->whereNull('read_at');
    }

    public function markAsRead(): void
    {
        if (is_null($this->read_at)) {
            $this->update(['read_at' => now()]);
        }
    }

    public static function notifyMerchant(
        int $merchantId,
        string $category,
        string $title,
        string $body,
        ?string $actionUrl = null,
        array $metadata = []
    ): self {
        return self::create([
            'scope' => 'merchant',
            'merchant_id' => $merchantId,
            'category' => $category,
            'title' => $title,
            'body' => $body,
            'action_url' => $actionUrl,
            'metadata' => $metadata,
        ]);
    }

    public static function notifyAdmin(
        string $category,
        string $title,
        string $body,
        ?string $actionUrl = null,
        array $metadata = [],
        string $scope = 'admin'
    ): self {
        return self::create([
            'scope' => $scope,
            'category' => $category,
            'title' => $title,
            'body' => $body,
            'action_url' => $actionUrl,
            'metadata' => $metadata,
        ]);
    }
}