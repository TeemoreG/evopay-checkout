<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pickup_locations', function (Blueprint $table) {
            $table->text('google_maps_url')->nullable()->after('address');
            $table->decimal('latitude', 10, 7)->nullable()->change();
            $table->decimal('longitude', 10, 7)->nullable()->change();
        });

        // Seed with your exact Athi River Google Maps Place URL
        DB::table('pickup_locations')
            ->where('slug', 'athi_river')
            ->update([
                'google_maps_url' => 'https://www.google.com/maps/place/Mombasa+Cement+Limited+-+Athi+River+Plant/@-1.4325365,36.9600463,17z/data=!3m1!4b1!4m6!3m5!1s0x182f74d7a854abed:0x58be9b6ae951e924!8m2!3d-1.4325419!4d36.9626212!16s%2Fg%2F1tfd9v4l?entry=ttu',
            ]);
    }

    public function down(): void
    {
        Schema::table('pickup_locations', function (Blueprint $table) {
            $table->dropColumn('google_maps_url');
        });
    }
};