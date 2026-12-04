import { Link } from '@inertiajs/react';
import { useEffect } from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { useCart } from '../../Stores/cart';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

export default function CheckoutSuccess({ order = null }) {
    const clear = useCart((s) => s.clear);

    useEffect(() => {
        clear();
    }, []);

    const pickupName = order?.delivery?.pickup_location_name || 'Mombasa Cement Limited - Athi River Plant';
    const pickupAddress = order?.delivery?.pickup_location_address || 'Factory Depot, Athi River';
    const pickupDate = !empty(order?.delivery?.pickup_date)
        ? new Date(order.delivery.pickup_date).toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
        : 'Scheduled Date';

    return (
        <MainLayout minimal homeHref="/shop">
            <div className="max-w-xl mx-auto py-10 md:py-14">
                <div className="bg-white rounded-3xl border border-brand-border p-6 md:p-8 shadow-xs">
                    <div className="text-center">
                        <div className="w-16 h-16 mx-auto bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                        </div>
                        <h1 className="mt-5 text-2xl md:text-3xl font-extrabold text-brand-dark">
                            Payment Confirmed
                        </h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Thank you{order?.customer?.name ? `, ${order.customer.name}` : ''}. Your order has been received, paid, and scheduled for collection.
                        </p>
                    </div>

                    {order && (
                        <div className="mt-8 border-t border-brand-border pt-6 space-y-5 text-sm">
                            {/* Payment Metadata */}
                            <div className="grid grid-cols-2 gap-3 bg-brand-light rounded-2xl p-4 border border-brand-border">
                                <div>
                                    <p className="text-xs text-gray-400">Order Reference</p>
                                    <p className="font-bold font-mono text-brand-dark">{order.order_number}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-400">Payment Method</p>
                                    <p className="font-bold text-brand-dark uppercase">{order.payment_method}</p>
                                </div>
                                {order.mpesa_receipt && (
                                    <div>
                                        <p className="text-xs text-gray-400">M-Pesa Receipt</p>
                                        <p className="font-bold font-mono text-emerald-700">{order.mpesa_receipt}</p>
                                    </div>
                                )}
                                <div className={order.mpesa_receipt ? 'text-right' : 'col-span-2'}>
                                    <p className="text-xs text-gray-400">Fulfillment</p>
                                    <p className="font-semibold text-brand-dark">Store Pickup (Free)</p>
                                </div>
                            </div>

                            {/* Scheduled Pickup Card */}
                            <div className="rounded-2xl border-2 border-brand-primary/40 bg-brand-primary/5 p-4 sm:p-5 space-y-2">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-white border border-brand-primary/30 px-2.5 py-0.5 rounded-full shadow-2xs">
                                    <span>📍 Collection Pass Confirmed</span>
                                </span>
                                <h2 className="text-base font-extrabold text-brand-dark mt-1">
                                    {pickupName}
                                </h2>
                                <p className="text-xs text-gray-600">
                                    {pickupAddress}
                                </p>
                                <div className="pt-2 mt-2 border-t border-brand-primary/20 text-xs font-semibold text-brand-dark flex justify-between">
                                    <span>Scheduled Date:</span>
                                    <span className="text-brand-primary font-bold">{pickupDate}</span>
                                </div>
                                {order.delivery?.pickup_notes && (
                                    <p className="text-[11px] text-gray-500 italic mt-1">
                                        Notes: {order.delivery.pickup_notes}
                                    </p>
                                )}
                            </div>

                            {/* Items */}
                            <div>
                                <p className="text-xs font-bold uppercase text-gray-400 mb-2">Order Summary</p>
                                <div className="space-y-2">
                                    {(order.items || []).map((item, idx) => (
                                        <div key={idx} className="flex justify-between gap-3">
                                            <span className="text-gray-700">
                                                {item.qty} × {item.productName}
                                                {item.unitLabel ? <span className="text-gray-400"> ({item.unitLabel})</span> : null}
                                            </span>
                                            <span className="font-semibold text-brand-dark whitespace-nowrap">
                                                {formatKES(item.lineTotal)}
                                            </span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between text-gray-500 pt-1">
                                        <span>Collection Method</span>
                                        <span className="font-semibold text-emerald-700">Free Depot Pickup</span>
                                    </div>
                                </div>
                            </div>

                            {/* Total */}
                            <div className="border-t border-brand-border pt-4 flex justify-between items-center text-base">
                                <span className="font-bold text-brand-dark">Total Paid</span>
                                <span className="text-xl font-extrabold text-brand-primary">
                                    {formatKES(order.total_amount)}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        {order && (
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="bg-white border border-brand-border text-brand-dark px-5 py-3 rounded-xl font-bold text-sm hover:bg-gray-50 transition cursor-pointer inline-flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
                                </svg>
                                <span>Print Receipt</span>
                            </button>
                        )}
                        <Link
                            href="/shop"
                            className="bg-brand-primary text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-brand-secondary transition"
                        >
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}