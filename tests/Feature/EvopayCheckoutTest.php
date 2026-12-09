<?php

namespace Tests\Feature;

use App\Models\ApiKey;
use App\Models\CheckoutSession;
use App\Models\Merchant;
use App\Models\NotificationLog;
use App\Models\Order;
use App\Models\PickupLocation;
use App\Models\User;
use App\Services\TiaraSmsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class EvopayCheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected Merchant $merchant;
    protected ApiKey $apiKey;

    protected function setUp(): void
    {
        parent::setUp();

        $this->merchant = Merchant::create([
            'name' => 'Test Hardware Store',
            'slug' => 'test-hardware',
            'email' => 'hardware@test.com',
            'fee_percent' => 2.50,
            'webhook_secret' => 'whsec_test_secret_12345',
            'status' => 'active',
        ]);

        $this->apiKey = ApiKey::create([
            'merchant_id' => $this->merchant->id,
            'name' => 'Test Key',
            'public_key' => 'evp_pk_test_' . \Illuminate\Support\Str::random(16),
            'secret_key_hash' => hash('sha256', 'evp_sk_test_secretkey'),
            'secret_key_prefix' => 'evp_sk_test_',
            'mode' => 'test',
            'is_active' => true,
        ]);
    }

    public function test_checkout_session_can_be_created_via_api(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer evp_sk_test_secretkey')
            ->postJson('/api/v1/checkout/sessions', [
                'amount' => 1500.00,
                'currency' => 'KES',
                'merchant_reference' => 'INV-9999',
                'customer' => [
                    'name' => 'Jane Doe',
                    'phone' => '0712345678',
                ],
            ]);

        $response->assertSuccessful()
            ->assertJsonStructure([
                'status',
                'data' => [
                    'token',
                    'checkout_url',
                    'amount',
                    'status',
                ],
            ]);

        $this->assertDatabaseHas('checkout_sessions', [
            'merchant_reference' => 'INV-9999',
            'amount' => 1500.00,
            'status' => 'pending',
        ]);
    }

    public function test_webhook_signature_validation(): void
    {
        $payload = json_encode([
            'event' => 'payment.succeeded',
            'data' => [
                'merchant_reference' => 'INV-8888',
                'status' => 'paid',
            ],
        ]);

        $validSignature = 'sha256=' . hash_hmac('sha256', $payload, 'whsec_test_secret_12345');
        $invalidSignature = 'sha256=invalidhash12345';

        // 1. Invalid signature should be rejected (401)
        $this->call('POST', '/api/shop/webhook', [], [], [], [
            'HTTP_X-Evopay-Signature' => $invalidSignature,
            'CONTENT_TYPE' => 'json',
        ], $payload)->assertStatus(401);

        // 2. Valid signature should pass authorization check
        $order = Order::create([
            'order_number' => 'INV-8888',
            'total_amount' => 500.00,
            'status' => 'pending',
            'items' => [],
            'customer' => ['name' => 'John'],
            'delivery' => ['method' => 'pickup'],
        ]);

        $this->call('POST', '/api/shop/webhook', [], [], [], [
            'HTTP_X-Evopay-Signature' => $validSignature,
            'CONTENT_TYPE' => 'json',
        ], $payload)->assertSuccessful();

        $this->assertEquals('paid', $order->fresh()->status);
    }

    public function test_tiara_sms_service_normalizes_and_logs(): void
    {
        Http::fake([
            'api2.tiaraconnect.io/*' => Http::response([
                'status' => 'SUCCESS',
                'statusCode' => '0',
                'desc' => 'Message sent successfully',
            ], 200),
        ]);

        $sms = app(TiaraSmsService::class);

        // Test Kenyan phone number normalization
        $this->assertEquals('254712345678', $sms->normalizePhone('0712345678'));
        $this->assertEquals('254712345678', $sms->normalizePhone('+254 712 345 678'));
        $this->assertNull($sms->normalizePhone('050012345'));

        // Send test SMS
        $res = $sms->sendSms('0712345678', 'Test Evopay SMS notification', 'ref-test-1');

        $this->assertTrue($res['success']);
        
        // Verify audit log stored in DB
        $this->assertDatabaseHas('notification_logs', [
            'channel' => 'sms',
            'recipient' => '254712345678',
            'status' => 'sent',
            'subject' => 'ref-test-1',
        ]);
    }

    public function test_admin_can_confirm_order_pickup_schedule(): void
    {
        $admin = User::create([
            'name' => 'Shop Manager',
            'email' => 'manager@nyumba.com',
            'password' => bcrypt('password'),
            'role' => 'shop_admin',
        ]);

        $depot = PickupLocation::create([
            'company_name' => 'Mombasa Cement',
            'name' => 'Athi River Plant',
            'slug' => 'athi_river_plant',
            'address' => 'Athi River',
            'google_maps_url' => 'https://maps.google.com/?q=-1.4',
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-TEST01',
            'total_amount' => 10000.00,
            'status' => 'paid',
            'pickup_location_id' => $depot->id,
            'requested_pickup_date' => now()->addDays(2)->toDateString(),
            'schedule_status' => 'requested',
            'items' => [],
            'customer' => ['name' => 'Test Buyer', 'phone' => '0712345678', 'email' => 'buyer@test.com'],
            'delivery' => ['method' => 'pickup'],
        ]);

        $response = $this->actingAs($admin)
            ->post("/shop-admin/orders/{$order->id}/schedule", [
                'confirmed_pickup_date' => now()->addDays(3)->toDateString(),
                'schedule_status' => 'confirmed',
                'schedule_notes' => 'Bay 2 ready at 10:00 AM',
            ]);

        $response->assertRedirect();

        $fresh = $order->fresh();
        $this->assertEquals('confirmed', $fresh->schedule_status);
        $this->assertEquals('Bay 2 ready at 10:00 AM', $fresh->schedule_notes);
        $this->assertNotNull($fresh->schedule_confirmed_at);
    }
}