<?php

namespace App\Console\Commands;

use App\Jobs\DispatchMerchantWebhook;
use App\Models\CheckoutSession;
use App\Services\AirtelMoneyService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ReconcilePendingAirtelSessions extends Command
{
    protected $signature = 'airtel:reconcile {--minutes=20 : Lookback window in minutes}';

    protected $description = 'Query Airtel Money for pending checkout sessions and reconcile their status';

    public function handle(AirtelMoneyService $airtel): int
    {
        $minutes = max(1, (int) $this->option('minutes'));

        $sessions = CheckoutSession::where('status', 'pending')
            ->where('payment_method', 'airtel')
            ->whereNotNull('airtel_transaction_id')
            ->where('updated_at', '>=', now()->subMinutes($minutes))
            ->where('updated_at', '<=', now()->subSeconds(10))
            ->orderBy('updated_at')
            ->limit(25)
            ->get();

        if ($sessions->isEmpty()) {
            $this->info('No pending Airtel Money sessions to reconcile.');
            return Command::SUCCESS;
        }

        $confirmed = 0;
        $failed = 0;

        foreach ($sessions as $session) {
            if (!Cache::add("airtel_query_lock_{$session->token}", true, 5)) {
                continue;
            }

            try {
                $query = $airtel->queryTransaction($session->airtel_transaction_id);

                $dispatchedEvent = DB::transaction(function () use ($session, $query) {
                    $locked = CheckoutSession::where('id', $session->id)->lockForUpdate()->first();

                    if (!$locked || $locked->status !== 'pending') {
                        return null;
                    }

                    if ($query['state'] === 'paid') {
                        $locked->markAsPaid('airtel', $query['receipt'] ?? null);
                        Log::info("CheckoutSession {$locked->token} confirmed paid via Airtel cron reconciliation.");
                        return 'payment.succeeded';
                    }

                    if ($query['state'] === 'failed') {
                        $locked->markAsFailed($query['message'] ?? 'Airtel Money payment failed or was cancelled.');
                        Log::warning("CheckoutSession {$locked->token} failed via Airtel cron reconciliation.");
                        return 'payment.failed';
                    }

                    return null;
                });

                if ($dispatchedEvent) {
                    $session->refresh();
                    DispatchMerchantWebhook::dispatch($session, $dispatchedEvent);
                    if ($dispatchedEvent === 'payment.succeeded') {
                        $confirmed++;
                    } else {
                        $failed++;
                    }
                }
            } catch (\Throwable $e) {
                Log::warning("Airtel cron reconciliation error for {$session->token}: " . $e->getMessage());
            }
        }

        $this->info("Airtel reconciliation complete. Confirmed: {$confirmed}, Failed: {$failed}.");

        return Command::SUCCESS;
    }
}