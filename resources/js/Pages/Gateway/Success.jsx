import { Head } from '@inertiajs/react';
import MainLayout from '../../Layouts/MainLayout';

const formatMoney = (amount, currency = 'KES') =>
    `${currency} ` + Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const formatMethod = (method) => {
    const m = (method || '').toLowerCase();
    if (m.includes('mpesa')) return 'M-Pesa';
    if (m.includes('airtel')) return 'Airtel Money';
    if (m.includes('card') || m.includes('mpgs')) return 'Card (Visa / Mastercard)';
    return method || 'Paid';
};

export default function GatewaySuccess({ session, merchant }) {
    const receipt = session.mpesa_receipt || session.airtel_receipt;
    const receiptLabel = session.payment_method === 'airtel' ? 'Airtel Money Receipt' : 'M-Pesa Receipt';

    const paidAt = session.paid_at
        ? new Date(session.paid_at).toLocaleString('en-KE', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : null;

    return (
        <MainLayout minimal>
            <Head title={`Receipt ${session.merchant_reference} — ${merchant.name}`} />

            <div className="min-h-[82vh] flex flex-col justify-center py-6 sm:py-12 px-4 sm:px-6">
                <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-brand-border shadow-xs overflow-hidden print:border-0 print:shadow-none">
                    <div className="h-1.5 bg-brand-primary" />

                    <div className="p-6 sm:p-8">
                        {/* Merchant Header */}
                        <div className="flex items-center justify-between pb-5 border-b border-brand-border">
                            <div className="flex items-center gap-2.5 min-w-0">
                                {merchant.logo_url ? (
                                    <img
                                        src={merchant.logo_url}
                                        alt={merchant.name}
                                        className="h-7 max-w-[120px] object-contain"
                                    />
                                ) : (
                                    <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary font-bold text-xs flex items-center justify-center flex-shrink-0">
                                        {(merchant.name || 'EV').slice(0, 2).toUpperCase()}
                                    </div>
                                )}
                                <span className="text-sm font-bold text-brand-dark truncate">
                                    {merchant.name}
                                </span>
                            </div>

                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex-shrink-0">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                </svg>
                                <span>Paid</span>
                            </span>
                        </div>

                        {/* Hero Confirmation & Amount */}
                        <div className="py-6 border-b border-brand-border">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-brand-primary">
                                Payment Receipt
                            </p>
                            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight">
                                {formatMoney(session.amount, session.currency)}
                            </h1>
                            <p className="mt-1.5 text-xs sm:text-sm text-gray-500">
                                {session.customer?.name
                                    ? `Payment received from ${session.customer.name}.`
                                    : 'Your payment has been confirmed.'}
                            </p>
                        </div>

                        {/* Metadata Rows */}
                        <div className="py-5 space-y-3 text-sm">
                            <div className="flex justify-between gap-4">
                                <span className="text-gray-500">Reference</span>
                                <span className="font-bold text-brand-dark text-right">
                                    {session.merchant_reference}
                                </span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-gray-500">Payment Method</span>
                                <span className="font-semibold text-brand-dark text-right">
                                    {formatMethod(session.payment_method)}
                                </span>
                            </div>
                            {receipt && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-gray-500">{receiptLabel}</span>
                                    <span className="font-bold text-brand-dark text-right">{receipt}</span>
                                </div>
                            )}
                            {session.customer?.phone && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-gray-500">Phone</span>
                                    <span className="font-medium text-brand-dark text-right">
                                        {session.customer.phone}
                                    </span>
                                </div>
                            )}
                            {paidAt && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-gray-500">Paid At</span>
                                    <span className="font-medium text-brand-dark text-right">{paidAt}</span>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="pt-2 print:hidden">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="w-full bg-brand-dark text-white py-3.5 rounded-xl font-bold text-sm hover:bg-black transition cursor-pointer inline-flex items-center justify-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
                                </svg>
                                <span>Print / Save Receipt</span>
                            </button>
                        </div>

                        <div className="mt-5 pt-4 border-t border-brand-border text-center text-[11px] text-gray-400">
                            Powered by Evopay Checkout
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}