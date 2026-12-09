import { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const emptyLocationForm = {
    company_name: '',
    name: '',
    subtitle: '',
    address: '',
    google_maps_url: '',
    contact_phone: '',
    operating_hours: 'Mon–Fri 8:00 AM–5:30 PM · Sat 8:00 AM–1:30 PM',
    is_active: true,
};

export default function AdminSettings({
    unit_measurements = ['piece', 'bag', 'wheelbarrow', 'pickup', 'lorry', 'tonne'],
    pickup_locations = [],
    shop_name = 'Nyumba Cement',
    shop_logo_url = '',
    shop_support_phone = '+254 790 200 200',
    shop_support_email = 'sales@tuffsteel.co.ke',
}) {
    const [newUnit, setNewUnit] = useState('');
    const [locModalOpen, setLocModalOpen] = useState(false);
    const [editingLoc, setEditingLoc] = useState(null);
    const [activeTab, setActiveTab] = useState('depots'); // 'depots' | 'branding' | 'units'

    const locForm = useForm(emptyLocationForm);

    const { data, setData, post, processing, recentlySuccessful } = useForm({
        unit_measurements: unit_measurements,
        shop_name: shop_name ?? 'Nyumba Cement',
        shop_logo_url: shop_logo_url ?? '',
        shop_support_phone: shop_support_phone ?? '',
        shop_support_email: shop_support_email ?? '',
    });

    const addMeasurement = () => {
        const cleaned = newUnit.trim().toLowerCase();
        if (!cleaned) return;
        if (!data.unit_measurements.includes(cleaned)) {
            setData('unit_measurements', [...data.unit_measurements, cleaned]);
        }
        setNewUnit('');
    };

    const removeMeasurement = (unit) => {
        if (data.unit_measurements.length <= 1) return;
        setData(
            'unit_measurements',
            data.unit_measurements.filter((u) => u !== unit)
        );
    };

    const submit = (e) => {
        e.preventDefault();
        post('/shop-admin/settings', { preserveScroll: true });
    };

    const openCreateLocation = () => {
        setEditingLoc(null);
        locForm.setData(emptyLocationForm);
        locForm.clearErrors();
        setLocModalOpen(true);
    };

    const openEditLocation = (loc) => {
        setEditingLoc(loc);
        locForm.setData({
            company_name: loc.company_name || '',
            name: loc.name || '',
            subtitle: loc.subtitle || '',
            address: loc.address || '',
            google_maps_url: loc.google_maps_url || '',
            contact_phone: loc.contact_phone || '',
            operating_hours: loc.operating_hours || '',
            is_active: Boolean(loc.is_active),
        });
        locForm.clearErrors();
        setLocModalOpen(true);
    };

    const submitLocation = (e) => {
        e.preventDefault();
        if (editingLoc) {
            locForm.put(`/shop-admin/pickup-locations/${editingLoc.id}`, {
                preserveScroll: true,
                onSuccess: () => setLocModalOpen(false),
            });
        } else {
            locForm.post('/shop-admin/pickup-locations', {
                preserveScroll: true,
                onSuccess: () => {
                    locForm.reset();
                    setLocModalOpen(false);
                },
            });
        }
    };

    const deleteLocation = (loc) => {
        if (confirm(`Remove pickup depot "${loc.name}"? Existing orders will retain a snapshot of its address.`)) {
            router.delete(`/shop-admin/pickup-locations/${loc.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout title="Depots & Store Settings — Nyumba Cement" workspace="shop">
            {/* Header */}
            <div className="mb-6 flex flex-wrap justify-between items-end gap-3 px-1">
                <div>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                        Pickup Depots &amp; Store Settings
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Manage company pickup depots, Google Maps place links, branding, and measurement units.
                    </p>
                </div>
            </div>

            {recentlySuccessful && (
                <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
                    Settings saved successfully.
                </div>
            )}

            {/* Professional Section Tabs */}
            <div className="flex gap-1.5 p-1 bg-white border border-slate-200 rounded-2xl mb-5 max-w-md shadow-2xs">
                {[
                    { key: 'depots', label: 'Pickup Depots' },
                    { key: 'branding', label: 'Store Branding' },
                    { key: 'units', label: 'Measurement Units' },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                            activeTab === tab.key
                                ? 'bg-slate-900 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="max-w-4xl space-y-6">
                {/* TAB 1: PICKUP DEPOTS */}
                {activeTab === 'depots' && (
                    <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-black text-slate-900">Configured Pickup Depots</h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Depot name and operating hours shown here. Tap Edit to view or modify maps links.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={openCreateLocation}
                                className="bg-[#E05A26] hover:bg-[#CF501D] text-white px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer shadow-xs active:scale-95"
                            >
                                + Add Pickup Depot
                            </button>
                        </div>

                        {pickup_locations.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-400">
                                No pickup depots configured yet.
                            </div>
                        ) : (
                            <div className="grid sm:grid-cols-2 gap-3.5">
                                {pickup_locations.map((loc) => {
                                    const mapsUrl = loc.google_maps_url ||
                                        (loc.latitude && loc.longitude
                                            ? `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`
                                            : null);

                                    return (
                                        <div
                                            key={loc.id}
                                            className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition bg-white ${
                                                loc.is_active ? 'border-slate-200 shadow-2xs' : 'border-slate-200 opacity-60'
                                            }`}
                                        >
                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E05A26]">
                                                        {loc.company_name}
                                                    </span>
                                                    <span className={`text-[10px] font-bold uppercase ${loc.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>
                                                        {loc.is_active ? 'Active' : 'Hidden'}
                                                    </span>
                                                </div>

                                                <p className="font-extrabold text-sm text-slate-900">{loc.name}</p>
                                                <p className="text-xs text-slate-600 leading-snug">{loc.address}</p>

                                                {loc.operating_hours && (
                                                    <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-700 font-semibold">
                                                        <svg className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                            <circle cx="12" cy="12" r="10" />
                                                            <polyline points="12 6 12 12 16 14" />
                                                        </svg>
                                                        <span>{loc.operating_hours}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-bold">
                                                {mapsUrl ? (
                                                    <a
                                                        href={mapsUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-[#E05A26] hover:bg-orange-50 transition"
                                                    >
                                                        <span>Open Google Maps</span>
                                                        <span>↗</span>
                                                    </a>
                                                ) : (
                                                    <span className="text-slate-400 text-[11px]">No map link</span>
                                                )}

                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditLocation(loc)}
                                                        className="text-slate-700 hover:text-slate-900 cursor-pointer font-semibold"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteLocation(loc)}
                                                        className="text-rose-600 hover:underline cursor-pointer font-semibold"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {/* TAB 2: STORE BRANDING */}
                {activeTab === 'branding' && (
                    <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
                        <div>
                            <h2 className="text-sm font-black text-slate-900">Shop Branding &amp; Receipt Contacts</h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Displayed on customer receipts and pickup passes.
                            </p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4 text-xs">
                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Shop Name</label>
                                <input
                                    type="text"
                                    value={data.shop_name}
                                    onChange={(e) => setData('shop_name', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-semibold text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Shop Logo URL (optional)</label>
                                <input
                                    type="url"
                                    value={data.shop_logo_url}
                                    onChange={(e) => setData('shop_logo_url', e.target.value)}
                                    placeholder="https://..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Support Phone</label>
                                <input
                                    type="text"
                                    value={data.shop_support_phone}
                                    onChange={(e) => setData('shop_support_phone', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Support Email</label>
                                <input
                                    type="email"
                                    value={data.shop_support_email}
                                    onChange={(e) => setData('shop_support_email', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={processing}
                                className="bg-slate-900 hover:bg-black text-white px-5 py-3 rounded-xl font-bold text-xs transition cursor-pointer disabled:opacity-50"
                            >
                                {processing ? 'Saving...' : 'Save Store Branding'}
                            </button>
                        </div>
                    </form>
                )}

                {/* TAB 3: MEASUREMENT UNITS */}
                {activeTab === 'units' && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
                        <div>
                            <h2 className="text-sm font-black text-slate-900">Product Quantity Measurement Units</h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Configure units available for cement and materials (e.g. bag, lorry, tonne, pallet).
                            </p>
                        </div>

                        <div className="flex gap-2 max-w-md">
                            <input
                                type="text"
                                value={newUnit}
                                onChange={(e) => setNewUnit(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addMeasurement();
                                    }
                                }}
                                placeholder="e.g. lorry, wheelbarrow, pallet"
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                            />
                            <button
                                type="button"
                                onClick={addMeasurement}
                                className="bg-[#E05A26] text-white px-4 py-2.5 rounded-xl font-bold text-xs hover:bg-[#CF501D] transition cursor-pointer"
                            >
                                + Add
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                            {data.unit_measurements.map((unit) => (
                                <span
                                    key={unit}
                                    className="inline-flex items-center gap-2 bg-slate-100 text-slate-800 text-xs font-bold px-3.5 py-1.5 rounded-full"
                                >
                                    <span>{unit}</span>
                                    <button
                                        type="button"
                                        onClick={() => removeMeasurement(unit)}
                                        className="text-slate-400 hover:text-rose-600 font-bold cursor-pointer"
                                        title="Remove unit"
                                    >
                                        ✕
                                    </button>
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Add / Edit Depot Modal */}
            {locModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 overflow-y-auto">
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 max-w-lg w-full shadow-2xl space-y-4 my-6">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <h3 className="text-base font-extrabold text-slate-900">
                                    {editingLoc ? 'Edit Pickup Depot' : 'Add Pickup Depot'}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Copy and paste the exact Google Maps place link for this plant or depot.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLocModalOpen(false)}
                                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={submitLocation} className="space-y-3.5 text-xs">
                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Company Name *</label>
                                    <input
                                        type="text"
                                        value={locForm.data.company_name}
                                        onChange={(e) => locForm.setData('company_name', e.target.value)}
                                        placeholder="e.g. Mombasa Cement Limited"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Depot / Plant Name *</label>
                                    <input
                                        type="text"
                                        value={locForm.data.name}
                                        onChange={(e) => locForm.setData('name', e.target.value)}
                                        placeholder="e.g. Athi River Plant"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Subtitle (optional)</label>
                                <input
                                    type="text"
                                    value={locForm.data.subtitle}
                                    onChange={(e) => locForm.setData('subtitle', e.target.value)}
                                    placeholder="e.g. Factory Depot · Athi River"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Physical Address *</label>
                                <input
                                    type="text"
                                    value={locForm.data.address}
                                    onChange={(e) => locForm.setData('address', e.target.value)}
                                    placeholder="e.g. Mombasa Cement Limited - Athi River Plant, Athi River"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-slate-700 mb-1">Google Maps Place URL *</label>
                                <input
                                    type="url"
                                    value={locForm.data.google_maps_url}
                                    onChange={(e) => locForm.setData('google_maps_url', e.target.value)}
                                    placeholder="https://www.google.com/maps/place/..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    required
                                />
                                {locForm.data.google_maps_url && (
                                    <a
                                        href={locForm.data.google_maps_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E05A26] hover:underline mt-1"
                                    >
                                        <span>Test this Google Maps link</span>
                                        <span>↗</span>
                                    </a>
                                )}
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Depot Phone (optional)</label>
                                    <input
                                        type="text"
                                        value={locForm.data.contact_phone}
                                        onChange={(e) => locForm.setData('contact_phone', e.target.value)}
                                        placeholder="+254 790 200 200"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Operating Hours (optional)</label>
                                    <input
                                        type="text"
                                        value={locForm.data.operating_hours}
                                        onChange={(e) => locForm.setData('operating_hours', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={locForm.data.is_active}
                                    onChange={(e) => locForm.setData('is_active', e.target.checked)}
                                    className="rounded border-slate-300 text-[#E05A26] focus:ring-[#E05A26]"
                                />
                                <span>Active (visible to shoppers at checkout)</span>
                            </label>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setLocModalOpen(false)}
                                    className="w-1/3 bg-slate-100 text-slate-700 py-3 rounded-xl font-bold cursor-pointer hover:bg-slate-200 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={locForm.processing}
                                    className="w-2/3 bg-[#E05A26] text-white py-3 rounded-xl font-bold hover:bg-[#CF501D] transition cursor-pointer active:scale-95 disabled:opacity-50"
                                >
                                    {locForm.processing ? 'Saving...' : editingLoc ? 'Update Depot' : 'Save Depot'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}