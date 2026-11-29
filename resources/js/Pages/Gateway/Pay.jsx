import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import axios from 'axios';

const formatAmount = (v, currency = 'KES') =>
    `${currency} ` + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const paymentMethods = [
    {
        key: 'mpesa',
        label: 'M-Pesa',
        subtitle: 'Instant STK prompt',
        image: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png',
        disabled: false,
    },
    {
        key: 'card',
        label: 'Card',
        subtitle: 'Visa / Mastercard',
        image: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000459/visa_mx9x3z.jpg',
        disabled: false,
    },
    {
        key: 'airtel',
        label: 'Airtel Money',
        subtitle: 'Coming soon',
        image: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000336/Airtel-Money-Logo_zhsldw.png',
        disabled: true,
    },
];

export default function GatewayPay({ session, merchant }) {
    const [selected, setSelected] = useState('mpesa');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(session.failure_reason || null);

    const linkTitle = session.metadata?.title || 'Payment Request';
    const linkDescription = session.metadata?.description || null;

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const urlError = params.get('error');
        if (urlError) {
            setError(urlError);
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, []);

    const handleContinue = async () => {
        if (isLoading) return;
        setError(null);

        if (selected === 'mpesa') {
            router.visit(`/c/${encodeURIComponent(session.token)}/mpesa`);
            return;
        }

        if (selected === 'card') {
            setIsLoading(true);
            try {
                const res = await axios.post(`/c/${encodeURIComponent(session.token)}/mpgs/init`);

                if (res.data.status === 'redirect' && res.data.url) {
                    window.location.href = res.data.url;
                    return;
                }

                setError('Could not initialize card checkout. Please try again.');
                setIsLoading(false);
            } catch (err) {
                setError(
                    err.response?.data?.error ||
                    err.response?.data?.message ||
                    'Could not initialize card checkout. Please try again.'
                );
                setIsLoading(false);
            }
        }
    };

    return (
        <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-between">
            <Head title={`Pay ${merchant.name} — Evopay`} />

            {/* Top Bar */}
            <header className="border-b border-gray-100 px-4 sm:px-6 h-14 flex items-center justify-between max-w-2xl w-full mx-auto">
                <div className="flex items-center gap-2">
                    <img
                        src="/images/logo.png"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        alt="Evopay"
                        className="h-6 w-auto object-contain"
                    />
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <span>Encrypted</span>
                </div>
            </header>

            {/* Main Edge-to-Edge Responsive Checkout Sheet */}
            <main className="flex-1 w-full max-w-lg mx-auto px-5 py-6 sm:py-10 flex flex-col justify-between">
                <div className="space-y-6">
                    {/* Merchant Identity + Amount Summary (Flat, no heavy card box) */}
                    <div className="text-center space-y-3 pb-6 border-b border-gray-100">
                        <div className="flex justify-center">
                            {merchant.logo_url ? (
                                <img
                                    src={merchant.logo_url}
                                    alt={merchant.name}
                                    className="w-12 h-12 rounded-2xl object-contain border border-gray-100 p-1"
                                />
                            ) : (
                                <div className="w-12 h-12 rounded-2xl bg-[#E45C25]/10 text-[#E45C25] font-black text-base flex items-center justify-center">
                                    {(merchant.name || 'M').slice(0, 2).toUpperCase()}
                                </div>
                            )}
                        </div>

                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                Pay {merchant.name}
                            </p>
                            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight mt-1">
                                {formatAmount(session.amount, session.currency)}
                            </h1>
                            {session.metadata?.source === 'payment_link' && (
                                <p className="text-sm font-bold text-gray-800 mt-1.5">{linkTitle}</p>
                            )}
                            {linkDescription && (
                                <p className="text-xs text-gray-500 mt-0.5 max-w-sm mx-auto">{linkDescription}</p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-gray-500 pt-1">
                            <span>
                                Ref: <strong className="font-mono text-gray-700">{session.merchant_reference}</strong>
                            </span>
                            {session.customer?.name && (
                                <span>
                                    Customer: <strong className="text-gray-700">{session.customer.name}</strong>
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Error Banner */}
                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 flex items-start justify-between gap-2">
                            <div>
                                <p className="font-bold text-red-800">Payment not completed</p>
                                <p className="mt-0.5">{error}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setError(null)}
                                className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer flex-shrink-0"
                            >
                                Dismiss
                            </button>
                        </div>
                    )}

                    {/* Payment Method Selector */}
                    <div className="space-y-2.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                            Choose Payment Method
                        </p>

                        <div className="divide-y divide-gray-100 border-y border-gray-100">
                            {paymentMethods.map((pm) => {
                                const isSelected = selected === pm.key;
                                return (
                                    <button
                                        key={pm.key}
                                        type="button"
                                        disabled={pm.disabled || isLoading}
                                        onClick={() => setSelected(pm.key)}
                                        className={`w-full py-4 px-2 flex items-center justify-between gap-3 text-left transition ${
                                            pm.disabled
                                                ? 'opacity-45 cursor-not-allowed'
                                                : 'hover:bg-gray-50/70 cursor-pointer'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className="w-12 h-9 rounded-lg bg-gray-50 border border-gray-100 p-1 flex items-center justify-center flex-shrink-0">
                                                <img
                                                    src={pm.image}
                                                    alt={pm.label}
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-bold text-sm text-gray-900">{pm.label}</p>
                                                <p className="text-xs text-gray-500">{pm.subtitle}</p>
                                            </div>
                                        </div>

                                        {pm.disabled ? (
                                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-500">
                                                Soon
                                            </span>
                                        ) : (
                                            <span
                                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                                                    isSelected
                                                        ? 'border-[#E45C25] bg-[#E45C25]'
                                                        : 'border-gray-300 bg-white'
                                                }`}
                                            >
                                                {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Bottom Action & Trust Bar */}
                <div className="pt-8 space-y-4">
                    <button
                        type="button"
                        onClick={handleContinue}
                        disabled={isLoading}
                        className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white py-4 rounded-2xl font-extrabold text-sm sm:text-base transition disabled:opacity-50 flex justify-center items-center cursor-pointer"
                    >
                        {isLoading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : selected === 'card' ? (
                            `Continue to Card · ${formatAmount(session.amount, session.currency)}`
                        ) : (
                            `Pay with M-Pesa · ${formatAmount(session.amount, session.currency)}`
                        )}
                    </button>

                    <div className="text-center space-y-2">
                        {session.cancel_url && (
                            <a
                                href={session.cancel_url}
                                className="inline-block text-xs font-semibold text-gray-500 hover:text-gray-900 transition"
                            >
                                ← Cancel and return to {merchant.name}
                            </a>
                        )}
                        <p className="text-[11px] text-gray-400">
                            Powered by Evopay · Safaricom M-Pesa · Mastercard
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}