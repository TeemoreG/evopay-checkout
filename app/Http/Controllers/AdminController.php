<?php

namespace App\Http\Controllers;

use App\Models\AppNotification;
use App\Models\CheckoutSession;
use App\Models\Merchant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class AdminController extends Controller
{
    public function markNotificationRead(AppNotification $notification)
    {
        if ($notification->scope !== 'admin') {
            abort(403);
        }

        $notification->markAsRead();

        return redirect()->back();
    }

    public function markAllNotificationsRead()
    {
        AppNotification::where('scope', 'admin')
            ->unread()
            ->update(['read_at' => now()]);

        return redirect()->back();
    }

    /**
     * Main Admin Home: Merchants & Platform Gateway Overview
     */
    public function merchants()
    {
        $merchantUsers = User::whereNotNull('merchant_id')
            ->get()
            ->keyBy('merchant_id');

        $paidByMerchant = CheckoutSession::where('status', 'paid')
            ->selectRaw('merchant_id, SUM(amount) as paid_volume, COUNT(*) as paid_count')
            ->groupBy('merchant_id')
            ->get()
            ->keyBy('merchant_id');

        $merchants = Merchant::withCount('checkoutSessions')
            ->latest()
            ->get()
            ->map(function ($m) use ($merchantUsers, $paidByMerchant) {
                $user = $merchantUsers->get($m->id);
                $paid = $paidByMerchant->get($m->id);

                return [
                    'id' => $m->id,
                    'name' => $m->name,
                    'slug' => $m->slug,
                    'email' => $m->email,
                    'logo_url' => $m->logo_url,
                    'status' => $m->status,
                    'fee_percent' => (float) $m->fee_percent,
                    'checkout_sessions_count' => $m->checkout_sessions_count,
                    'paid_volume' => (float) ($paid->paid_volume ?? 0),
                    'paid_count' => (int) ($paid->paid_count ?? 0),
                    'has_login' => (bool) $user,
                    'login_email' => $user?->email,
                    'created_at' => $m->created_at?->toIso8601String(),
                ];
            });

        $totalPaidVolume = (float) CheckoutSession::where('status', 'paid')->sum('amount');
        $totalPaidCount = CheckoutSession::where('status', 'paid')->count();

        return Inertia::render('Admin/Merchants', [
            'merchants' => $merchants,
            'stats' => [
                'merchants_count' => $merchants->count(),
                'paid_volume' => $totalPaidVolume,
                'paid_count' => $totalPaidCount,
                'total_sessions' => CheckoutSession::count(),
            ],
        ]);
    }

    /**
     * Global Gateway Transactions across all merchants (Excluding uncompleted/pending drafts, showing paid, failed, refunded)
     */
    public function transactions()
    {
        $sessions = CheckoutSession::with('merchant:id,name,slug,fee_percent')
            ->whereIn('status', ['paid', 'failed', 'refunded'])
            ->latest()
            ->limit(150)
            ->get()
            ->map(function ($s) {
                $feePercent = (float) ($s->merchant?->fee_percent ?? 2.50);
                $amount = (float) $s->amount;
                $feeAmount = round(($amount * $feePercent) / 100, 2);
                $netAmount = round($amount - $feeAmount, 2);

                return [
                    'id' => $s->id,
                    'token' => $s->token,
                    'merchant_name' => $s->merchant?->name ?? 'Unknown',
                    'merchant_reference' => $s->merchant_reference,
                    'amount' => $amount,
                    'fee_percent' => $feePercent,
                    'fee_amount' => $feeAmount,
                    'net_amount' => $netAmount,
                    'currency' => $s->currency ?? 'KES',
                    'status' => $s->status,
                    'payment_method' => $s->payment_method,
                    'mpesa_receipt' => $s->mpesa_receipt,
                    'failure_reason' => $s->failure_reason,
                    'customer' => $s->customer ?? [],
                    'paid_at' => $s->paid_at?->toIso8601String(),
                    'created_at' => $s->created_at->toIso8601String(),
                ];
            });

        return Inertia::render('Admin/Transactions', [
            'sessions' => $sessions,
        ]);
    }

    public function storeMerchant(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8',
            'logo_url' => 'nullable|url|max:2048',
            'webhook_url' => 'nullable|url|max:2048',
            'fee_percent' => 'nullable|numeric|min:0|max:50',
            'mode' => 'required|in:live,test',
        ]);

        $result = DB::transaction(function () use ($data) {
            $slug = Str::slug($data['name']);
            $originalSlug = $slug;
            $counter = 1;
            while (Merchant::where('slug', $slug)->exists()) {
                $slug = $originalSlug . '-' . $counter++;
            }

            $merchant = Merchant::create([
                'name' => $data['name'],
                'slug' => $slug,
                'email' => $data['email'],
                'logo_url' => $data['logo_url'] ?? null,
                'webhook_url' => $data['webhook_url'] ?? null,
                'webhook_secret' => 'whsec_' . Str::random(32),
                'fee_percent' => $data['fee_percent'] ?? 2.50,
                'status' => 'active',
            ]);

            $keys = $merchant->createApiKey('Default API Key', $data['mode']);

            User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => 'merchant',
                'merchant_id' => $merchant->id,
            ]);

            return [
                'merchant' => $merchant,
                'public_key' => $keys['public_key'],
                'secret_key' => $keys['secret_key'],
            ];
        });

        AppNotification::notifyMerchant(
            $result['merchant']->id,
            'system',
            'Welcome to Evopay Checkout',
            'Your merchant account is active. Open Developers to configure your webhook URL.',
            '/merchant/developers'
        );

        return response()->json([
            'status' => 'success',
            'merchant' => $result['merchant'],
            'public_key' => $result['public_key'],
            'secret_key' => $result['secret_key'],
            'login_email' => $data['email'],
        ]);
    }

    public function createMerchantLogin(Request $request, Merchant $merchant)
    {
        $data = $request->validate([
            'email' => 'required|email|max:255',
            'password' => 'required|string|min:8',
        ]);

        $existingByEmail = User::where('email', $data['email'])
            ->where('merchant_id', '!=', $merchant->id)
            ->first();

        if ($existingByEmail) {
            return response()->json([
                'message' => 'That email is already used by another account.',
            ], 422);
        }

        User::updateOrCreate(
            ['merchant_id' => $merchant->id, 'role' => 'merchant'],
            [
                'name' => $merchant->name,
                'email' => $data['email'],
                'password' => $data['password'],
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => "Portal login saved for {$merchant->name}.",
        ]);
    }

    public function toggleMerchantStatus(Merchant $merchant)
    {
        $merchant->update([
            'status' => $merchant->status === 'active' ? 'suspended' : 'active',
        ]);

        return redirect()->back();
    }
}