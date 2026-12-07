<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'total_amount',
        'status',
        'failure_reason',
        'payment_method',
        'mpgs_session_id',
        'mpesa_request_id',
        'mpesa_receipt',
        'items',
        'customer',
        'delivery',
        'pickup_location_id',
        'requested_pickup_date',
        'confirmed_pickup_date',
        'schedule_status',
        'schedule_notes',
        'schedule_confirmed_at',
    ];

    protected $casts = [
        'items' => 'array',
        'customer' => 'array',
        'delivery' => 'array',
        'requested_pickup_date' => 'date',
        'confirmed_pickup_date' => 'date',
        'schedule_confirmed_at' => 'datetime',
    ];

    public function pickupLocation(): BelongsTo
    {
        return $this->belongsTo(PickupLocation::class);
    }
}