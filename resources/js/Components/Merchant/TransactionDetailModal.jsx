import { useState } from 'react';
import { router } from '@inertiajs/react';
import { formatMoney, PayLinkIllustration, resolvePaymentLogo } from './WalletOverview';

const isSessionExpired = (session) => {
    if (!session || session.status !== 'pending') return false;
    if (session.expires_at) {
        return Date.now() > new Date(session.expires_at).getTime();
    }
    const createdAt = new Date(session.created_at).getTime();
    return Date.now() - createdAt > 30 * 60 * 1000;
};

export default function TransactionDetailModal({
    selectedItem,
    onClose,
    copiedLinkUid,
    onCopyCheckoutLink,
}) {
    const [refundTarget, setRefundTarget] = useState(null);
    const [refundReason, setRefundReason] = useState('');

    const confirmRefund = (e) => {
        e.preventDefault();
        if (!refundTarget) return;

        router.post(
            `/merchant/sessions/${refundTarget.id}/refund`,
            { reason: refundReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRefundTarget(null);
                    setRefundReason('');
                    onClose();
                },
            }
        );
    };

    const selectedLogo = selectedItem
        ? resolvePaymentLogo(selectedItem.payment_method || selectedItem.channel || selectedItem.raw?.metadata?.payment_method)
        : null;

    const effectiveStatus = selectedItem
        ? (isSessionExpired(selectedItem.raw) ? 'expired' : selectedItem.status)
        : '';

    return (
        <>
            {/* TRANSACTION DETAIL MOBILE BOTTOM-SHEET / MODAL */}
            {selectedItem && (
                <div
                    onClick={onClose}
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-t-3xl sm:rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto -mt-1 mb-1 sm:hidden" />

                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div className="flex items-center gap-3 min-w-0">
                                {selectedLogo ? (
                                    <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 p-1.5 flex items-center justify-center flex-shrink-0">
                                        <img src={selectedLogo.src} alt={selectedLogo.alt} className="w-full h-full object-contain" />
                                    </div>
                                ) : selectedItem.isPaymentLink ? (
                                    <div className="w-10 h-10 rounded-xl bg-[#FFF8F5] border border-[#E45C25]/20 p-1 flex items-center justify-center flex-shrink-0">
                                        <PayLinkIllustration className="w-full h-full" gradId="evopayModalPayLinkGrad" />
                                    </div>
                                ) : null}

                                <div className="min-w-0">
                                    <h4 className="font-extrabold text-base text-gray-900 truncate">Transaction Receipt</h4>
                                    <p className="text-xs font-mono text-gray-500 truncate">{selectedItem.reference}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer flex-shrink-0 transition"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="rounded-2xl bg-gray-50 border border-gray-100 px-4 py-3 flex items-center justify-between">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                    Amount
                                </span>
                                <span className="text-lg font-extrabold text-gray-900 tabular-nums">
                                    {formatMoney(selectedItem.amount)} {selectedItem.currency || 'KES'}
                                </span>
                            </div>
                            <span
                                className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                                    effectiveStatus === 'paid' || effectiveStatus === 'completed'
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : effectiveStatus === 'failed'
                                            ? 'bg-red-100 text-red-700'
                                            : effectiveStatus === 'refunded'
                                                ? 'bg-purple-100 text-purple-700'
                                                : 'bg-amber-100 text-amber-800'
                                }`}
                            >
                                {effectiveStatus}
                            </span>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Customer</span>
                                <span className="font-semibold text-gray-900">{selectedItem.raw?.customer?.name || '—'}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Phone / Email</span>
                                <span className="font-medium text-gray-900">
                                    {selectedItem.raw?.customer?.phone || selectedItem.raw?.customer?.email || '—'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Channel</span>
                                <span className="font-semibold uppercase text-gray-900">
                                    {selectedItem.payment_method || selectedItem.channel || (selectedItem.isPaymentLink ? 'Payment Link' : '—')}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Receipt</span>
                                <span className="font-mono font-semibold text-emerald-700">
                                    {selectedItem.mpesa_receipt || selectedItem.destinationLabel || '—'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 gap-3">
                                <span className="text-gray-500 flex-shrink-0">Session Token</span>
                                <span className="font-mono text-gray-600 truncate">{selectedItem.raw?.token || selectedItem.reference}</span>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                            {selectedItem.isPaymentLink && selectedItem.status === 'pending' && selectedItem.checkout_url && (
                                <button
                                    type="button"
                                    onClick={() => onCopyCheckoutLink(selectedItem.uid, selectedItem.checkout_url)}
                                    className="flex-1 bg-[#E05A26] hover:bg-[#CF501D] text-white py-3 rounded-2xl font-bold text-xs transition cursor-pointer active:scale-95"
                                >
                                    {copiedLinkUid === selectedItem.uid ? 'Copied Link!' : 'Copy Pay Link'}
                                </button>
                            )}
                            {selectedItem.recordType === 'session' && selectedItem.status === 'paid' && (
                                <button
                                    type="button"
                                    onClick={() => setRefundTarget(selectedItem.raw)}
                                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-2xl font-bold text-xs transition cursor-pointer active:scale-95"
                                >
                                    Issue Refund
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 bg-gray-100 text-gray-800 py-3 rounded-2xl font-bold text-xs cursor-pointer hover:bg-gray-200 transition active:scale-95"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* REFUND MOBILE BOTTOM-SHEET / MODAL */}
            {refundTarget && (
                <div
                    onClick={() => setRefundTarget(null)}
                    className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-t-3xl sm:rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto -mt-1 mb-1 sm:hidden" />

                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-extrabold text-base text-gray-900">Issue Refund</h4>
                                <p className="text-xs text-gray-500">Ref: {refundTarget.merchant_reference}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRefundTarget(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={confirmRefund} className="space-y-4 text-xs">
                            <p className="text-gray-600 leading-relaxed">
                                You are about to refund{' '}
                                <strong className="text-gray-900">{formatMoney(refundTarget.amount)} KES</strong>. This will deduct from your available balance and dispatch a signed webhook.
                            </p>

                            <input
                                type="text"
                                value={refundReason}
                                onChange={(e) => setRefundReason(e.target.value)}
                                placeholder="Reason (e.g. Order cancellation)"
                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E05A26]"
                            />

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRefundTarget(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-3 rounded-2xl font-bold cursor-pointer hover:bg-gray-200 transition active:scale-95"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="w-2/3 bg-purple-600 text-white py-3 rounded-2xl font-bold hover:bg-purple-700 transition cursor-pointer active:scale-95"
                                >
                                    Process Refund
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}