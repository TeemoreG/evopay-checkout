<?php

namespace App\Console\Commands;

use App\Models\AppNotification;
use App\Models\Order;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class NotifyUncollectedOrders extends Command
{
    protected $signature = 'orders:notify-uncollected';

    protected $description = 'Notify store admin about paid orders whose pickup date has arrived or passed without collection';

    public function handle(): int
    {
        $created = self::runCheck();
        $this->info("Uncollected order check complete. Created {$created} new notification(s).");

        return self::SUCCESS;
    }

    /**
     * Reusable check callable from both Artisan Scheduler and AdminController fallback.
     */
    public static function runCheck(): int
    {
        $today = now()->toDateString();
        $createdCount = 0;

        $activeOrders = Order::whereIn('status', ['paid', 'picked_up'])
            ->latest()
            ->limit(250)
            ->get();

        foreach ($activeOrders as $order) {
            $pickupDate = $order->confirmed_pickup_date?->toDateString()
                ?? $order->requested_pickup_date?->toDateString()
                ?? ($order->delivery['pickup_date'] ?? null);

            if (!$pickupDate || $pickupDate > $today) {
                continue;
            }

            // Avoid duplicate alerts for the same order on the same day
            $alreadyNotifiedToday = AppNotification::where('scope', 'shop_admin')
                ->where('category', 'uncollected')
                ->where('metadata->order_number', $order->order_number)
                ->whereDate('created_at', $today)
                ->exists();

            if ($alreadyNotifiedToday) {
                continue;
            }

            $isOverdue = $pickupDate < $today;
            $customerName = $order->customer['name'] ?? 'Customer';
            $customerPhone = $order->customer['phone'] ?? 'No phone';
            $depotName = $order->delivery['pickup_location_name'] ?? 'Pickup Depot';
            $formattedDate = date('d M Y', strtotime($pickupDate));
            $amount = number_format((float) $order->total_amount, 0);

            $title = $isOverdue
                ? "Overdue Uncollected · {$order->order_number}"
                : "Pickup Due Today · {$order->order_number}";

            $body = $isOverdue
                ? "{$customerName} ({$customerPhone}) has not collected KSh {$amount} order scheduled for {$formattedDate} at {$depotName}."
                : "{$customerName} ({$customerPhone}) is scheduled to collect KSh {$amount} today ({$formattedDate}) at {$depotName}.";

            try {
                AppNotification::notifyAdmin(
                    'uncollected',
                    $title,
                    $body,
                    '/admin/schedule',
                    [
                        'order_number' => $order->order_number,
                        'pickup_date' => $pickupDate,
                        'is_overdue' => $isOverdue,
                    ],
                    'shop_admin'
                );
                $createdCount++;
            } catch (\Throwable $e) {
                Log::warning("Failed creating uncollected alert for {$order->order_number}: " . $e->getMessage());
            }
        }

        return $createdCount;
    }
}