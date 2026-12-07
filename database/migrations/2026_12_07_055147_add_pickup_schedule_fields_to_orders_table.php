<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('pickup_location_id')
                ->nullable()
                ->after('delivery')
                ->constrained('pickup_locations')
                ->nullOnDelete();
            $table->date('requested_pickup_date')->nullable()->after('pickup_location_id');
            $table->date('confirmed_pickup_date')->nullable()->after('requested_pickup_date');
            $table->string('schedule_status', 25)->default('requested')->after('confirmed_pickup_date'); // requested, confirmed, rescheduled
            $table->text('schedule_notes')->nullable()->after('schedule_status');
            $table->timestamp('schedule_confirmed_at')->nullable()->after('schedule_notes');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('pickup_location_id');
            $table->dropColumn([
                'requested_pickup_date',
                'confirmed_pickup_date',
                'schedule_status',
                'schedule_notes',
                'schedule_confirmed_at',
            ]);
        });
    }
};