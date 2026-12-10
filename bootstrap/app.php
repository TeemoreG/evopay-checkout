<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->validateCsrfTokens(except: [
            'api/*',
            'api/mpesa/callback',
            'api/shop/webhook',
            'checkout/distance',
            'c/*/mpesa/stk-push',
            'c/*/airtel/push',
            'c/*/mpgs/init',
            'c/*/mpgs/callback',
        ]);

        $middleware->alias([
            'auth.api_key' => \App\Http\Middleware\AuthenticateApiKey::class,
            'role' => \App\Http\Middleware\EnsureRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();