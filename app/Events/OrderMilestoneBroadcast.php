<?php

namespace App\Events;

use App\Models\Order;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrderMilestoneBroadcast implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public array $orderData;
    public string $eventTitle;
    public string $eventBody;

    public function __construct(Order $order, string $title, string $body)
    {
        $this->orderData = [
            'order_number' => $order->order_number,
            'total_amount' => (float) $order->total_amount,
            'status' => $order->status,
            'schedule_status' => $order->schedule_status,
            'customer_name' => $order->customer['name'] ?? 'Customer',
            'pickup_location' => $order->delivery['pickup_location_name'] ?? 'Depot',
        ];
        $this->eventTitle = $title;
        $this->eventBody = $body;
    }

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('shop-admin.notifications'),
            new PrivateChannel('admin.notifications'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'order.milestone';
    }
}