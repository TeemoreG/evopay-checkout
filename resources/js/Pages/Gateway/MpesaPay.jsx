import { useEffect, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import axios from 'axios';

const formatMoney = (amount, currency = 'KES') =>
    `${currency} ` + Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const MPESA_LOGO = 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png';

const normalizePhone = (raw) => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) return '254' + digits.slice(1);
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return '254' + digits;
    return null;
};

export default function GatewayMpesaPay({ session, merchant }) {
    const [phone, setPhone] = useState(session.customer_phone || '');
    const [isSending, setIsSending] = useState(false);
    const [isWaitingForPin, setIsWaitingForPin] = useState(false);
    const [isCheckingNow, setIsCheckingNow] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(75);
    const [error, setError] = useState(null);

    const pollIntervalRef = useRef(null);
    const timerIntervalRef = useRef(null);

    const stopPolling = () => {
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
        }
    };

    useEffect(() => {
        return () => stopPolling();
    }, []);

    const normalizedPreview = normalizePhone(phone);

    const checkPaymentStatus = async (manual = false) => {
        if (manual) setIsCheckingNow(true);
        try {
            const url = manual
                ? `/c/${session.token}/status?force=1`
                : `/c/${session.token}/status`;

            const res = await axios.get(url);

            if (res.data.status === 'paid') {
                stopPolling();
                if (res.data.redirect_url) {
                    window.location.href = res.data.redirect_url;
                } else {
                    window.location.href = `/c/${session.token}/success`;
                }
                return true;
            }

            if (res.data.status === 'failed') {
                stopPolling();
                setIsWaitingForPin(false);
                setError(res.data.message || 'M-Pesa payment was not completed. Please try again.');
                return true;
            }

            if (manual) {
                setError('Payment still pending. Please check your phone for the PIN prompt.');
            }
        } catch (err) {
            console.error('Polling error', err);
        } finally {
            if (manual) setIsCheckingNow(false);
        }
        return false;
    };

    const startPolling = () => {
        stopPolling();
        let attempts = 0;
        const maxAttempts = 25; // 75 seconds
        setSecondsLeft(75);

        timerIntervalRef.current = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        pollIntervalRef.current = setInterval(async () => {
            attempts++;
            const finished = await checkPaymentStatus(false);

            if (!finished && attempts >= maxAttempts) {
                stopPolling();
                setIsWaitingForPin(false);
                setError('Confirmation timed out. If you entered your PIN, wait for the SMS or click Pay to retry.');
            }
        }, 3000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const normalized = normalizePhone(phone);

        if (!normalized) {
            setError('Please enter a valid Safaricom M-Pesa number (e.g. 0712345678).');
            return;
        }

        setError(null);
        setIsSending(true);

        try {
            const res = await axios.post(`/c/${session.token}/mpesa/stk-push`, {
                phone: normalized,
            });

            if (res.data.status === 'paid') {
                window.location.href = `/c/${session.token}/success`;
                return;
            }

            setIsSending(false);
            setIsWaitingForPin(true);
            startPolling();
        } catch (err) {
            setError(
                err.response?.data?.error ||
                err.response?.data?.message ||
                'Could not send M-Pesa prompt. Please try again.'
            );
            setIsSending(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-between">
            <Head title={`M-Pesa Payment — ${merchant.name}`} />

            {/* Top Bar */}
            <header className="border-b border-gray-100 px-4 sm:px-6 h-14 flex items-center justify-between max-w-2xl w-full mx-auto">
                <a
                    href={`/c/${session.token}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
                >
                    <span>← Back</span>
                </a>

                <img src={MPESA_LOGO} alt="M-Pesa" className="h-6 object-contain" />

                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <span>Secure</span>
                </div>
            </header>

            {/* Main Mobile-First Sheet */}
            <main className="flex-1 w-full max-w-lg mx-auto px-5 py-8 flex flex-col justify-between">
                <div className="space-y-6">
                    {/* Merchant & Amount */}
                    <div className="text-center space-y-2 pb-6 border-b border-gray-100">
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                            {merchant.name}
                        </p>
                        <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                            {formatMoney(session.amount, session.currency)}
                        </h1>
                        <p className="text-xs font-mono text-gray-500">
                            Ref: {session.merchant_reference}
                        </p>
                    </div>

                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 flex items-start justify-between gap-2">
                            <div>
                                <p className="font-bold text-red-800">M-Pesa Notice</p>
                                <p className="mt-0.5">{error}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setError(null)}
                                className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer flex-shrink-0"
                            >
                                Dismiss
                            </button>
                        </div>
                    )}

                    {isWaitingForPin ? (
                        <div className="py-6 text-center space-y-4">
                            <div className="w-12 h-12 border-3 border-[#E45C25] border-t-transparent rounded-full animate-spin mx-auto" />
                            <div>
                                <h2 className="text-base font-extrabold text-gray-900">Enter your M-Pesa PIN</h2>
                                <p className="text-xs text-gray-500 mt-1">
                                    Prompt sent to <strong className="text-gray-900">+{normalizedPreview || phone}</strong>
                                </p>
                            </div>

                            <div className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-semibold text-gray-700">
                                <span>Awaiting confirmation</span>
                                <span className="text-[#E45C25] font-mono font-bold">{secondsLeft}s</span>
                            </div>

                            <div className="pt-4 space-y-3">
                                <button
                                    type="button"
                                    disabled={isCheckingNow}
                                    onClick={() => checkPaymentStatus(true)}
                                    className="w-full bg-gray-900 hover:bg-black text-white py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50"
                                >
                                    {isCheckingNow ? 'Checking...' : "I've Entered My PIN · Check Now"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        stopPolling();
                                        setIsWaitingForPin(false);
                                    }}
                                    className="text-xs font-semibold text-gray-500 hover:text-gray-900 underline cursor-pointer"
                                >
                                    Use a different phone number
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form id="mpesa-form" onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                                    Safaricom M-Pesa Number
                                </label>
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="e.g. 0712345678"
                                    autoFocus
                                    className="w-full rounded-2xl bg-gray-50 border border-gray-200 focus:border-[#E45C25] focus:outline-hidden px-4 py-4 text-base font-mono text-gray-900 placeholder-gray-400"
                                />

                                {normalizedPreview ? (
                                    <p className="mt-2 text-xs text-emerald-700 font-semibold">
                                        Prompt will be sent to +{normalizedPreview}
                                    </p>
                                ) : (
                                    <p className="mt-2 text-xs text-gray-400">
                                        Enter an active Safaricom number to receive the STK push.
                                    </p>
                                )}
                            </div>
                        </form>
                    )}
                </div>

                {/* Bottom Action */}
                <div className="pt-8 space-y-4">
                    {!isWaitingForPin && (
                        <button
                            type="submit"
                            form="mpesa-form"
                            disabled={isSending}
                            className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white py-4 rounded-2xl font-extrabold text-sm sm:text-base disabled:opacity-40 transition cursor-pointer"
                        >
                            {isSending ? 'Sending Prompt...' : `Pay ${formatMoney(session.amount, session.currency)}`}
                        </button>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-gray-400 pt-2 border-t border-gray-100">
                        <a href={`/c/${session.token}`} className="text-gray-500 hover:text-gray-900 font-semibold">
                            ← Change method
                        </a>
                        <span>Secured by Evopay</span>
                    </div>
                </div>
            </main>
        </div>
    );
}