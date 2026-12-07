import { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const emptyLocationForm = {
    company_name: '',
    name: '',
    subtitle: '',
    address: '',
    latitude: '',
    longitude: '',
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
            latitude: loc.latitude != null ? String(loc.latitude) : '',
            longitude: loc.longitude != null ? String(loc.longitude) : '',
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
        if (confirm(`Remove collection point "${loc.name}"? Existing orders will retain a snapshot of its address.`)) {
            router.delete(`/admin/pickup-locations/${loc.id}`, { preserveScroll: true });
        }
    };

    const previewCoordsUrl =
        locForm.data.latitude && locForm.data.longitude
            ? `https://www.google.com/maps/search/?api=1&query=${locForm.data.latitude},${locForm.data.longitude}`
            : null;

    return (
        <AdminLayout title="Depots & Store Settings — Nyumba Admin" workspace="shop">
            <div className="mb-8">
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-primary">
                    Nyumba Shop Admin
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-dark mt-1">
                    Depots &amp; Store Settings
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    Manage partner company collection depots, GPS coordinates, shop branding, and quantity units.
                </p>
            </div>

            {recentlySuccessful && (
                <div className="max-w-4xl mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                    Settings saved successfully.
                </div>
            )}

            <div className="max-w-4xl space-y-8">
                {/* Collection Points CRUD Section */}
                <section className="bg-white rounded-2xl border border-brand-border p-6 shadow-xs space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-bold text-brand-dark">Company Collection Points</h2>
                            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                                Add factory or partner depot addresses and GPS coordinates. Customers see a Google Maps link at checkout.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openCreateLocation}
                            className="bg-brand-primary text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm hover:bg-brand-secondary transition cursor-pointer"
                        >
                            + Add Collection Point
                        </button>
                    </div>

                    {pickup_locations.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-brand-border p-8 text-center text-sm text-gray-500">
                            No collection points configured yet. Add your first depot to show pickup options at checkout.
                        </div>
                    ) : (
                        <div className="grid sm:grid-cols-2 gap-4">
                            {pickup_locations.map((loc) => (
                                <div
                                    key={loc.id}
                                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                                        loc.is_active
                                            ? 'border-brand-border bg-white'
                                            : 'border-gray-200 bg-gray-50 opacity-75'
                                    }`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                                                {loc.company_name}
                                            </span>
                                            <span
                                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                                    loc.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-gray-100 text-gray-600 border-gray-200'
                                                }`}
                                            >
                                                {loc.is_active ? 'Active' : 'Hidden'}
                                            </span>
                                        </div>

                                        <p className="font-bold text-sm text-brand-dark">{loc.name}</p>
                                        {loc.subtitle && <p className="text-xs text-gray-500">{loc.subtitle}</p>}
                                        <p className="text-xs text-gray-600">{loc.address}</p>

                                        {loc.latitude != null && loc.longitude != null && (
                                            <p className="text-[11px] text-gray-500 pt-1">
                                                Coordinates: {loc.latitude}, {loc.longitude}
                                            </p>
                                        )}
                                        {loc.operating_hours && (
                                            <p className="text-[11px] text-gray-400">{loc.operating_hours}</p>
                                        )}
                                    </div>

                                    <div className="pt-3 border-t border-brand-border flex items-center justify-between gap-2 text-xs font-bold">
                                        <a
                                            href={loc.google_maps_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-brand-primary hover:underline"
                                        >
                                            See location →
                                        </a>
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => openEditLocation(loc)}
                                                className="text-brand-dark hover:underline cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => deleteLocation(loc)}
                                                className="text-red-600 hover:underline cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* General Shop Settings Form */}
                <form onSubmit={submit} className="space-y-6">
                    {/* Standalone Shop Branding */}
                    <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-xs space-y-4">
                        <div>
                            <h2 className="text-base font-bold text-brand-dark">Shop Branding &amp; Receipt Support</h2>
                            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                                Shown on customer PDF receipts and confirmation emails independently of Evopay Gateway.
                            </p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">Shop Name</label>
                                <input
                                    type="text"
                                    value={data.shop_name}
                                    onChange={(e) => setData('shop_name', e.target.value)}
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">Shop Logo URL (optional)</label>
                                <input
                                    type="url"
                                    value={data.shop_logo_url}
                                    onChange={(e) => setData('shop_logo_url', e.target.value)}
                                    placeholder="https://..."
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">Customer Support Phone</label>
                                <input
                                    type="text"
                                    value={data.shop_support_phone}
                                    onChange={(e) => setData('shop_support_phone', e.target.value)}
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">Customer Support Email</label>
                                <input
                                    type="email"
                                    value={data.shop_support_email}
                                    onChange={(e) => setData('shop_support_email', e.target.value)}
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Custom Quantity Measurements */}
                    <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-xs">
                        <h2 className="text-base font-bold text-brand-dark mb-1">Quantity Measurement Types</h2>
                        <p className="text-xs sm:text-sm text-gray-500 mb-4">
                            Add any measurement unit for your products (e.g. lorry, wheelbarrow, bag, tonne, pallet).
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
                                placeholder="e.g. lorry, wheelbarrow, half-lorry"
                                className="flex-1 bg-brand-input rounded-xl px-4 py-2.5 text-sm border border-transparent"
                            />
                            <button
                                type="button"
                                onClick={addMeasurement}
                                className="bg-brand-primary text-white px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-brand-secondary transition cursor-pointer"
                            >
                                + Add
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {data.unit_measurements.map((unit) => (
                                <span
                                    key={unit}
                                    className="inline-flex items-center gap-2 bg-brand-light border border-brand-border text-brand-dark text-xs font-semibold px-3 py-1.5 rounded-full"
                                >
                                    <span>{unit}</span>
                                    <button
                                        type="button"
                                        onClick={() => removeMeasurement(unit)}
                                        className="text-gray-400 hover:text-red-500 font-bold cursor-pointer inline-flex items-center"
                                        title="Remove measurement"
                                        aria-label={`Remove ${unit}`}
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </span>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full bg-brand-dark text-white py-3.5 rounded-xl font-bold text-sm hover:bg-black transition disabled:opacity-50 cursor-pointer"
                    >
                        {processing ? 'Saving...' : 'Save Store Settings'}
                    </button>
                </form>
            </div>

            {/* Add / Edit Collection Point Modal */}
            {locModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
                    <div className="bg-white rounded-2xl border border-brand-border p-6 max-w-lg w-full shadow-2xl space-y-4 my-6">
                        <div className="flex items-center justify-between pb-3 border-b border-brand-border">
                            <div>
                                <h3 className="text-lg font-extrabold text-brand-dark">
                                    {editingLoc ? 'Edit Collection Point' : 'Add Collection Point'}
                                </h3>
                                <p className="text-xs text-gray-500">
                                    Right-click any pin in Google Maps to copy its Latitude &amp; Longitude.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLocModalOpen(false)}
                                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer"
                                aria-label="Close"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submitLocation} className="space-y-3.5 text-sm">
                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-brand-dark mb-1">
                                        Company Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.company_name}
                                        onChange={(e) => locForm.setData('company_name', e.target.value)}
                                        placeholder="e.g. Bamburi Cement"
                                        className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                        required
                                    />
                                    {locForm.errors.company_name && (
                                        <p className="text-xs text-red-600 mt-1">{locForm.errors.company_name}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-brand-dark mb-1">
                                        Depot / Plant Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.name}
                                        onChange={(e) => locForm.setData('name', e.target.value)}
                                        placeholder="e.g. Bamburi Cement - Kitengela Depot"
                                        className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                        required
                                    />
                                    {locForm.errors.name && (
                                        <p className="text-xs text-red-600 mt-1">{locForm.errors.name}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">
                                    Subtitle (optional)
                                </label>
                                <input
                                    type="text"
                                    value={locForm.data.subtitle}
                                    onChange={(e) => locForm.setData('subtitle', e.target.value)}
                                    placeholder="e.g. Hardware & Cement · Namanga Road"
                                    className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">
                                    Physical Address *
                                </label>
                                <input
                                    type="text"
                                    value={locForm.data.address}
                                    onChange={(e) => locForm.setData('address', e.target.value)}
                                    placeholder="e.g. Plot 14, Namanga Road, Kitengela"
                                    className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                    required
                                />
                                {locForm.errors.address && (
                                    <p className="text-xs text-red-600 mt-1">{locForm.errors.address}</p>
                                )}
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-brand-dark mb-1">
                                        Latitude *
                                    </label>
                                    <input
                                        type="number"
                                        step="any"
                                        value={locForm.data.latitude}
                                        onChange={(e) => locForm.setData('latitude', e.target.value)}
                                        placeholder="-1.4748"
                                        className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                        required
                                    />
                                    {locForm.errors.latitude && (
                                        <p className="text-xs text-red-600 mt-1">{locForm.errors.latitude}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-brand-dark mb-1">
                                        Longitude *
                                    </label>
                                    <input
                                        type="number"
                                        step="any"
                                        value={locForm.data.longitude}
                                        onChange={(e) => locForm.setData('longitude', e.target.value)}
                                        placeholder="36.9602"
                                        className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                        required
                                    />
                                    {locForm.errors.longitude && (
                                        <p className="text-xs text-red-600 mt-1">{locForm.errors.longitude}</p>
                                    )}
                                </div>
                            </div>

                            {previewCoordsUrl && (
                                <div className="text-xs">
                                    <a
                                        href={previewCoordsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-bold text-brand-primary hover:underline"
                                    >
                                        Test these coordinates on Google Maps →
                                    </a>
                                </div>
                            )}

                            <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-brand-dark mb-1">
                                        Depot Phone (optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.contact_phone}
                                        onChange={(e) => locForm.setData('contact_phone', e.target.value)}
                                        placeholder="+254 790 200 200"
                                        className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-brand-dark mb-1">
                                        Operating Hours (optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={locForm.data.operating_hours}
                                        onChange={(e) => locForm.setData('operating_hours', e.target.value)}
                                        className="w-full bg-brand-input rounded-xl px-3.5 py-2.5 text-sm"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs font-semibold text-brand-dark cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={locForm.data.is_active}
                                    onChange={(e) => locForm.setData('is_active', e.target.checked)}
                                    className="rounded border-gray-300"
                                />
                                <span>Active (visible to shoppers at checkout)</span>
                            </label>

                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setLocModalOpen(false)}
                                    className="w-1/3 bg-gray-100 text-brand-dark py-3 rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={locForm.processing}
                                    className="w-2/3 bg-brand-primary text-white py-3 rounded-xl font-bold text-xs hover:bg-brand-secondary transition cursor-pointer disabled:opacity-50"
                                >
                                    {locForm.processing
                                        ? 'Saving...'
                                        : editingLoc
                                            ? 'Update Collection Point'
                                            : 'Save Collection Point'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}