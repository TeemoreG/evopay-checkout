<?php

namespace App\Console\Commands;

use App\Models\CheckoutSession;
use App\Models\Order;
use Illuminate\Console\Command;

class ReconcilePaidOrdersCommand extends Command
{
    protected $signature = 'orders:reconcile-paid {--dry-run : Preview changes without updating records}';

    protected $description = 'Reconcile orders whose Evopay CheckoutSession is paid (fixes card orders marked cancelled/pending)';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');

        $orders = Order::whereIn('status', ['pending', 'cancelled', 'failed'])
            ->orderBy('id')
            ->get();

        $fixed = 0;

        foreach ($orders as $order) {
            $paidSession = CheckoutSession::where('merchant_reference', $order->order_number)
                ->where('status', 'paid')
                ->latest('paid_at')
                ->first();

            if (!$paidSession) {
                continue;
            }

            $this->line(sprintf(
                '%s %s: orders.status (%s -> paid), method (%s), amount (KSh %s)',
                $dryRun ? '[DRY RUN]' : '[FIXED]',
                $order->order_number,
                $order->status,
                $paidSession->payment_method ?? 'evopay',
                number_format((float) $order->total_amount, 2)
            ));

            if (!$dryRun) {
                $order->update([
                    'status' => 'paid',
                    'payment_method' => $paidSession->payment_method ?? $order->payment_method,
                    'mpesa_receipt' => $paidSession->mpesa_receipt ?? $order->mpesa_receipt,
                    'failure_reason' => null,
                ]);
            }

            $fixed++;
        }

        $this->info($dryRun
            ? "Dry run complete. {$fixed} order(s) would be reconciled."
            : "Reconciliation complete. {$fixed} order(s) updated to paid.");

        return self::SUCCESS;
    }
}