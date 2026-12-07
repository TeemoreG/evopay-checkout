import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatDateShort = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-KE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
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

    // Filter to active orders that require collection scheduling
    const scheduleOrders = orders.filter((o) => ['paid', 'picked_up'].includes(o.status));

    const openModal = (order) => {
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

    const quickConfirm = (order) => {
        const reqDate =
            toDateInputValue(order.requested_pickup_date) ||
            toDateInputValue(order.delivery?.pickup_date) ||
            today;

        router.post(
            `/admin/orders/${order.id}/schedule`,
            {
                confirmed_pickup_date: reqDate >= today ? reqDate : today,
                schedule_status: 'confirmed',
                schedule_notes: order.schedule_notes || '',
            },
            { preserveScroll: true }
        );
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
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">
                    Collection Schedule
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                    Confirm requested customer collection slots or reschedule plant loading times.
                </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                {scheduleOrders.length === 0 ? (
                    <div className="p-12 text-center text-sm text-gray-500">
                        No active paid orders awaiting pickup at the moment.
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {scheduleOrders.map((order) => {
                            const reqDate = order.requested_pickup_date || order.delivery?.pickup_date;
                            const confDate = order.confirmed_pickup_date;
                            const isConfirmed = order.schedule_status === 'confirmed';
                            const isRescheduled = order.schedule_status === 'rescheduled';

                            return (
                                <div key={order.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-gray-900">{order.order_number}</span>
                                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                                isConfirmed
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : isRescheduled
                                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                            }`}>
                                                {isConfirmed ? 'Confirmed' : isRescheduled ? 'Rescheduled' : 'Awaiting Confirmation'}
                                            </span>
                                        </div>

                                        <p className="text-xs text-gray-600">
                                            <strong>{order.customer?.name}</strong> · {order.customer?.phone} · {order.delivery?.pickup_location_name}
                                        </p>

                                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 pt-0.5">
                                            <span>Requested: <strong className="text-gray-900">{formatDateShort(reqDate)}</strong></span>
                                            {confDate && (
                                                <span>Confirmed: <strong className="text-emerald-700">{formatDateShort(confDate)}</strong></span>
                                            )}
                                        </div>

                                        {order.schedule_notes && (
                                            <p className="text-[11px] text-gray-500 italic">Depot Note: {order.schedule_notes}</p>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {!isConfirmed && (
                                            <button
                                                type="button"
                                                onClick={() => quickConfirm(order)}
                                                className="bg-emerald-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
                                            >
                                                Confirm Requested Date
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => openModal(order)}
                                            className="bg-gray-100 border border-gray-200 text-gray-800 px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
                                        >
                                            {isConfirmed ? 'Reschedule' : 'Adjust Date / Note'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md w-full shadow-2xl space-y-4">
                        <div className="flex items-start justify-between pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="font-extrabold text-base text-gray-900">{selectedOrder.order_number}</h3>
                                <p className="text-xs text-gray-500">
                                    Customer requested: {formatDateShort(selectedOrder.requested_pickup_date || selectedOrder.delivery?.pickup_date)}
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

                        <form onSubmit={submit} className="space-y-3.5 text-sm">
                            <div>
                                <label className="block text-xs font-semibold text-gray-800 mb-1">Confirmed Date *</label>
                                <input
                                    type="date"
                                    min={today}
                                    value={form.confirmed_pickup_date}
                                    onChange={(e) => setForm((prev) => ({ ...prev, confirmed_pickup_date: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-800 mb-1">Decision</label>
                                <select
                                    value={form.schedule_status}
                                    onChange={(e) => setForm((prev) => ({ ...prev, schedule_status: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm"
                                >
                                    <option value="confirmed">Confirm Date</option>
                                    <option value="rescheduled">Reschedule Loading Date</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-800 mb-1">Depot Instructions / Note</label>
                                <textarea
                                    rows="3"
                                    value={form.schedule_notes}
                                    onChange={(e) => setForm((prev) => ({ ...prev, schedule_notes: e.target.value }))}
                                    placeholder="e.g. Loading bay 3 open at 9:00 AM."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm"
                                />
                            </div>

                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedOrder(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-2/3 bg-[#E05A26] text-white py-2.5 rounded-xl text-xs font-bold hover:bg-[#c94d1d] transition cursor-pointer disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save & Notify Customer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}