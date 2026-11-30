<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">

    <!-- UNIVERSAL FAVICON -->
    <link rel="icon" type="image/png" href="/images/favicon.png">
    <link rel="shortcut icon" type="image/png" href="/images/favicon.png">
    <link rel="apple-touch-icon" href="/images/icon-192.png">

    @php
        $isPartnerPortal = request()->is('merchant*') || request()->is('transporter*') || request()->is('login*');
    @endphp

    @if($isPartnerPortal)
        <meta name="theme-color" content="#E45C25">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-title" content="Evopay">
        <meta name="apple-mobile-web-app-status-bar-style" content="default">
        <meta name="mobile-web-app-capable" content="yes">
        <link rel="manifest" href="/manifest.json">
    @endif

    <!-- Detect installed PWA / Android APK immediately before page paints -->
    <script>
        (function () {
            var isInstalledApp = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
                || window.navigator.standalone === true
                || (document.referrer && document.referrer.indexOf('android-app://') === 0);

            if (isInstalledApp) {
                document.documentElement.classList.add('evopay-pwa');
            }
        })();
    </script>

    <!-- Hide top logo bar ONLY inside installed PWA / APK and keep the 56px top space -->
    <style>
        @media (display-mode: standalone) {
            img[src="/images/logo.png"]:not(.evopay-keep-logo),
            header:has(img[src="/images/logo.png"]):not(:has(a[href="/checkout"])):not(:has(nav)),
            aside > div > div:first-child:has(> img[src="/images/logo.png"]) {
                display: none !important;
            }
        }

        @media (display-mode: standalone) and (max-width: 1023px) {
            main {
                padding-top: 56px !important;
            }
        }

        html.evopay-pwa img[src="/images/logo.png"]:not(.evopay-keep-logo),
        html.evopay-pwa header:has(img[src="/images/logo.png"]):not(:has(a[href="/checkout"])):not(:has(nav)),
        html.evopay-pwa aside > div > div:first-child:has(> img[src="/images/logo.png"]) {
            display: none !important;
        }

        @media (max-width: 1023px) {
            html.evopay-pwa main {
                padding-top: 56px !important;
            }
        }
    </style>

    <!-- GOOGLE MAPS PLACES API -->
    <script src="https://maps.googleapis.com/maps/api/js?key={{ config('services.google_maps.api_key') }}&libraries=places&loading=async" async defer></script>

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="antialiased selection:bg-[#E45C25]/20">
    @if($isPartnerPortal)
        <!-- Branded PWA Boot Screen (shown only on cold launch of installed app) -->
        <div id="evopay-boot-splash" style="display:none;position:fixed;inset:0;z-index:99999;background:#FFFFFF;flex-direction:column;align-items:center;justify-content:space-between;padding:48px 24px;font-family:'Instrument Sans',ui-sans-serif,system-ui,sans-serif;transition:opacity 0.4s ease;">
            <div></div>

            <div style="display:flex;flex-direction:column;align-items:center;text-align:center;max-width:320px;">
                <img src="/images/logo.png" alt="Evopay" class="evopay-keep-logo" style="height:54px;width:auto;object-fit:contain;margin-bottom:20px;">
                <div style="font-size:19px;font-weight:800;color:#14171D;letter-spacing:-0.02em;line-height:1.25;">
                    Evopay Payment Gateway
                </div>
                <div style="margin-top:6px;font-size:13px;font-weight:500;color:#6B7280;line-height:1.45;">
                    Africa's #1 Trusted Payment Partner
                </div>

                <!-- Subtle loading bar -->
                <div style="margin-top:28px;width:140px;height:3px;background:#F3F4F6;border-radius:999px;overflow:hidden;">
                    <div id="evopay-boot-bar" style="width:15%;height:100%;background:#E45C25;border-radius:999px;"></div>
                </div>
            </div>

            <div style="text-align:center;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#9CA3AF;">
                    M-Pesa · Visa · Mastercard
                </div>
                <div style="margin-top:4px;font-size:11px;color:#D1D5DB;">
                    Secured by 256-bit Encryption
                </div>
            </div>
        </div>

        <script>
            (function () {
                var SPLASH_DURATION_MS = 2200;

                var splash = document.getElementById('evopay-boot-splash');
                if (!splash) return;

                var isStandalone = document.documentElement.classList.contains('evopay-pwa')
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
                                }, 400);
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

    @if($isPartnerPortal)
        <script>
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', function () {
                    navigator.serviceWorker.register('/sw.js').catch(function () {});
                });
            }
        </script>
    @endif
</body>
</html>