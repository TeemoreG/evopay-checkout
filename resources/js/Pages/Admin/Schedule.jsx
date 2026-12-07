import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatDateShort = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-KE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
};

const toDateInputValue = (val) => {
    if (!val) return '';
    return String(val).slice(0, 10);
};

export default function AdminSchedule({ orders = [] }) {
    const today = new Date().toISOString().split('T')[0];
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [form, setForm] = useState({
        confirmed_pickup_date: today,
        schedule_status: 'confirmed',
        schedule_notes: '',
    });
    const [saving, setSaving] = useState(false);

    const scheduleOrders = orders.filter((o) => ['paid', 'picked_up'].includes(o.status));

    const openEdit = (order) => {
        const reqDate =
            toDateInputValue(order.requested_pickup_date) ||
            toDateInputValue(order.delivery?.pickup_date) ||
            today;
        const confDate = toDateInputValue(order.confirmed_pickup_date) || reqDate;

        setSelectedOrder(order);
        setForm({
            confirmed_pickup_date: confDate >= today ? confDate : today,
            schedule_status: order.schedule_status === 'rescheduled' ? 'rescheduled' : 'confirmed',
            schedule_notes: order.schedule_notes || '',
        });
    };

    const submit = (e) => {
        e.preventDefault();
        if (!selectedOrder) return;
        setSaving(true);

        router.post(
            `/admin/orders/${selectedOrder.id}/schedule`,
            form,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedOrder(null);
                    setSaving(false);
                },
                onError: () => setSaving(false),
            }
        );
    };

    return (
        <AdminLayout title="Collection Schedule — Nyumba Admin" workspace="shop">
            <Head title="Collection Schedule — Nyumba Admin" />

            <div className="mb-6 pb-4 border-b border-gray-200">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#E05A26]">
                    Depot Logistics
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight mt-0.5">
                    Collection Schedule
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Confirm requested customer collection slots or adjust loading dates.
                </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
                {scheduleOrders.length === 0 ? (
                    <div className="p-10 text-center text-xs text-gray-400">
                        No active orders awaiting pickup.
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {scheduleOrders.map((order) => {
                            const reqDate = order.requested_pickup_date || order.delivery?.pickup_date;
                            const confDate = order.confirmed_pickup_date;
                            const isConfirmed = order.schedule_status === 'confirmed';
                            const isRescheduled = order.schedule_status === 'rescheduled';

                            return (
                                <div key={order.id} className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-gray-50/60 transition">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-gray-900">{order.order_number}</span>

                                            {/* Refined schedule pill */}
                                            <span
                                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                                                    isConfirmed
                                                        ? 'text-emerald-700 bg-emerald-50/70 border-emerald-200/80'
                                                        : isRescheduled
                                                            ? 'text-sky-700 bg-sky-50/70 border-sky-200/80'
                                                            : 'text-amber-800 bg-amber-50/70 border-amber-200/80'
                                                }`}
                                            >
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full ${
                                                        isConfirmed
                                                            ? 'bg-emerald-500'
                                                            : isRescheduled
                                                                ? 'bg-sky-500'
                                                                : 'bg-amber-500'
                                                    }`}
                                                />
                                                <span>
                                                    {isConfirmed
                                                        ? 'Confirmed'
                                                        : isRescheduled
                                                            ? 'Rescheduled'
                                                            : 'Awaiting Confirmation'}
                                                </span>
                                            </span>
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            <strong className="text-gray-800 font-semibold">{order.customer?.name}</strong> · {order.customer?.phone}
                                            <span className="text-gray-400"> · {order.delivery?.pickup_location_name || 'Pickup Depot'}</span>
                                        </p>

                                        <div className="text-xs text-gray-500 flex gap-x-4 pt-0.5">
                                            <span>Requested: <strong className="text-gray-700">{formatDateShort(reqDate)}</strong></span>
                                            {confDate && (
                                                <span>Confirmed: <strong className="text-emerald-700">{formatDateShort(confDate)}</strong></span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Edit Button with subtle hover accent */}
                                    <button
                                        type="button"
                                        onClick={() => openEdit(order)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:border-[#E05A26] hover:text-[#E05A26] text-xs font-semibold transition cursor-pointer"
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                        </svg>
                                        <span>Edit Date</span>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl border border-gray-200 p-5 max-w-sm w-full shadow-xl space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="font-extrabold text-sm text-gray-900">{selectedOrder.order_number}</h3>
                                <p className="text-xs text-gray-500">
                                    Requested: {formatDateShort(selectedOrder.requested_pickup_date || selectedOrder.delivery?.pickup_date)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedOrder(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 text-xs font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-semibold text-gray-700 mb-1">Confirmed Date *</label>
                                <input
                                    type="date"
                                    min={today}
                                    value={form.confirmed_pickup_date}
                                    onChange={(e) => setForm((prev) => ({ ...prev, confirmed_pickup_date: e.target.value }))}
                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 mb-1">Status</label>
                                <select
                                    value={form.schedule_status}
                                    onChange={(e) => setForm((prev) => ({ ...prev, schedule_status: e.target.value }))}
                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                >
                                    <option value="confirmed">Confirm Date</option>
                                    <option value="rescheduled">Reschedule</option>
                                </select>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 mb-1">Depot Note (optional)</label>
                                <textarea
                                    rows="2"
                                    value={form.schedule_notes}
                                    onChange={(e) => setForm((prev) => ({ ...prev, schedule_notes: e.target.value }))}
                                    placeholder="e.g. Loading Bay 2 ready from 9am."
                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedOrder(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-2/3 bg-[#E05A26] text-white py-2 rounded-lg font-semibold hover:bg-[#c94d1d] transition cursor-pointer disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save & Notify'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}