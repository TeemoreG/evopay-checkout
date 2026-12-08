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
        // Strictly Merchant Portal and Login are installable as the PWA APK
        $isMerchantPwa = request()->is('merchant*') || request()->is('login*');
    @endphp

    @if($isMerchantPwa)
        <meta name="theme-color" content="#FFFFFF">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-title" content="Evopay">
        <meta name="apple-mobile-web-app-status-bar-style" content="default">
        <meta name="mobile-web-app-capable" content="yes">
        <link rel="manifest" href="/manifest.json">
    @endif

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="antialiased selection:bg-[#E05A26]/20">
    @if($isMerchantPwa)
        <!-- Branded PWA Boot Splash (shown only on cold launch of installed APK) -->
        <div id="evopay-boot-splash" style="display:none;position:fixed;inset:0;z-index:99999;background:#FFFFFF;flex-direction:column;align-items:center;justify-content:space-between;padding:48px 24px;font-family:'Instrument Sans',ui-sans-serif,system-ui,sans-serif;transition:opacity 0.4s ease;">
            <div></div>

            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;max-width:320px;">
                <img src="/images/logo.png" alt="Evopay" style="height:50px;width:auto;object-fit:contain;margin-bottom:20px;">
                <div style="font-size:18px;font-weight:800;color:#14171D;letter-spacing:-0.02em;line-height:1.25;">
                    Evopay Merchant Console
                </div>
                <div style="margin-top:6px;font-size:13px;font-weight:500;color:#6B7280;line-height:1.45;">
                    Wallet, Payouts &amp; Settlements
                </div>

                <div style="margin-top:24px;width:130px;height:3px;background:#F3F4F6;border-radius:999px;overflow:hidden;">
                    <div id="evopay-boot-bar" style="width:15%;height:100%;background:#E05A26;border-radius:999px;"></div>
                </div>
            </div>

            <div style="text-align:center; width:100%;">
                <div style="display:flex; justify-content:center; align-items:center; gap:10px; margin-bottom:8px;">
                    <span style="font-size:11px; font-weight:700; color:#16a34a; background:#f0fdf4; border:1px solid #dcfce7; padding:2px 8px; border-radius:6px;">M-Pesa</span>
                    <span style="font-size:11px; font-weight:700; color:#dc2626; background:#fef2f2; border:1px solid #fee2e2; padding:2px 8px; border-radius:6px;">Airtel</span>
                    <span style="font-size:11px; font-weight:700; color:#2563eb; background:#eff6ff; border:1px solid #dbeafe; padding:2px 8px; border-radius:6px;">Card</span>
                </div>
                <div style="font-size:11px;color:#9CA3AF;">
                    Secured by Evopay Infrastructure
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

    @if($isMerchantPwa)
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