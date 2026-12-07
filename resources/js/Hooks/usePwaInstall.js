import { useEffect, useState } from 'react';

export function usePwaInstall() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isStandalone, setIsStandalone] = useState(false);
    const [isIOS, setIsIOS] = useState(false);

    useEffect(() => {
        // Detect if already installed & running standalone
        const isRunningStandalone =
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;

        setIsStandalone(isRunningStandalone);

        // Detect iOS
        const userAgent = window.navigator.userAgent.toLowerCase();
        const isAppleMobile = /iphone|ipad|ipod/.test(userAgent);
        setIsIOS(isAppleMobile);

        // Listen for Chrome/Edge/Android install event
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    const promptInstall = async () => {
        if (!deferredPrompt) {
            if (isIOS) {
                alert("To install on iPhone/iPad: tap the Share button below and tap 'Add to Home Screen'.");
            }
            return;
        }

        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            setDeferredPrompt(null);
        }
    };

    return {
        canInstall: !isStandalone && (deferredPrompt !== null || isIOS),
        isStandalone,
        promptInstall,
    };
}