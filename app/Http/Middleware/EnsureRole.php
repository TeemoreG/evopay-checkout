<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();

        if (!$user) {
            return $request->expectsJson()
                ? response()->json(['message' => 'Unauthenticated.'], 401)
                : redirect()->route('login');
        }

        // Disabled: block transporter sessions cleanly while transporter portal is disabled
        if ($user->isTransporter()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return $request->expectsJson()
                ? response()->json(['message' => 'Transporter portal access is currently disabled.'], 403)
                : redirect()->route('login')->withErrors([
                    'email' => 'Transporter portal access is currently disabled.',
                ]);
        }

        if ($user->role !== $role) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Forbidden.'], 403);
            }

            if ($user->isAdmin()) {
                return redirect()->route('admin.index');
            }

            // Disabled: transporter portal temporarily commented out
            // if ($user->isTransporter()) {
            //     return redirect()->route('transporter.dashboard');
            // }

            return redirect()->route('merchant.dashboard');
        }

        if ($user->isMerchant()) {
            $merchant = $user->merchant;
            if (!$merchant || $merchant->status !== 'active') {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()->route('login')->withErrors([
                    'email' => 'Your merchant account is inactive or suspended.',
                ]);
            }
        }

        // Disabled: transporter approval check superseded by transporter block above
        // if ($user->isTransporter()) {
        //     $transporter = $user->transporter;
        //     if (!$transporter || $transporter->status !== 'approved') {
        //         Auth::logout();
        //         $request->session()->invalidate();
        //         $request->session()->regenerateToken();
        //
        //         return redirect()->route('login')->withErrors([
        //             'email' => 'Your transporter account is pending review or suspended.',
        //         ]);
        //     }
        // }

        return $next($request);
    }
}