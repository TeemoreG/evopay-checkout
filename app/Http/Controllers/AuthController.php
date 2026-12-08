<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AuthController extends Controller
{
    private function redirectForUser($user)
    {
        if ($user->isAdmin()) {
            return redirect()->intended(route('admin.index'));
        }

        if ($user->isShopAdmin()) {
            return redirect()->intended(route('shop-admin.orders'));
        }

        return redirect()->intended(route('merchant.dashboard'));
    }

    public function showLogin()
    {
        if (Auth::check()) {
            if (Auth::user()->isTransporter()) {
                Auth::logout();
                request()->session()->invalidate();
                request()->session()->regenerateToken();
            } else {
                return $this->redirectForUser(Auth::user());
            }
        }

        return Inertia::render('Auth/Login');
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
        ], [
            'email.required' => 'Please enter your email address.',
        ]);

        $input = trim($data['email']);
        $password = $data['password'];
        $resolvedEmail = filter_var($input, FILTER_VALIDATE_EMAIL) ? $input : null;

        if (!$resolvedEmail) {
            return back()->withErrors([
                'email' => 'Please enter a valid email address.',
            ])->onlyInput('email');
        }

        if (!Auth::attempt(['email' => $resolvedEmail, 'password' => $password], $request->boolean('remember'))) {
            return back()->withErrors([
                'email' => 'Invalid email or password.',
            ])->onlyInput('email');
        }

        $request->session()->regenerate();
        $user = Auth::user();

        if ($user->isMerchant() && (!$user->merchant || $user->merchant->status !== 'active')) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()->withErrors([
                'email' => 'Your merchant account is currently inactive or suspended.',
            ])->onlyInput('email');
        }

        if ($user->isTransporter()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()->withErrors([
                'email' => 'Transporter portal access is currently disabled.',
            ])->onlyInput('email');
        }

        return $this->redirectForUser($user);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}