import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export function useWebPush(vapidPublicKey) {
    const [supported, setSupported] = useState(false);
    const [permission, setPermission] = useState('default');
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const syncSubscription = useCallback(async (subscription) => {
        if (!subscription) return;
        const json = subscription.toJSON();
        await axios.post('/push/subscribe', {
            endpoint: json.endpoint,
            keys: json.keys,
            contentEncoding: (PushManager.supportedContentEncodings || ['aesgcm'])[0],
        });
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const isPushSupported =
            'serviceWorker' in navigator &&
            'PushManager' in window &&
            'Notification' in window &&
            Boolean(vapidPublicKey);

        setSupported(isPushSupported);

        if (!isPushSupported) return;

        setPermission(Notification.permission);

        navigator.serviceWorker.ready
            .then(async (registration) => {
                const existing = await registration.pushManager.getSubscription();
                setIsSubscribed(Boolean(existing));
                if (existing && Notification.permission === 'granted') {
                    await syncSubscription(existing).catch(() => {});
                }
            })
            .catch(() => {});
    }, [vapidPublicKey, syncSubscription]);

    const enablePush = async () => {
        if (!supported || busy) return;
        setBusy(true);
        setError(null);

        try {
            const result = await Notification.requestPermission();
            setPermission(result);

            if (result !== 'granted') {
                setError('Permission was not granted.');
                return;
            }

            const registration = await navigator.serviceWorker.ready;
            let subscription = await registration.pushManager.getSubscription();

            if (!subscription) {
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
                });
            }

            await syncSubscription(subscription);
            setIsSubscribed(true);
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || 'Could not enable push alerts.');
        } finally {
            setBusy(false);
        }
    };

    const disablePush = async () => {
        if (!supported || busy) return;
        setBusy(true);
        setError(null);

        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            if (subscription) {
                await axios.post('/push/unsubscribe', { endpoint: subscription.endpoint }).catch(() => {});
                await subscription.unsubscribe();
            }

            setIsSubscribed(false);
        } catch (err) {
            setError(err?.message || 'Could not disable push alerts.');
        } finally {
            setBusy(false);
        }
    };

    return {
        supported,
        permission,
        isSubscribed,
        busy,
        error,
        enablePush,
        disablePush,
    };
}