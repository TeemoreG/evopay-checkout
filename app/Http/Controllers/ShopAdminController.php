<?php

namespace App\Http\Controllers;

use App\Console\Commands\NotifyUncollectedOrders;
use App\Mail\OrderConfirmationMail;
use App\Models\AppNotification;
use App\Models\NotificationLog;
use App\Models\Order;
use App\Models\PickupLocation;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\Setting;
use App\Services\TiaraSmsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ShopAdminController extends Controller
{
    private function getUnitMeasurements(): array
    {
        $default = ['piece', 'bag', 'wheelbarrow', 'pickup', 'lorry', 'tonne'];
        $raw = Setting::get('unit_measurements');

        if (!$raw) {
            return $default;
        }

        $decoded = json_decode($raw, true);
        return is_array($decoded) && count($decoded) > 0 ? $decoded : $default;
    }

    private function checkUncollectedOrdersOnce(): void
    {
        try {
            Cache::remember('uncollected_orders_check_' . now()->toDateString(), now()->addMinutes(30), function () {
                return NotifyUncollectedOrders::runCheck();
            });
        } catch (\Throwable $e) {
            Log::warning('Cached uncollected check skipped: ' . $e->getMessage());
        }
    }

    public function markNotificationRead(AppNotification $notification)
    {
        if ($notification->scope !== 'shop_admin') {
            abort(403);
        }

        $notification->markAsRead();

        return redirect()->back();
    }

    public function markAllNotificationsRead()
    {
        AppNotification::where('scope', 'shop_admin')
            ->unread()
            ->update(['read_at' => now()]);

        return redirect()->back();
    }

    public function index()
    {
        $products = Product::with(['units.priceBreaks'])->latest()->get();

        return Inertia::render('Admin/Index', [
            'products' => $products,
            'unit_measurements' => $this->getUnitMeasurements(),
        ]);
    }

    public function orders()
    {
        $this->checkUncollectedOrdersOnce();

        $orders = Order::with('pickupLocation')
            ->whereIn('status', ['paid', 'picked_up', 'delivered', 'cancelled'])
            ->latest()
            ->limit(150)
            ->get();

        $pickupLocations = PickupLocation::orderBy('id')->get();

        return Inertia::render('Admin/Orders', [
            'orders' => $orders,
            'pickup_locations' => $pickupLocations,
        ]);
    }

    public function schedule()
    {
        $this->checkUncollectedOrdersOnce();

        $orders = Order::with('pickupLocation')
            ->whereIn('status', ['paid', 'picked_up'])
            ->latest()
            ->limit(100)
            ->get();

        return Inertia::render('Admin/Schedule', [
            'orders' => $orders,
        ]);
    }

    public function updateOrderStatus(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => 'required|in:picked_up,delivered,cancelled',
        ]);

        if ($order->status === 'pending' || $order->status === 'failed') {
            return back()->withErrors([
                'status' => 'Pending/unpaid orders cannot be updated manually. Payment must be confirmed automatically by Evopay Gateway.',
            ]);
        }

        $previousStatus = $order->status;
        $order->update(['status' => $data['status']]);

        if ($previousStatus !== $data['status'] && in_array($data['status'], ['picked_up', 'delivered', 'cancelled'], true)) {
            $phone = $order->customer['phone'] ?? null;
            if ($phone) {
                $depotName = $order->delivery['pickup_location_name'] ?? 'our pickup depot';
                $receiptUrl = route('shop.receipt.show', ['order' => $order->order_number]);
                $msg = match ($data['status']) {
                    'picked_up' => "Nyumba Cement: Order {$order->order_number} is ready for collection at {$depotName}. Receipt: {$receiptUrl}",
                    'delivered' => "Nyumba Cement: Order {$order->order_number} has been marked collected. Thank you for choosing us! Receipt: {$receiptUrl}",
                    'cancelled' => "Nyumba Cement: Order {$order->order_number} has been cancelled. Contact support if you need assistance.",
                };

                try {
                    app(TiaraSmsService::class)->sendSms($phone, $msg, "status-{$order->order_number}", [
                        'event' => "order.{$data['status']}",
                        'order_id' => $order->id,
                    ]);
                } catch (\Throwable $e) {
                    Log::warning("Order status SMS failed for {$order->order_number}: " . $e->getMessage());
                }
            }
        }

        return redirect()->back()->with('success', 'Order status updated successfully.');
    }

    public function updateOrderSchedule(Request $request, Order $order)
    {
        $data = $request->validate([
            'confirmed_pickup_date' => 'required|date|after_or_equal:today',
            'schedule_status' => 'required|in:confirmed,rescheduled',
            'schedule_notes' => 'nullable|string|max:500',
        ]);

        if (!in_array($order->status, ['paid', 'picked_up'], true)) {
            return back()->withErrors([
                'schedule_status' => 'Only verified paid orders can be scheduled for collection.',
            ]);
        }

        $delivery = $order->delivery ?? [];
        $delivery['confirmed_pickup_date'] = $data['confirmed_pickup_date'];
        $delivery['schedule_status'] = $data['schedule_status'];
        $delivery['schedule_notes'] = $data['schedule_notes'] ?? null;

        $order->update([
            'confirmed_pickup_date' => $data['confirmed_pickup_date'],
            'schedule_status' => $data['schedule_status'],
            'schedule_notes' => $data['schedule_notes'] ?? null,
            'schedule_confirmed_at' => now(),
            'delivery' => $delivery,
        ]);

        $fresh = $order->fresh();
        $formattedDate = date('D, d M Y', strtotime($data['confirmed_pickup_date']));
        $depotName = $fresh->delivery['pickup_location_name'] ?? 'Pickup Depot';
        $receiptUrl = route('shop.receipt.show', ['order' => $fresh->order_number]);

        if (!empty($fresh->customer['phone'])) {
            $verb = $data['schedule_status'] === 'rescheduled' ? 'rescheduled to' : 'confirmed for';
            $noteSuffix = !empty($data['schedule_notes']) ? " Note: {$data['schedule_notes']}." : '';
            $smsText = "Nyumba Cement: Collection for {$fresh->order_number} at {$depotName} is {$verb} {$formattedDate}.{$noteSuffix} Receipt: {$receiptUrl}";

            try {
                app(TiaraSmsService::class)->sendSms($fresh->customer['phone'], $smsText, "sched-{$fresh->order_number}", [
                    'event' => "schedule.{$data['schedule_status']}",
                    'order_id' => $fresh->id,
                ]);
            } catch (\Throwable $e) {
                Log::warning("Schedule SMS failed for {$fresh->order_number}: " . $e->getMessage());
            }
        }

        if (!empty($fresh->customer['email'])) {
            $subject = ($data['schedule_status'] === 'rescheduled' ? 'Collection Date Updated' : 'Collection Confirmed') . " · {$fresh->order_number}";
            try {
                Mail::to($fresh->customer['email'])->send(new OrderConfirmationMail($fresh));
                NotificationLog::create([
                    'channel' => 'email',
                    'recipient' => $fresh->customer['email'],
                    'subject' => $subject,
                    'message' => "Collection {$data['schedule_status']} for {$formattedDate} at {$depotName}.",
                    'event' => "schedule.{$data['schedule_status']}",
                    'status' => 'sent',
                    'provider' => 'laravel_mail',
                    'order_id' => $fresh->id,
                    'sent_at' => now(),
                ]);
            } catch (\Throwable $e) {
                Log::warning("Schedule email failed for {$fresh->order_number}: " . $e->getMessage());
                NotificationLog::create([
                    'channel' => 'email',
                    'recipient' => $fresh->customer['email'],
                    'subject' => $subject,
                    'message' => "Collection {$data['schedule_status']} for {$formattedDate} at {$depotName}.",
                    'event' => "schedule.{$data['schedule_status']}",
                    'status' => 'failed',
                    'provider' => 'laravel_mail',
                    'error' => $e->getMessage(),
                    'order_id' => $fresh->id,
                ]);
            }
        }

        return redirect()->back()->with('success', "Collection date {$data['schedule_status']} for {$formattedDate}.");
    }

    public function storeProduct(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string',
            'weight' => 'nullable|numeric|min:0',
            'short_description' => 'nullable|string',
            'units' => 'array',
            'units.*.unit_type' => 'required|string',
            'units.*.label' => 'required|string',
            'units.*.price' => 'required|numeric|min:1',
        ]);

        $product = Product::create([
            'name' => $request->name,
            'slug' => Str::slug($request->name) . '-' . rand(100, 999),
            'sku' => 'SKU-' . rand(10000, 99999),
            'category' => $request->category,
            'weight' => $request->weight ?? 0,
            'short_description' => $request->short_description ?? '',
            'image_url' => $request->image_url ?? '',
            'is_active' => true,
        ]);

        if ($request->has('units') && is_array($request->units)) {
            foreach ($request->units as $unitData) {
                $unit = ProductUnit::create([
                    'product_id' => $product->id,
                    'unit_type' => $unitData['unit_type'],
                    'label' => $unitData['label'],
                    'base_qty_in_bags' => 1,
                    'min_qty' => 1,
                    'step_qty' => 1,
                    'requires_quote' => false,
                    'is_active' => true,
                ]);

                $unit->priceBreaks()->create([
                    'min_qty' => 1,
                    'max_qty' => null,
                    'unit_price' => $unitData['price'],
                    'is_active' => true,
                ]);
            }
        }

        return redirect()->back()->with('success', 'Product created successfully!');
    }

    public function updateProduct(Request $request, Product $product)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string',
            'weight' => 'nullable|numeric|min:0',
            'short_description' => 'nullable|string',
            'units' => 'array',
        ]);

        $product->update([
            'name' => $request->name,
            'slug' => Str::slug($request->name) . '-' . $product->id,
            'category' => $request->category,
            'weight' => $request->weight ?? 0,
            'short_description' => $request->short_description ?? '',
            'image_url' => $request->image_url ?? '',
        ]);

        if ($request->has('units') && is_array($request->units)) {
            $existingUnitIds = collect($request->units)->pluck('id')->filter()->toArray();
            $product->units()->whereNotIn('id', $existingUnitIds)->delete();

            foreach ($request->units as $unitData) {
                if (isset($unitData['id']) && $unitData['id']) {
                    $unit = $product->units()->find($unitData['id']);
                    if ($unit) {
                        $unit->update([
                            'unit_type' => $unitData['unit_type'],
                            'label' => $unitData['label'],
                        ]);

                        $unit->priceBreaks()->delete();
                        $unit->priceBreaks()->create([
                            'min_qty' => 1,
                            'max_qty' => null,
                            'unit_price' => $unitData['price'],
                            'is_active' => true,
                        ]);
                    }
                } else {
                    $newUnit = $product->units()->create([
                        'unit_type' => $unitData['unit_type'],
                        'label' => $unitData['label'],
                        'base_qty_in_bags' => 1,
                        'min_qty' => 1,
                        'step_qty' => 1,
                        'requires_quote' => false,
                        'is_active' => true,
                    ]);
                    $newUnit->priceBreaks()->create([
                        'min_qty' => 1,
                        'max_qty' => null,
                        'unit_price' => $unitData['price'],
                        'is_active' => true,
                    ]);
                }
            }
        }

        return redirect()->back()->with('success', 'Product updated successfully!');
    }

    public function destroyProduct(Product $product)
    {
        $product->delete();
        return redirect()->back()->with('success', 'Product deleted successfully!');
    }

    public function settings()
    {
        return Inertia::render('Admin/Settings', [
            'hq_lat' => Setting::get('hq_lat', '-1.2674'),
            'hq_lng' => Setting::get('hq_lng', '36.7704'),
            'price_per_kg' => Setting::get('price_per_kg', '20'),
            'price_per_km' => Setting::get('price_per_km', '50'),
            'free_radius_km' => Setting::get('free_radius_km', '3'),
            'unit_measurements' => $this->getUnitMeasurements(),
            'pickup_locations' => PickupLocation::orderBy('id')->get(),
            'shop_name' => Setting::get('shop_name', 'Nyumba Cement'),
            'shop_logo_url' => Setting::get('shop_logo_url', ''),
            'shop_support_phone' => Setting::get('shop_support_phone', '+254 790 200 200'),
            'shop_support_email' => Setting::get('shop_support_email', 'sales@tuffsteel.co.ke'),
        ]);
    }

    public function updateSettings(Request $request)
    {
        $request->validate([
            'unit_measurements' => 'nullable|array',
            'unit_measurements.*' => 'required|string|max:50',
            'shop_name' => 'nullable|string|max:120',
            'shop_logo_url' => 'nullable|url|max:2048',
            'shop_support_phone' => 'nullable|string|max:40',
            'shop_support_email' => 'nullable|email|max:120',
        ]);

        if ($request->has('shop_name')) {
            Setting::set('shop_name', trim((string) $request->shop_name) ?: 'Nyumba Cement');
        }
        if ($request->has('shop_logo_url')) {
            Setting::set('shop_logo_url', trim((string) $request->shop_logo_url));
        }
        if ($request->has('shop_support_phone')) {
            Setting::set('shop_support_phone', trim((string) $request->shop_support_phone));
        }
        if ($request->has('shop_support_email')) {
            Setting::set('shop_support_email', trim((string) $request->shop_support_email));
        }

        if ($request->has('unit_measurements')) {
            $cleaned = collect($request->unit_measurements)
                ->map(fn ($u) => strtolower(trim($u)))
                ->filter()
                ->unique()
                ->values()
                ->all();

            Setting::set('unit_measurements', json_encode($cleaned));
        }

        return redirect()->back()->with('success', 'Settings updated successfully!');
    }

    public function storePickupLocation(Request $request)
    {
        $data = $request->validate([
            'company_name' => 'required|string|max:150',
            'name' => 'required|string|max:200',
            'subtitle' => 'nullable|string|max:255',
            'address' => 'required|string|max:255',
            'google_maps_url' => 'required|url|max:2048',
            'contact_phone' => 'nullable|string|max:30',
            'operating_hours' => 'nullable|string|max:255',
            'is_active' => 'boolean',
        ]);

        $baseSlug = Str::slug($data['name'], '_');
        $slug = $baseSlug;
        $counter = 1;
        while (PickupLocation::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '_' . $counter++;
        }

        PickupLocation::create([
            'company_name' => trim($data['company_name']),
            'name' => trim($data['name']),
            'slug' => $slug,
            'subtitle' => isset($data['subtitle']) ? trim($data['subtitle']) : null,
            'address' => trim($data['address']),
            'google_maps_url' => trim($data['google_maps_url']),
            'contact_phone' => isset($data['contact_phone']) ? trim($data['contact_phone']) : null,
            'operating_hours' => isset($data['operating_hours']) ? trim($data['operating_hours']) : null,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('success', 'Pickup depot added successfully.');
    }

    public function updatePickupLocation(Request $request, PickupLocation $pickupLocation)
    {
        $data = $request->validate([
            'company_name' => 'required|string|max:150',
            'name' => 'required|string|max:200',
            'subtitle' => 'nullable|string|max:255',
            'address' => 'required|string|max:255',
            'google_maps_url' => 'required|url|max:2048',
            'contact_phone' => 'nullable|string|max:30',
            'operating_hours' => 'nullable|string|max:255',
            'is_active' => 'boolean',
        ]);

        $pickupLocation->update([
            'company_name' => trim($data['company_name']),
            'name' => trim($data['name']),
            'subtitle' => isset($data['subtitle']) ? trim($data['subtitle']) : null,
            'address' => trim($data['address']),
            'google_maps_url' => trim($data['google_maps_url']),
            'contact_phone' => isset($data['contact_phone']) ? trim($data['contact_phone']) : null,
            'operating_hours' => isset($data['operating_hours']) ? trim($data['operating_hours']) : null,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('success', 'Pickup depot updated successfully.');
    }

    public function destroyPickupLocation(PickupLocation $pickupLocation)
    {
        $pickupLocation->delete();
        return redirect()->back()->with('success', 'Pickup depot removed.');
    }
}