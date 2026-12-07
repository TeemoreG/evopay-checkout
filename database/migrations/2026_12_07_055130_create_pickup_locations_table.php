<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pickup_locations', function (Blueprint $table) {
            $table->id();
            $table->string('company_name');
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('subtitle')->nullable();
            $table->string('address');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('contact_phone', 30)->nullable();
            $table->string('operating_hours')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index('is_active');
        });

        DB::table('pickup_locations')->insert([
            [
                'company_name' => 'Mombasa Cement Limited',
                'name' => 'Mombasa Cement Limited - Athi River Plant',
                'slug' => 'athi_river',
                'subtitle' => 'Cement manufacturer · Athi River Plant',
                'address' => 'Mombasa Cement Limited - Athi River Plant, Athi River',
                'latitude' => -1.4547000,
                'longitude' => 36.9784000,
                'contact_phone' => '+254 790 200 200',
                'operating_hours' => 'Mon–Fri 8:00 AM–5:30 PM · Sat 8:00 AM–1:30 PM',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'company_name' => 'Tuff and Steel',
                'name' => 'Tuff and Steel - Mombasa Road',
                'slug' => 'mombasa_road',
                'subtitle' => 'Hardware & Steel · Mombasa Road, next to Imaara Mall',
                'address' => 'Tuffsteel Distribution Center, Mombasa Road, Nairobi',
                'latitude' => -1.3264000,
                'longitude' => 36.8856000,
                'contact_phone' => '+254 790 200 200',
                'operating_hours' => 'Mon–Fri 8:00 AM–5:30 PM · Sat 8:00 AM–1:30 PM',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('pickup_locations');
    }
};