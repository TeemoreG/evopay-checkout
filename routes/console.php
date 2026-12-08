<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('orders:notify-uncollected')->dailyAt('08:30');
Schedule::command('orders:notify-uncollected')->dailyAt('15:00');
Schedule::command('airtel:reconcile')
    ->everyMinute()
    ->withoutOverlapping();