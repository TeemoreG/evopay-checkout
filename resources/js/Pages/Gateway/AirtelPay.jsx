import { useEffect, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import axios from 'axios';

const formatMoney = (amount, currency = 'KES') =>
    `${currency} ` + Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const AIRTEL_LOGO = 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1796200256/airtel_money_d7xpbe.jpg'

const normalizePhone = (raw) => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) return '254' + digits.slice(1);
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return '254' + digits;
    return null;
};

export default function GatewayAirtelPay({ session, merchant }) {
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
                ? `/c/${encodeURIComponent(session.token)}/status?force=1`
                : `/c/${encodeURIComponent(session.token)}/status`;

            const res = await axios.get(url);

            if (res.data.status === 'paid') {
                stopPolling();
                window.location.href = res.data.redirect_url || `/c/${encodeURIComponent(session.token)}/success`;
                return true;
            }

            if (res.data.status === 'failed') {
                stopPolling();
                setIsWaitingForPin(false);
                setError(res.data.message || 'Airtel Money payment was not completed. Please try again.');
                return true;
            }

            if (manual) {
                setError('Payment still pending. Please check your phone for the Airtel Money PIN prompt.');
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
        const maxAttempts = 25;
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
                setError('Confirmation timed out. If you entered your PIN, wait for the SMS or tap Pay to retry.');
            }
        }, 3000);
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        const normalized = normalizePhone(phone);

        if (!normalized) {
            setError('Please enter a valid Kenyan Airtel Money number (e.g. 0733123456).');
            return;
        }

        setError(null);
        setIsSending(true);

        try {
            const res = await axios.post(`/c/${encodeURIComponent(session.token)}/airtel/push`, {
                phone: normalized,
            });

            if (res.data.status === 'paid') {
                window.location.href = `/c/${encodeURIComponent(session.token)}/success`;
                return;
            }

            setIsSending(false);
            setIsWaitingForPin(true);
            startPolling();
        } catch (err) {
            setError(
                err.response?.data?.error ||
                err.response?.data?.message ||
                'Could not send Airtel Money prompt. Please try again.'
            );
            setIsSending(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-between">
            <Head title={`Airtel Money — ${merchant.name}`} />

            {/* Top Bar */}
            <header className="border-b border-gray-100 px-4 sm:px-6 h-14 flex items-center justify-between max-w-2xl w-full mx-auto">
                <a
                    href={`/c/${encodeURIComponent(session.token)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
                >
                    <span>← Back</span>
                </a>

                <img
                    src="/images/logo.png"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    alt="Evopay"
                    className="h-5 w-auto object-contain"
                />

                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <span>Secure</span>
                </div>
            </header>

            {/* Main Mobile-First Sheet */}
            <main className="flex-1 w-full max-w-lg mx-auto px-5 py-7 flex flex-col justify-between">
                <div className="space-y-6">
                    {/* Prominent Airtel Money Brand Card + Amount */}
                    <div className="text-center space-y-3 pb-6 border-b border-gray-100">
                        <div className="flex flex-col items-center gap-2">
                            <div className="h-16 sm:h-20 px-6 py-3 rounded-2xl bg-white border border-gray-200/80 shadow-xs inline-flex items-center justify-center">
                                <img
                                    src={AIRTEL_LOGO}
                                    alt="Airtel Money"
                                    className="h-11 sm:h-12 w-auto object-contain"
                                />
                            </div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-0.5 text-[11px] font-bold text-red-700">
                                Airtel Money Express
                            </span>
                        </div>

                        <div className="pt-1">
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                {merchant.name}
                            </p>
                            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight mt-1">
                                {formatMoney(session.amount, session.currency)}
                            </h1>
                            <p className="text-xs font-mono text-gray-500 mt-1">
                                Ref: {session.merchant_reference}
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 flex items-start justify-between gap-2">
                            <div>
                                <p className="font-bold text-red-800">Airtel Money Notice</p>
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
                        <div className="py-5 text-center space-y-4">
                            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                                <div className="absolute inset-0 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
                                <img src={AIRTEL_LOGO} alt="Airtel Money" className="h-7 w-auto object-contain" />
                            </div>

                            <div>
                                <h2 className="text-base font-extrabold text-gray-900">Enter your Airtel Money PIN</h2>
                                <p className="text-xs text-gray-500 mt-1">
                                    USSD prompt sent to <strong className="text-gray-900">+{normalizedPreview || phone}</strong>
                                </p>
                            </div>

                            <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-100 px-3.5 py-1.5 text-xs font-semibold text-gray-700">
                                <span>Waiting for Airtel confirmation</span>
                                <span className="text-red-600 font-mono font-bold">{secondsLeft}s</span>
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
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                                    Airtel Money Phone Number
                                </label>
                                <div className="relative">
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
                                        placeholder="e.g. 0733123456 or 0100123456"
                                        autoFocus
                                        className="w-full rounded-2xl bg-gray-50 border border-gray-200 focus:border-[#E45C25] focus:outline-hidden pl-4 pr-20 py-4 text-base font-mono text-gray-900 placeholder-gray-400"
                                    />
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                        <img src={AIRTEL_LOGO} alt="Airtel Money" className="h-7 w-auto object-contain" />
                                    </div>
                                </div>

                                {normalizedPreview ? (
                                    <p className="mt-2 text-xs text-emerald-700 font-semibold">
                                        Prompt will be sent to +{normalizedPreview}
                                    </p>
                                ) : (
                                    <p className="mt-2 text-xs text-gray-400">
                                        Enter an active Airtel Money number (073x, 075x, 078x, or 010x).
                                    </p>
                                )}

                                {session.customer_phone && phone !== session.customer_phone && (
                                    <button
                                        type="button"
                                        onClick={() => setPhone(session.customer_phone)}
                                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#E45C25] hover:underline cursor-pointer"
                                    >
                                        Use contact number ({session.customer_phone})
                                    </button>
                                )}
                            </div>

                            <div className="rounded-2xl bg-gray-50 border border-gray-100 p-4 text-xs text-gray-600 space-y-1">
                                <p className="font-bold text-gray-900">How Airtel Money works:</p>
                                <p>1. Enter your Airtel Money phone number and tap Pay.</p>
                                <p>2. Approve the USSD pop-up on your phone with your PIN.</p>
                                <p>3. You will be redirected automatically once confirmed.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Bottom Action */}
                <div className="pt-8 space-y-4">
                    {!isWaitingForPin && (
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSending}
                            style={{ WebkitTapHighlightColor: 'transparent' }}
                            className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white py-4 rounded-2xl font-extrabold text-sm sm:text-base disabled:opacity-40 transition cursor-pointer active:scale-95 shadow-sm"
                        >
                            {isSending ? 'Sending Prompt...' : `Pay ${formatMoney(session.amount, session.currency)}`}
                        </button>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-gray-400 pt-2 border-t border-gray-100">
                        <a href={`/c/${encodeURIComponent(session.token)}`} className="text-gray-500 hover:text-gray-900 font-semibold">
                            ← Change method
                        </a>
                        <span>Secured by Evopay</span>
                    </div>
                </div>
            </main>
        </div>
    );
}