<?php

namespace App\Http\Controllers;

use App\Jobs\DispatchMerchantWebhook;
use App\Models\ApiKey;
use App\Models\AppNotification;
use App\Models\CheckoutSession;
use App\Models\Merchant;
use App\Models\WebhookDelivery;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class MerchantPortalController extends Controller
{
    private function merchantSummary(Merchant $merchant): array
    {
        return [
            'name' => $merchant->name,
            'slug' => $merchant->slug,
            'email' => $merchant->email,
            'logo_url' => $merchant->logo_url,
            'fee_percent' => (float) $merchant->fee_percent,
            'settlement_details' => $merchant->settlement_details ?? [],
        ];
    }

    private function computeWallet(Merchant $merchant): array
    {
        $paidQuery = CheckoutSession::where('merchant_id', $merchant->id)->where('status', 'paid');
        $grossPaid = (float) (clone $paidQuery)->sum('amount');
        $feePercent = (float) $merchant->fee_percent;
        $totalFees = round(($grossPaid * $feePercent) / 100, 2);

        $withdrawn = (float) DB::table('settlements')
            ->where('merchant_id', $merchant->id)
            ->whereIn('status', ['pending', 'processing', 'completed'])
            ->sum('amount');

        $refunded = (float) DB::table('refunds')
            ->where('merchant_id', $merchant->id)
            ->where('status', 'completed')
            ->sum('amount');

        return [
            'available_balance' => max(0, round($grossPaid - $totalFees - $withdrawn - $refunded, 2)),
            'gross_volume' => $grossPaid,
            'total_fees' => $totalFees,
            'total_withdrawn' => $withdrawn,
            'total_refunded' => $refunded,
            'paid_count' => (clone $paidQuery)->count(),
            'total_count' => CheckoutSession::where('merchant_id', $merchant->id)->count(),
        ];
    }

    private function mapSession(CheckoutSession $s): array
    {
        return [
            'id' => $s->id,
            'token' => $s->token,
            'merchant_reference' => $s->merchant_reference,
            'amount' => (float) $s->amount,
            'currency' => $s->currency,
            'status' => $s->status,
            'payment_method' => $s->payment_method,
            'mpesa_receipt' => $s->mpesa_receipt,
            'failure_reason' => $s->failure_reason,
            'customer' => $s->customer ?? [],
            'metadata' => $s->metadata ?? [],
            'checkout_url' => route('gateway.show', $s->token),
            'expires_at' => $s->expires_at?->toIso8601String(),
            'paid_at' => $s->paid_at?->toIso8601String(),
            'created_at' => $s->created_at->toIso8601String(),
        ];
    }

    public function dashboard(Request $request)
    {
        $merchant = $request->user()->merchant;
        $walletData = $this->computeWallet($merchant);

        // Fetch settled sessions + recent pending sessions without overwriting
        $settledSessions = CheckoutSession::where('merchant_id', $merchant->id)
            ->whereIn('status', ['paid', 'refunded', 'failed'])
            ->latest()
            ->limit(100)
            ->get();

        $pendingSessions = CheckoutSession::where('merchant_id', $merchant->id)
            ->where('status', 'pending')
            ->latest()
            ->limit(50)
            ->get();

        $sessions = $settledSessions
            ->concat($pendingSessions)
            ->sortByDesc(fn ($s) => $s->created_at?->timestamp ?? 0)
            ->values()
            ->map(fn ($s) => $this->mapSession($s));

        $settlements = DB::table('settlements')
            ->where('merchant_id', $merchant->id)
            ->latest()
            ->limit(50)
            ->get()
            ->map(function ($st) {
                $dest = is_string($st->destination)
                    ? json_decode($st->destination, true)
                    : (array) ($st->destination ?? []);

                return [
                    'id' => $st->id,
                    'reference' => $st->reference,
                    'amount' => (float) $st->amount,
                    'currency' => $st->currency ?? 'KES',
                    'channel' => $st->channel,
                    'destination' => is_array($dest) ? $dest : [],
                    'status' => $st->status,
                    'created_at' => Carbon::parse($st->created_at)->toIso8601String(),
                ];
            });

        return Inertia::render('Merchant/Dashboard', [
            'merchant' => $this->merchantSummary($merchant),
            'wallet' => $walletData,
            'stats' => [
                'total_volume' => $walletData['gross_volume'],
                'paid_count' => $walletData['paid_count'],
                'total_count' => $walletData['total_count'],
            ],
            'sessions' => $sessions,
            'settlements' => $settlements,
        ]);
    }

    public function links(Request $request)
    {
        $merchant = $request->user()->merchant;

        $paymentLinks = CheckoutSession::where('merchant_id', $merchant->id)
            ->where('metadata->source', 'payment_link')
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn ($s) => $this->mapSession($s));

        return Inertia::render('Merchant/Links', [
            'merchant' => $this->merchantSummary($merchant),
            'paymentLinks' => $paymentLinks,
        ]);
    }

    public function createPaymentLink(Request $request)
    {
        $merchant = $request->user()->merchant;

        $data = $request->validate([
            'title' => 'required|string|max:120',
            'description' => 'nullable|string|max:255',
            'amount' => 'required|numeric|min:1',
            'customer_name' => 'nullable|string|max:120',
            'customer_phone' => 'nullable|string|max:25',
            'expires_hours' => 'nullable|integer|min:1|max:720',
        ]);

        $customer = array_filter([
            'name' => isset($data['customer_name']) ? trim($data['customer_name']) : null,
            'phone' => !empty($data['customer_phone']) ? preg_replace('/[\s\-]+/', '', trim($data['customer_phone'])) : null,
        ]);

        $expiresHours = (int) ($data['expires_hours'] ?? 168);

        $session = CheckoutSession::create([
            'token' => CheckoutSession::generateToken('live'),
            'merchant_id' => $merchant->id,
            'merchant_reference' => 'PL-' . strtoupper(Str::random(8)),
            'amount' => round((float) $data['amount'], 2),
            'currency' => 'KES',
            'customer' => $customer ?: null,
            'return_url' => null,
            'cancel_url' => null,
            'webhook_url' => $merchant->webhook_url,
            'status' => 'pending',
            'metadata' => [
                'source' => 'payment_link',
                'title' => trim($data['title']),
                'description' => isset($data['description']) && trim($data['description']) !== '' ? trim($data['description']) : null,
            ],
            'expires_at' => now()->addHours($expiresHours),
        ]);

        return response()->json([
            'status' => 'success',
            'payment_link' => $this->mapSession($session),
        ]);
    }

    public function updatePaymentLink(Request $request, CheckoutSession $session)
    {
        $merchant = $request->user()->merchant;

        if ($session->merchant_id !== $merchant->id || ($session->metadata['source'] ?? null) !== 'payment_link') {
            abort(403);
        }

        $data = $request->validate([
            'title' => 'required|string|max:120',
            'description' => 'nullable|string|max:255',
            'amount' => 'required|numeric|min:1',
            'customer_name' => 'nullable|string|max:120',
            'customer_phone' => 'nullable|string|max:25',
        ]);

        $customer = array_filter([
            'name' => isset($data['customer_name']) ? trim($data['customer_name']) : null,
            'phone' => !empty($data['customer_phone']) ? preg_replace('/[\s\-]+/', '', trim($data['customer_phone'])) : null,
        ]);

        $meta = $session->metadata ?? [];
        $meta['title'] = trim($data['title']);
        $meta['description'] = isset($data['description']) && trim($data['description']) !== '' ? trim($data['description']) : null;

        $session->update([
            'amount' => round((float) $data['amount'], 2),
            'customer' => $customer ?: null,
            'metadata' => $meta,
        ]);

        return response()->json([
            'status' => 'success',
            'payment_link' => $this->mapSession($session),
        ]);
    }

    public function destroyPaymentLink(Request $request, CheckoutSession $session)
    {
        $merchant = $request->user()->merchant;

        if ($session->merchant_id !== $merchant->id || ($session->metadata['source'] ?? null) !== 'payment_link') {
            abort(403);
        }

        $session->delete();

        return redirect()->back()->with('success', 'Payment link deleted.');
    }

    public function payouts(Request $request)
    {
        $merchant = $request->user()->merchant;
        $walletData = $this->computeWallet($merchant);

        $settlements = DB::table('settlements')
            ->where('merchant_id', $merchant->id)
            ->latest()
            ->limit(50)
            ->get();

        return Inertia::render('Merchant/Payouts', [
            'merchant' => $this->merchantSummary($merchant),
            'wallet' => $walletData,
            'settlements' => $settlements,
        ]);
    }

    public function updatePayoutMethods(Request $request)
    {
        $merchant = $request->user()->merchant;

        $data = $request->validate([
            'default_channel' => 'required|in:mpesa,airtel,bank',
            'mpesa_phone' => 'nullable|string|max:20',
            'airtel_phone' => 'nullable|string|max:20',
            'bank_name' => 'nullable|string|max:100',
            'bank_account_number' => 'nullable|string|max:50',
            'bank_account_name' => 'nullable|string|max:100',
        ]);

        $details = (array) ($merchant->settlement_details ?? []);
        $details['default_channel'] = $data['default_channel'];

        if (!empty($data['mpesa_phone'])) {
            $details['mpesa_phone'] = preg_replace('/[\s\-]+/', '', $data['mpesa_phone']);
            $details['phone'] = $details['mpesa_phone']; // backwards-compatibility
        }
        if (!empty($data['airtel_phone'])) {
            $details['airtel_phone'] = preg_replace('/[\s\-]+/', '', $data['airtel_phone']);
        }
        if (!empty($data['bank_name'])) {
            $details['bank_name'] = trim($data['bank_name']);
        }
        if (!empty($data['bank_account_number'])) {
            $details['bank_account_number'] = trim($data['bank_account_number']);
            $details['account_number'] = $details['bank_account_number']; // backwards-compatibility
        }
        if (!empty($data['bank_account_name'])) {
            $details['bank_account_name'] = trim($data['bank_account_name']);
        }

        $merchant->update(['settlement_details' => $details]);

        return redirect()->back()->with('success', 'Payout methods updated successfully.');
    }

    public function profile(Request $request)
    {
        $merchant = $request->user()->merchant;
        $walletData = $this->computeWallet($merchant);

        return Inertia::render('Merchant/Profile', [
            'merchant' => $this->merchantSummary($merchant),
            'wallet' => $walletData,
            'stats' => [
                'paid_count' => $walletData['paid_count'],
                'total_count' => $walletData['total_count'],
            ],
        ]);
    }

    public function updateProfile(Request $request)
    {
        $merchant = $request->user()->merchant;

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'logo_url' => 'nullable|url|max:2048',
        ]);

        $merchant->update([
            'name' => trim($data['name']),
            'email' => isset($data['email']) && trim($data['email']) !== '' ? trim($data['email']) : null,
            'logo_url' => isset($data['logo_url']) && trim($data['logo_url']) !== '' ? trim($data['logo_url']) : null,
        ]);

        $request->user()->update(['name' => $merchant->name]);

        return redirect()->back()->with('success', 'Profile updated successfully.');
    }

    public function withdraw(Request $request)
    {
        $merchant = $request->user()->merchant;

        $data = $request->validate([
            'amount' => 'required|numeric|min:100',
            'channel' => 'required|in:mpesa,airtel,bank',
            'phone' => 'required_if:channel,mpesa,airtel|nullable|string|max:20',
            'bank_name' => 'required_if:channel,bank|nullable|string|max:100',
            'account_number' => 'required_if:channel,bank|nullable|string|max:50',
        ]);

        $available = $this->computeWallet($merchant)['available_balance'];

        if ((float) $data['amount'] > $available) {
            return back()->withErrors([
                'amount' => 'Requested withdrawal exceeds your available wallet balance of KES ' . number_format($available, 2),
            ]);
        }

        $destination = match ($data['channel']) {
            'mpesa', 'airtel' => ['phone' => preg_replace('/[\s\-]+/', '', $data['phone'])],
            'bank' => ['bank_name' => $data['bank_name'], 'account_number' => $data['account_number']],
        };

        $reference = 'SET-' . strtoupper(Str::random(8));
        $amount = round((float) $data['amount'], 2);

        DB::table('settlements')->insert([
            'merchant_id' => $merchant->id,
            'amount' => $amount,
            'currency' => 'KES',
            'channel' => $data['channel'],
            'destination' => json_encode($destination),
            'status' => 'pending',
            'reference' => $reference,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AppNotification::notifyMerchant(
            $merchant->id,
            'payout',
            'Withdrawal Requested',
            "Your payout request {$reference} for KES " . number_format($amount, 2) . ' via ' . strtoupper($data['channel']) . ' has been queued.',
            '/merchant/payouts',
            ['reference' => $reference, 'amount' => $amount]
        );

        AppNotification::notifyAdmin(
            'payout',
            'New Merchant Withdrawal',
            "{$merchant->name} requested a payout of KES " . number_format($amount, 2) . " ({$reference}).",
            '/admin/transactions',
            ['merchant_id' => $merchant->id, 'reference' => $reference],
            'admin'
        );

        return redirect()->back()->with('success', 'Withdrawal request submitted for settlement.');
    }

    public function refund(Request $request, CheckoutSession $session)
    {
        $merchant = $request->user()->merchant;

        if ($session->merchant_id !== $merchant->id) {
            abort(403);
        }

        if ($session->status !== 'paid') {
            return back()->withErrors(['refund' => 'Only fully paid sessions can be refunded.']);
        }

        $data = $request->validate([
            'reason' => 'nullable|string|max:255',
        ]);

        DB::transaction(function () use ($merchant, $session, $data) {
            $session->update([
                'status' => 'refunded',
                'failure_reason' => $data['reason'] ?? 'Refund issued by merchant.',
            ]);

            DB::table('refunds')->insert([
                'merchant_id' => $merchant->id,
                'checkout_session_id' => $session->id,
                'amount' => $session->amount,
                'currency' => $session->currency,
                'reason' => $data['reason'] ?? 'Merchant initiated refund',
                'status' => 'completed',
                'reference' => 'REF-' . strtoupper(Str::random(8)),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DispatchMerchantWebhook::dispatch($session, 'payment.refunded');
        });

        AppNotification::notifyMerchant(
            $merchant->id,
            'payment',
            'Refund Issued',
            "Refund of {$session->currency} " . number_format((float) $session->amount, 2) . " completed for {$session->merchant_reference}.",
            '/merchant',
            ['token' => $session->token, 'reference' => $session->merchant_reference]
        );

        return redirect()->back()->with('success', "Session {$session->merchant_reference} has been refunded.");
    }

    public function developers(Request $request)
    {
        $merchant = $request->user()->merchant;

        $apiKeys = $merchant->apiKeys()
            ->latest()
            ->get()
            ->map(fn ($k) => [
                'id' => $k->id,
                'name' => $k->name,
                'public_key' => $k->public_key,
                'secret_key_prefix' => $k->secret_key_prefix,
                'mode' => $k->mode,
                'is_active' => $k->is_active,
                'last_used_at' => $k->last_used_at?->toIso8601String(),
                'created_at' => $k->created_at->toIso8601String(),
            ]);

        $deliveries = WebhookDelivery::with('checkoutSession:id,token,merchant_reference')
            ->where('merchant_id', $merchant->id)
            ->latest()
            ->limit(30)
            ->get()
            ->map(fn ($d) => [
                'id' => $d->id,
                'event' => $d->event,
                'url' => $d->url,
                'response_code' => $d->response_code,
                'error' => $d->error,
                'attempts' => $d->attempts,
                'delivered_at' => $d->delivered_at?->toIso8601String(),
                'created_at' => $d->created_at->toIso8601String(),
                'merchant_reference' => $d->checkoutSession?->merchant_reference,
                'session_token' => $d->checkoutSession?->token,
            ]);

        return Inertia::render('Merchant/Developers', [
            'merchant' => [
                'name' => $merchant->name,
                'email' => $merchant->email,
                'logo_url' => $merchant->logo_url,
                'webhook_url' => $merchant->webhook_url,
                'webhook_secret' => $merchant->webhook_secret,
                'default_return_url' => $merchant->default_return_url,
                'default_cancel_url' => $merchant->default_cancel_url,
            ],
            'apiKeys' => $apiKeys,
            'deliveries' => $deliveries,
        ]);
    }

    public function updateSettings(Request $request)
    {
        $merchant = $request->user()->merchant;

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'logo_url' => 'nullable|url|max:2048',
            'webhook_url' => 'nullable|url|max:2048',
            'default_return_url' => 'nullable|url|max:2048',
            'default_cancel_url' => 'nullable|url|max:2048',
        ]);

        $merchant->update($data);

        return redirect()->back()->with('success', 'Merchant settings updated.');
    }

    public function createApiKey(Request $request)
    {
        $merchant = $request->user()->merchant;

        $data = $request->validate([
            'name' => 'required|string|max:100',
            'mode' => 'required|in:live,test',
        ]);

        $keys = $merchant->createApiKey($data['name'], $data['mode']);

        return response()->json([
            'status' => 'success',
            'public_key' => $keys['public_key'],
            'secret_key' => $keys['secret_key'],
        ]);
    }

    public function revokeApiKey(Request $request, ApiKey $apiKey)
    {
        $merchant = $request->user()->merchant;

        if ($apiKey->merchant_id !== $merchant->id) {
            abort(403);
        }

        $apiKey->update(['is_active' => false]);

        return redirect()->back();
    }

    public function rotateWebhookSecret(Request $request)
    {
        $merchant = $request->user()->merchant;
        $newSecret = 'whsec_' . Str::random(32);
        $merchant->update(['webhook_secret' => $newSecret]);

        return response()->json([
            'status' => 'success',
            'webhook_secret' => $newSecret,
        ]);
    }

    public function retryWebhook(Request $request, WebhookDelivery $delivery)
    {
        $merchant = $request->user()->merchant;

        if ($delivery->merchant_id !== $merchant->id || !$delivery->checkoutSession) {
            abort(403);
        }

        DispatchMerchantWebhook::dispatch($delivery->checkoutSession, $delivery->event);

        return redirect()->back();
    }

    public function markNotificationRead(Request $request, AppNotification $notification)
    {
        $merchant = $request->user()->merchant;

        if ($notification->scope !== 'merchant' || $notification->merchant_id !== $merchant->id) {
            abort(403);
        }

        $notification->markAsRead();

        return redirect()->back();
    }

    public function markAllNotificationsRead(Request $request)
    {
        $merchant = $request->user()->merchant;

        AppNotification::where('scope', 'merchant')
            ->where('merchant_id', $merchant->id)
            ->unread()
            ->update(['read_at' => now()]);

        return redirect()->back();
    }
}