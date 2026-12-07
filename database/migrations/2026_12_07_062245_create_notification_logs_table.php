<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_logs', function (Blueprint $table) {
            $table->id();
            $table->string('channel', 20); // sms, email
            $table->string('recipient');
            $table->string('subject')->nullable();
            $table->text('message');
            $table->string('event', 60)->nullable(); // order.paid, schedule.confirmed, order.status, session.paid
            $table->string('status', 20)->default('sent'); // sent, failed, skipped
            $table->string('provider', 40)->nullable(); // tiara_sms, laravel_mail
            $table->json('provider_response')->nullable();
            $table->text('error')->nullable();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->foreignId('checkout_session_id')->nullable()->constrained('checkout_sessions')->nullOnDelete();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['channel', 'status']);
            $table->index('order_id');
            $table->index('checkout_session_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_logs');
    }
};