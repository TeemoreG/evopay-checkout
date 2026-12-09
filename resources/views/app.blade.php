<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">

    <!-- Universal Favicons -->
    <link rel="icon" type="image/png" href="/images/favicon.png">
    <link rel="shortcut icon" type="image/png" href="/images/favicon.png">
    <link rel="apple-touch-icon" href="/images/icon-192.png">

    @php
        $isMerchantPwa = request()->is('merchant*') || request()->is('login*');
        $shouldRegisterSw = $isMerchantPwa || request()->is('admin*') || request()->is('shop-admin*');
    @endphp

    @if($isMerchantPwa)
        <!-- Android Phone Status Bar matches Evopay Orange -->
        <meta name="theme-color" content="#E05A26">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-title" content="Evopay">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="mobile-web-app-capable" content="yes">
        <link rel="manifest" href="/manifest.json">
    @endif

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="antialiased selection:bg-[#E05A26]/20">
    @if($isMerchantPwa)
        <!-- Branded PWA Boot Splash Screen -->
        <div id="evopay-boot-splash" style="display:none;position:fixed;inset:0;z-index:99999;background:#FFFFFF;flex-direction:column;align-items:center;justify-content:space-between;padding:48px 24px;font-family:'Instrument Sans',ui-sans-serif,system-ui,sans-serif;transition:opacity 0.4s ease;">
            <div></div>

            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;max-width:320px;">
                <img src="/images/logo.png" alt="Evopay" style="height:52px;width:auto;object-fit:contain;margin-bottom:18px;">
                <div style="font-size:19px;font-weight:800;color:#14171D;letter-spacing:-0.02em;line-height:1.25;">
                    Evopay Merchant Console
                </div>
                <div style="margin-top:6px;font-size:13px;font-weight:500;color:#6B7280;line-height:1.45;">
                    Wallet, Payouts &amp; Settlements
                </div>

                <!-- Animated loading bar -->
                <div style="margin-top:24px;width:130px;height:3px;background:#F3F4F6;border-radius:999px;overflow:hidden;">
                    <div id="evopay-boot-bar" style="width:15%;height:100%;background:#E05A26;border-radius:999px;"></div>
                </div>
            </div>

            <!-- Real Payment Method Pictures on Launch -->
            <div style="text-align:center; width:100%;">
                <div style="display:flex; justify-content:center; align-items:center; gap:12px; margin-bottom:10px;">
                    <!-- M-Pesa -->
                    <div style="width:44px; height:28px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:3px 4px; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 2px rgba(0,0,0,0.04);">
                        <img src="https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png" alt="M-Pesa" style="max-height:100%; max-width:100%; object-fit:contain;">
                    </div>
                    <!-- Airtel Money -->
                    <div style="width:44px; height:28px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:3px 4px; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 2px rgba(0,0,0,0.04);">
                        <img src="https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000336/Airtel-Money-Logo_zhsldw.png" alt="Airtel Money" style="max-height:100%; max-width:100%; object-fit:contain;">
                    </div>
                    <!-- Visa / Mastercard -->
                    <div style="width:44px; height:28px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:3px 4px; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 2px rgba(0,0,0,0.04);">
                        <img src="https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000459/visa_mx9x3z.jpg" alt="Card" style="max-height:100%; max-width:100%; object-fit:contain;">
                    </div>
                </div>
                <div style="font-size:11px;color:#9CA3AF;">
                    Secured by Evopay Payment Infrastructure
                </div>
            </div>
        </div>

        <script>
            (function () {
                var SPLASH_DURATION_MS = 2000;
                var splash = document.getElementById('evopay-boot-splash');
                if (!splash) return;

                var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
                    || window.navigator.standalone === true
                    || window.location.search.indexOf('source=pwa') !== -1;

                var alreadyBooted = false;
                try { alreadyBooted = sessionStorage.getItem('evopay_booted') === '1'; } catch (e) {}

                if (!isStandalone || alreadyBooted) {
                    splash.remove();
                    return;
                }

                try { sessionStorage.setItem('evopay_booted', '1'); } catch (e) {}
                splash.style.display = 'flex';

                function startCountdown() {
                    requestAnimationFrame(function () {
                        requestAnimationFrame(function () {
                            var bar = document.getElementById('evopay-boot-bar');
                            if (bar) {
                                bar.style.transition = 'width ' + ((SPLASH_DURATION_MS - 200) / 1000) + 's cubic-bezier(0.22, 1, 0.36, 1)';
                                bar.style.width = '100%';
                            }

                            setTimeout(function () {
                                splash.style.opacity = '0';
                                setTimeout(function () {
                                    splash.remove();
                                }, 350);
                            }, SPLASH_DURATION_MS);
                        });
                    });
                }

                if (document.readyState === 'complete') {
                    startCountdown();
                } else {
                    window.addEventListener('load', startCountdown);
                }
            })();
        </script>
    @endif

    @inertia

    @if($shouldRegisterSw)
        <script>
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', function () {
                    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
                });
            }
        </script>
    @endif
</body>
</html>