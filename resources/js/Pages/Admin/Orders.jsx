import { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatMoney = (v) => Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 });

export default function AdminOrders({ orders = [] }) {
    const [actionOrder, setActionOrder] = useState(null);
    const [newStatus, setNewStatus] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSaveStatus = (e) => {
        e.preventDefault();
        setSaving(true);
        router.post(`/shop-admin/orders/${actionOrder.id}/status`, { status: newStatus }, {
            preserveScroll: true,
            onSuccess: () => { setActionOrder(null); setSaving(false); }
        });
    };

    return (
        <AdminLayout title="Shop Orders" workspace="shop">
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-black text-slate-900">Orders</h1>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="py-4 px-6 font-bold text-slate-600">Order Ref</th>
                                <th className="py-4 px-6 font-bold text-slate-600">Customer</th>
                                <th className="py-4 px-6 font-bold text-slate-600 text-right">Total</th>
                                <th className="py-4 px-6 font-bold text-slate-600 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {orders.map(order => (
                                <tr key={order.id} className="hover:bg-slate-50 transition">
                                    <td className="py-4 px-6 font-mono font-bold text-slate-900">{order.order_number}</td>
                                    <td className="py-4 px-6">
                                        <div className="font-bold text-slate-900">{order.customer?.name}</div>
                                        <div className="text-xs text-slate-500">{order.customer?.phone}</div>
                                    </td>
                                    <td className="py-4 px-6 text-right font-bold tabular-nums text-emerald-600">
                                        + {formatMoney(order.total_amount)}
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                        <button 
                                            onClick={() => openAction(order)}
                                            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-black transition cursor-pointer"
                                        >
                                            Update
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}