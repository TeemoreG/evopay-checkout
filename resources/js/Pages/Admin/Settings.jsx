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
    price_per_kg,
    price_per_km,
    free_radius_km,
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
    const locForm = useForm(emptyLocationForm);

    const { data, setData, post, processing, recentlySuccessful } = useForm({
        price_per_kg: price_per_kg ?? '20',
        price_per_km: price_per_km ?? '50',
        free_radius_km: free_radius_km ?? '3',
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
        post('/admin/settings', { preserveScroll: true });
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
            locForm.put(`/admin/pickup-locations/${editingLoc.id}`, {
                preserveScroll: true,
                onSuccess: () => setLocModalOpen(false),
            });
        } else {
            locForm.post('/admin/pickup-locations', {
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
            router.delete(`/admin/pickup-locations/${loc.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout title="Depots & Store Settings — Nyumba Admin" workspace="shop">
            <div className="mb-8">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#E05A26]">
                    Nyumba Store
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">
                    Pickup Depots &amp; Store Settings
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    Manage company pickup locations with direct Google Maps Place links, branding, and units.
                </p>
            </div>

            {recentlySuccessful && (
                <div className="max-w-4xl mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
                    Settings saved successfully.
                </div>
            )}

            <div className="max-w-4xl space-y-8">
                {/* Pickup Depots CRUD Section */}
                <section className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-extrabold text-gray-900">Pickup Depots</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Add plant or warehouse depots. Customers will be directed to the Google Maps place you paste here.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openCreateLocation}
                            className="bg-[#E05A26] text-white px-4 py-2.5 rounded-2xl font-bold text-xs hover:bg-[#CF501D] transition cursor-pointer shadow-xs"
                        >
                            + Add Pickup Depot
                        </button>
                    </div>

                    {pickup_locations.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center text-xs text-gray-400">
                            No pickup depots configured yet. Add your first depot to display pickup options at checkout.
                        </div>
                    ) : (
                        <div className="grid sm:grid-cols-2 gap-4">
                            {pickup_locations.map((loc) => {
                                const mapsUrl = loc.google_maps_url ||
                                    (loc.latitude && loc.longitude
                                        ? `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`
                                        : null);

                                return (
                                    <div
                                        key={loc.id}
                                        className={`rounded-3xl border p-5 flex flex-col justify-between gap-3 transition ${
                                            loc.is_active
                                                ? 'border-gray-200 bg-white hover:border-gray-300 shadow-xs'
                                                : 'border-gray-200 bg-gray-50/70 opacity-75'
                                        }`}
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#E05A26]">
                                                    {loc.company_name}
                                                </span>
                                                <span
                                                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                                        loc.is_active
                                                            ? 'text-emerald-700 bg-emerald-50'
                                                            : 'text-gray-500 bg-gray-100'
                                                    }`}
                                                >
                                                    {loc.is_active ? 'Active' : 'Hidden'}
                                                </span>
                                            </div>

                                            <p className="font-extrabold text-sm text-gray-900">{loc.name}</p>
                                            {loc.subtitle && <p className="text-xs text-gray-500">{loc.subtitle}</p>}
                                            <p className="text-xs text-gray-600">{loc.address}</p>

                                            {loc.operating_hours && (
                                                <p className="text-[11px] text-gray-400 pt-1">{loc.operating_hours}</p>
                                            )}
                                        </div>

                                        <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 text-xs font-bold">
                                            {mapsUrl ? (
                                                <a
                                                    href={mapsUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-[#E05A26] hover:underline"
                                                >
                                                    <span>Open Google Maps</span>
                                                    <span>↗</span>
                                                </a>
                                            ) : (
                                                <span className="text-gray-400 text-[11px]">No map link</span>
                                            )}

                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditLocation(loc)}
                                                    className="text-gray-700 hover:text-black cursor-pointer"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteLocation(loc)}
                                                    className="text-rose-600 hover:underline cursor-pointer"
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

                {/* General Shop Settings Form */}
                <form onSubmit={submit} className="space-y-6">
                    {/* Standalone Shop Branding */}
                    <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-4">
                        <div>
                            <h2 className="text-base font-extrabold text-gray-900">Shop Branding &amp; Receipt Contacts</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Displayed on customer receipts and pickup passes.
                            </p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Shop Name</label>
                                <input
                                    type="text"
                                    value={data.shop_name}
                                    onChange={(e) => setData('shop_name', e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Shop Logo URL (optional)</label>
                                <input
                                    type="url"
                                    value={data.shop_logo_url}
                                    onChange={(e) => setData('shop_logo_url', e.target.value)}
                                    placeholder="https://..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Support Phone</label>
                                <input
                                    type="text"
                                    value={data.shop_support_phone}
                                    onChange={(e) => setData('shop_support_phone', e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Support Email</label>
                                <input
                                    type="email"
                                    value={data.shop_support_email}
                                    onChange={(e) => setData('shop_support_email', e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Custom Quantity Measurements */}
                    <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs">
                        <h2 className="text-base font-extrabold text-gray-900 mb-1">Product Quantity Measurement Units</h2>
                        <p className="text-xs text-gray-500 mb-4">
                            Configure units available for cement and materials (e.g. bag, lorry, tonne, pallet).
                        </p>

                        <div className="flex gap-2 mb-4">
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
                                className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                            />
                            <button
                                type="button"
                                onClick={addMeasurement}
                                className="bg-[#E05A26] text-white px-5 py-2.5 rounded-2xl font-bold text-xs hover:bg-[#CF501D] transition cursor-pointer"
                            >
                                + Add
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {data.unit_measurements.map((unit) => (
                                <span
                                    key={unit}
                                    className="inline-flex items-center gap-2 bg-gray-100 text-gray-800 text-xs font-bold px-3 py-1.5 rounded-full"
                                >
                                    <span>{unit}</span>
                                    <button
                                        type="button"
                                        onClick={() => removeMeasurement(unit)}
                                        className="text-gray-400 hover:text-rose-600 font-bold cursor-pointer"
                                        title="Remove unit"
                                    >
                                        ✕
                                    </button>
                                </span>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full bg-gray-900 text-white py-4 rounded-2xl font-bold text-xs hover:bg-black transition disabled:opacity-50 cursor-pointer shadow-sm active:scale-98"
                    >
                        {processing ? 'Saving...' : 'Save Settings'}
                    </button>
                </form>
            </div>

            {/* Add / Edit Depot Modal (Direct Google Maps Place URL) */}
            {locModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 overflow-y-auto">
                    <div className="bg-white rounded-3xl border border-gray-200 p-6 max-w-lg w-full shadow-2xl space-y-4 my-6">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="text-base font-extrabold text-gray-900">
                                    {editingLoc ? 'Edit Pickup Depot' : 'Add Pickup Depot'}
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Copy and paste the exact Google Maps place link for this plant or depot.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLocModalOpen(false)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={submitLocation} className="space-y-3.5 text-xs">
                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">
                                        Company Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.company_name}
                                        onChange={(e) => locForm.setData('company_name', e.target.value)}
                                        placeholder="e.g. Mombasa Cement Limited"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                        required
                                    />
                                    {locForm.errors.company_name && (
                                        <p className="text-[11px] text-rose-600 mt-1">{locForm.errors.company_name}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">
                                        Depot / Plant Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.name}
                                        onChange={(e) => locForm.setData('name', e.target.value)}
                                        placeholder="e.g. Athi River Plant"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                        required
                                    />
                                    {locForm.errors.name && (
                                        <p className="text-[11px] text-rose-600 mt-1">{locForm.errors.name}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">
                                    Subtitle (optional)
                                </label>
                                <input
                                    type="text"
                                    value={locForm.data.subtitle}
                                    onChange={(e) => locForm.setData('subtitle', e.target.value)}
                                    placeholder="e.g. Factory Depot · Athi River"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">
                                    Physical Address *
                                </label>
                                <input
                                    type="text"
                                    value={locForm.data.address}
                                    onChange={(e) => locForm.setData('address', e.target.value)}
                                    placeholder="e.g. Mombasa Cement Limited - Athi River Plant, Athi River"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                    required
                                />
                                {locForm.errors.address && (
                                    <p className="text-[11px] text-rose-600 mt-1">{locForm.errors.address}</p>
                                )}
                            </div>

                            {/* Direct Google Maps Place URL */}
                            <div>
                                <label className="block font-bold text-gray-700 mb-1">
                                    Google Maps Place URL *
                                </label>
                                <input
                                    type="url"
                                    value={locForm.data.google_maps_url}
                                    onChange={(e) => locForm.setData('google_maps_url', e.target.value)}
                                    placeholder="https://www.google.com/maps/place/..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
                                <p className="text-[11px] text-gray-400 mt-1">
                                    Open Google Maps, search the plant or depot, click Share &rarr; Copy link, and paste it here.
                                </p>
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
                                    <label className="block font-bold text-gray-700 mb-1">
                                        Depot Phone (optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.contact_phone}
                                        onChange={(e) => locForm.setData('contact_phone', e.target.value)}
                                        placeholder="+254 790 200 200"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>
                                <div>
                                    <label className="block font-bold text-gray-700 mb-1">
                                        Operating Hours (optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.operating_hours}
                                        onChange={(e) => locForm.setData('operating_hours', e.target.value)}
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={locForm.data.is_active}
                                    onChange={(e) => locForm.setData('is_active', e.target.checked)}
                                    className="rounded border-gray-300 text-[#E05A26] focus:ring-[#E05A26]"
                                />
                                <span>Active (visible to shoppers at checkout)</span>
                            </label>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setLocModalOpen(false)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-3 rounded-2xl font-bold cursor-pointer hover:bg-gray-200 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={locForm.processing}
                                    className="w-2/3 bg-[#E05A26] text-white py-3 rounded-2xl font-bold hover:bg-[#CF501D] transition cursor-pointer active:scale-95 disabled:opacity-50"
                                >
                                    {locForm.processing
                                        ? 'Saving...'
                                        : editingLoc
                                            ? 'Update Depot'
                                            : 'Save Depot'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}