import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { useCart } from '../../Stores/cart';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const formatMethod = (method) => {
    const m = (method || '').toLowerCase();
    if (m.includes('mpesa')) return 'M-Pesa';
    if (m.includes('airtel')) return 'Airtel Money';
    if (m.includes('card') || m.includes('mpgs')) return 'Card (Visa / Mastercard)';
    return method || 'Evopay Checkout';
};

const formatPickupDate = (dateStr) => {
    if (!dateStr) return 'To be scheduled';
    return new Date(dateStr).toLocaleDateString('en-KE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

export default function CheckoutSuccess({ order = null }) {
    const clear = useCart((s) => s.clear);
    const [receiptUrl, setReceiptUrl] = useState('');

    useEffect(() => {
        clear();
        if (order?.order_number && typeof window !== 'undefined') {
            setReceiptUrl(`${window.location.origin}/receipts/${encodeURIComponent(order.order_number)}`);
        }
    }, [order?.order_number]);

    const pickupName = order?.delivery?.pickup_location_name || 'Mombasa Cement Limited - Athi River Plant';
    const pickupAddress = order?.delivery?.pickup_location_address || 'Factory Depot, Athi River';
    const mapsUrl = order?.google_maps_url || order?.delivery?.google_maps_url || null;

    const scheduleStatus = order?.schedule_status || 'requested';
    const requestedDate = order?.requested_pickup_date || order?.delivery?.pickup_date;
    const confirmedDate = order?.confirmed_pickup_date;

    const paidDate = order?.created_at
        ? new Date(order.created_at).toLocaleString('en-KE', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : null;

    const currentStage =
        order?.status === 'delivered'
            ? 3
            : order?.status === 'picked_up' || ['confirmed', 'rescheduled'].includes(scheduleStatus)
                ? 2
                : 1;

    const qrSrc = receiptUrl
        ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(receiptUrl)}`
        : null;

    return (
        <MainLayout minimal homeHref="/shop">
            <Head title={order ? `Receipt ${order.order_number} — Evopay` : 'Order Confirmed — Evopay'} />

            <div className="max-w-lg mx-auto py-6 sm:py-10">
                <div className="bg-white rounded-2xl border border-brand-border shadow-xs overflow-hidden print:border-0 print:shadow-none">
                    <div className="h-1.5 bg-brand-primary" />

                    <div className="p-6 sm:p-8">
                        {/* Header */}
                        <div className="flex items-center justify-between pb-5 border-b border-brand-border">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-brand-primary">
                                    Official Order Receipt
                                </p>
                                <h1 className="text-xl sm:text-2xl font-extrabold text-brand-dark mt-1">
                                    Payment Confirmed
                                </h1>
                            </div>

                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                </svg>
                                <span>Paid</span>
                            </span>
                        </div>

                        {!order ? (
                            <div className="py-10 text-center space-y-4">
                                <p className="text-sm text-gray-600">
                                    Your order payment has been received. Return to the shop to browse more products.
                                </p>
                                <Link
                                    href="/shop"
                                    className="inline-block bg-brand-primary text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-brand-secondary transition"
                                >
                                    Back to Shop
                                </Link>
                            </div>
                        ) : (
                            <div className="divide-y divide-brand-border">
                                {/* Amount Summary */}
                                <div className="py-5 flex items-baseline justify-between gap-4">
                                    <div>
                                        <p className="text-xs font-medium text-gray-500">Total Amount Paid</p>
                                        <p className="text-xs text-gray-400 mt-0.5">
                                            {order.customer?.name ? `Received from ${order.customer.name}` : 'Confirmed via Evopay'}
                                        </p>
                                    </div>
                                    <p className="text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight">
                                        {formatKES(order.total_amount)}
                                    </p>
                                </div>

                                {/* Key-Value Receipt Metadata */}
                                <div className="py-4 space-y-2.5 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <span className="text-gray-500">Order Reference</span>
                                        <span className="font-bold text-brand-dark">{order.order_number}</span>
                                    </div>
                                    {order.mpesa_receipt && (
                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-500">M-Pesa Receipt</span>
                                            <span className="font-bold text-brand-dark">{order.mpesa_receipt}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between gap-4">
                                        <span className="text-gray-500">Payment Method</span>
                                        <span className="font-semibold text-brand-dark">
                                            {formatMethod(order.payment_method)}
                                        </span>
                                    </div>
                                    {order.customer?.phone && (
                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-500">Customer Phone</span>
                                            <span className="font-medium text-brand-dark">{order.customer.phone}</span>
                                        </div>
                                    )}
                                    {paidDate && (
                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-500">Date</span>
                                            <span className="font-medium text-brand-dark">{paidDate}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Collection Depot & Two-Way Schedule Status */}
                                <div className="py-5 space-y-4">
                                    <div className="rounded-xl bg-brand-light border border-brand-border p-4 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-primary">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                                                </svg>
                                                <span>Collection Depot</span>
                                            </div>

                                            <span
                                                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                                                    scheduleStatus === 'confirmed'
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : scheduleStatus === 'rescheduled'
                                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                            : 'bg-amber-50 text-amber-800 border-amber-200'
                                                }`}
                                            >
                                                {scheduleStatus === 'confirmed'
                                                    ? 'Schedule Confirmed'
                                                    : scheduleStatus === 'rescheduled'
                                                        ? 'Rescheduled by Depot'
                                                        : 'Pending Depot Confirmation'}
                                            </span>
                                        </div>

                                        <p className="text-sm font-bold text-brand-dark">{pickupName}</p>
                                        <p className="text-xs text-gray-500">{pickupAddress}</p>

                                        {mapsUrl && (
                                            <div className="print:hidden">
                                                <a
                                                    href={mapsUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                                                >
                                                    <span>See location on Google Maps</span>
                                                    <span>→</span>
                                                </a>
                                            </div>
                                        )}

                                        <div className="pt-2.5 border-t border-brand-border space-y-1.5 text-xs">
                                            {confirmedDate ? (
                                                <div className="flex items-center justify-between">
                                                    <span className="text-gray-500">Confirmed Pickup Date</span>
                                                    <span className="font-bold text-emerald-700">
                                                        {formatPickupDate(confirmedDate)}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between">
                                                    <span className="text-gray-500">Requested Pickup Date</span>
                                                    <span className="font-bold text-brand-dark">
                                                        {formatPickupDate(requestedDate)}
                                                    </span>
                                                </div>
                                            )}

                                            {scheduleStatus === 'requested' && (
                                                <p className="text-[11px] text-gray-500 pt-0.5">
                                                    The depot team will confirm or adjust your collection date via SMS and Email.
                                                </p>
                                            )}

                                            {order.schedule_notes && (
                                                <p className="text-xs text-brand-dark pt-1">
                                                    Depot Note: {order.schedule_notes}
                                                </p>
                                            )}

                                            {order.delivery?.pickup_notes && (
                                                <p className="text-xs text-gray-500 pt-0.5">
                                                    Your Note: {order.delivery.pickup_notes}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Compact Fulfillment Stepper */}
                                    <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
                                        {[
                                            { step: 1, label: 'Payment Paid' },
                                            { step: 2, label: 'Schedule Confirmed' },
                                            { step: 3, label: 'Collected' },
                                        ].map((s) => {
                                            const active = currentStage >= s.step;
                                            return (
                                                <div key={s.step} className="space-y-1.5">
                                                    <div
                                                        className={`h-1.5 rounded-full ${
                                                            active ? 'bg-brand-primary' : 'bg-gray-200'
                                                        }`}
                                                    />
                                                    <p className={active ? 'text-brand-dark font-bold' : 'text-gray-400'}>
                                                        {s.label}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Itemized Breakdown Table */}
                                <div className="py-5">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-brand-border text-[11px] font-bold uppercase tracking-wider text-gray-400 text-left">
                                                <th className="pb-2">Item</th>
                                                <th className="pb-2 text-center">Qty</th>
                                                <th className="pb-2 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {(order.items || []).map((item, idx) => (
                                                <tr key={idx}>
                                                    <td className="py-2.5 pr-3">
                                                        <p className="font-semibold text-brand-dark">{item.productName}</p>
                                                        {item.unitLabel && (
                                                            <p className="text-xs text-gray-500">{item.unitLabel}</p>
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 text-center font-medium text-brand-dark">
                                                        {item.qty}
                                                    </td>
                                                    <td className="py-2.5 text-right font-semibold text-brand-dark whitespace-nowrap">
                                                        {formatKES(item.lineTotal)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    <div className="mt-3 pt-3 border-t border-brand-border space-y-1.5 text-sm">
                                        <div className="flex justify-between text-gray-500">
                                            <span>Store Pickup</span>
                                            <span className="font-semibold text-brand-dark">Free</span>
                                        </div>
                                        <div className="flex justify-between items-baseline pt-2 border-t border-brand-dark/15">
                                            <span className="font-bold text-brand-dark">Total Paid</span>
                                            <span className="text-lg font-extrabold text-brand-primary">
                                                {formatKES(order.total_amount)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* QR Verification */}
                                {qrSrc && (
                                    <div className="py-5 text-center space-y-2">
                                        <div className="inline-block p-2.5 bg-white border border-brand-border rounded-xl">
                                            <img
                                                src={qrSrc}
                                                alt={`Verification QR code for ${order.order_number}`}
                                                className="w-28 h-28 object-contain"
                                            />
                                        </div>
                                        <p className="text-xs text-gray-500">
                                            Scan to view or verify your official receipt online
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Actions */}
                        {order && (
                            <div className="pt-5 border-t border-brand-border flex flex-col sm:flex-row gap-3 print:hidden">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="flex-1 bg-brand-dark text-white px-5 py-3 rounded-xl font-bold text-sm hover:bg-black transition cursor-pointer inline-flex items-center justify-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
                                    </svg>
                                    <span>Print Receipt</span>
                                </button>
                                <Link
                                    href="/shop"
                                    className="flex-1 bg-brand-primary text-white px-5 py-3 rounded-xl font-bold text-sm hover:bg-brand-secondary transition text-center"
                                >
                                    Continue Shopping
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}