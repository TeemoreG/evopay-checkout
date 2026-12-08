import { useMemo, useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatMoney = (v) =>
    Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function AdminIndex({
    products = [],
    unit_measurements = ['piece', 'bag', 'wheelbarrow', 'pickup', 'lorry', 'tonne'],
}) {
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    const triggerToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3200);
    };

    const productForm = useForm({
        id: null,
        name: '',
        category: 'Building Materials',
        weight: '',
        short_description: '',
        image_url: '',
        units: [],
    });

    const isEditing = !!productForm.data.id;

    const metrics = useMemo(() => {
        const categories = new Set();
        let variantCount = 0;
        let priceSum = 0;
        let pricedUnits = 0;

        products.forEach((p) => {
            if (p.category) categories.add(p.category);
            (p.units || []).forEach((u) => {
                variantCount += 1;
                const price = Number(u.price_breaks?.[0]?.unit_price || 0);
                if (price > 0) {
                    priceSum += price;
                    pricedUnits += 1;
                }
            });
        });

        return {
            totalProducts: products.length,
            variantCount,
            categoryCount: categories.size,
            avgPrice: pricedUnits > 0 ? priceSum / pricedUnits : 0,
            categories: Array.from(categories),
        };
    }, [products]);

    const filteredProducts = useMemo(() => {
        return products.filter((p) => {
            if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
            const q = search.trim().toLowerCase();
            if (!q) return true;
            return (
                p.name?.toLowerCase().includes(q) ||
                p.sku?.toLowerCase().includes(q) ||
                p.category?.toLowerCase().includes(q)
            );
        });
    }, [products, categoryFilter, search]);

    const openCreateDrawer = () => {
        const defaultType = unit_measurements[0] || 'bag';
        productForm.setData({
            id: null,
            name: '',
            category: 'Building Materials',
            weight: '',
            short_description: '',
            image_url: '',
            units: [
                {
                    id: null,
                    unit_type: defaultType,
                    label: `1 ${defaultType.charAt(0).toUpperCase() + defaultType.slice(1)}`,
                    price: '',
                },
            ],
        });
        productForm.clearErrors();
        setDrawerOpen(true);
    };

    const openEditDrawer = (product) => {
        const mappedUnits = (product.units || []).map((u) => ({
            id: u.id,
            unit_type: u.unit_type,
            label: u.label,
            price: u.price_breaks?.[0]?.unit_price || '',
        }));

        productForm.setData({
            id: product.id,
            name: product.name,
            category: product.category,
            weight: product.weight || '',
            short_description: product.short_description || '',
            image_url: product.image_url || '',
            units: mappedUnits,
        });
        productForm.clearErrors();
        setDrawerOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();

        if (isEditing) {
            productForm.put(`/shop-admin/products/${productForm.data.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setDrawerOpen(false);
                    triggerToast('Product updated successfully.');
                },
            });
        } else {
            productForm.post('/shop-admin/products', {
                preserveScroll: true,
                onSuccess: () => {
                    setDrawerOpen(false);
                    triggerToast('Product added to catalog.');
                },
            });
        }
    };

    const deleteProduct = (product) => {
        if (confirm(`Delete "${product.name}" and all its pricing variants?`)) {
            router.delete(`/shop-admin/products/${product.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setDrawerOpen(false);
                    triggerToast('Product removed.');
                },
            });
        }
    };

    const addVariantField = () => {
        const defaultType = unit_measurements[0] || 'piece';
        productForm.setData('units', [
            ...productForm.data.units,
            {
                id: null,
                unit_type: defaultType,
                label: `1 ${defaultType.charAt(0).toUpperCase() + defaultType.slice(1)}`,
                price: '',
            },
        ]);
    };

    const updateVariantField = (index, field, value) => {
        const newUnits = [...productForm.data.units];
        newUnits[index][field] = value;
        productForm.setData('units', newUnits);
    };

    const removeVariantField = (index) => {
        const newUnits = [...productForm.data.units];
        newUnits.splice(index, 1);
        productForm.setData('units', newUnits);
    };

    return (
        <AdminLayout title="Inventory & Catalog — Nyumba Cement" workspace="shop">
            {/* Header */}
            <div className="mb-4 flex flex-wrap justify-between items-end gap-3">
                <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                        Nyumba Store
                    </span>
                    <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
                        Inventory &amp; Catalog
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Manage cement grades, weights, measurement variants, and unit prices.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreateDrawer}
                    className="inline-flex items-center gap-1.5 bg-[#E05A26] hover:bg-[#CF501D] text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs active:scale-95 cursor-pointer"
                >
                    <span>+ Add Product</span>
                </button>
            </div>

            {toastMsg && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
                    {toastMsg}
                </div>
            )}

            {/* Quick-Stat Executive KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Total Products
                    </span>
                    <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 tabular-nums">
                        {metrics.totalProducts}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Pricing Variants
                    </span>
                    <p className="text-lg sm:text-xl font-black text-[#E05A26] mt-0.5 tabular-nums">
                        {metrics.variantCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Categories
                    </span>
                    <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 tabular-nums">
                        {metrics.categoryCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Avg. Unit Price
                    </span>
                    <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 tabular-nums">
                        {formatMoney(metrics.avgPrice)} <span className="text-[11px] text-slate-400 font-semibold">KES</span>
                    </p>
                </div>
            </div>

            {/* Catalog List / Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
                <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/50">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        <button
                            type="button"
                            onClick={() => setCategoryFilter('all')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                                categoryFilter === 'all'
                                    ? 'bg-slate-900 text-white shadow-2xs'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            All ({products.length})
                        </button>
                        {metrics.categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setCategoryFilter(cat)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                                    categoryFilter === cat
                                        ? 'bg-slate-900 text-white shadow-2xs'
                                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <div className="w-full sm:w-64">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search product or SKU..."
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-[#E05A26]"
                        />
                    </div>
                </div>

                {filteredProducts.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400">
                        No products match your filter.
                    </div>
                ) : (
                    <>
                        {/* MOBILE VIEW */}
                        <div className="md:hidden divide-y divide-slate-100">
                            {filteredProducts.map((p) => {
                                const firstUnit = p.units?.[0];
                                const firstPrice = firstUnit?.price_breaks?.[0]?.unit_price;

                                return (
                                    <div
                                        key={p.id}
                                        onClick={() => openEditDrawer(p)}
                                        className="p-3.5 flex items-center justify-between gap-3 active:bg-slate-50 transition cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <img
                                                src={p.image_url || 'https://via.placeholder.com/80'}
                                                alt={p.name}
                                                className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-slate-50 flex-shrink-0"
                                            />
                                            <div className="min-w-0">
                                                <p className="font-extrabold text-xs text-slate-900 truncate">
                                                    {p.name}
                                                </p>
                                                <p className="text-[11px] text-slate-500 tabular-nums">
                                                    {p.category} · {p.weight || 0} kg · {(p.units || []).length} variants
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <p className="text-xs font-extrabold text-slate-900 tabular-nums">
                                                {firstPrice ? `${formatMoney(firstPrice)}` : '—'}
                                            </p>
                                            <span className="text-[10px] font-bold text-[#E05A26]">
                                                Action →
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* DESKTOP VIEW */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-100/60 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        <th className="py-2.5 px-3.5">Product</th>
                                        <th className="py-2.5 px-3.5">SKU</th>
                                        <th className="py-2.5 px-3.5">Category</th>
                                        <th className="py-2.5 px-3.5">Weight</th>
                                        <th className="py-2.5 px-3.5">Starting Price</th>
                                        <th className="py-2.5 px-3.5 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredProducts.map((p) => {
                                        const firstUnit = p.units?.[0];
                                        const firstPrice = firstUnit?.price_breaks?.[0]?.unit_price;

                                        return (
                                            <tr
                                                key={p.id}
                                                onClick={() => openEditDrawer(p)}
                                                className="hover:bg-slate-50/80 transition cursor-pointer group"
                                            >
                                                <td className="py-2.5 px-3.5">
                                                    <div className="flex items-center gap-3">
                                                        <img
                                                            src={p.image_url || 'https://via.placeholder.com/80'}
                                                            alt={p.name}
                                                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 bg-slate-50 flex-shrink-0"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="font-extrabold text-slate-900 truncate max-w-[220px]">
                                                                {p.name}
                                                            </p>
                                                            <p className="text-[11px] text-slate-400 tabular-nums">
                                                                {(p.units || []).length} variant{(p.units || []).length === 1 ? '' : 's'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3.5 font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                                                    {p.sku}
                                                </td>

                                                <td className="py-2.5 px-3.5 font-semibold text-slate-700 whitespace-nowrap">
                                                    {p.category}
                                                </td>

                                                <td className="py-2.5 px-3.5 font-bold text-slate-700 tabular-nums whitespace-nowrap">
                                                    {p.weight || 0} kg
                                                </td>

                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    {firstPrice ? (
                                                        <div>
                                                            <span className="font-extrabold text-slate-900 tabular-nums">
                                                                {formatMoney(firstPrice)} KES
                                                            </span>
                                                            <span className="block text-[10px] text-slate-400">
                                                                per {firstUnit.label}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-rose-600 font-bold">No pricing</span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openEditDrawer(p);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#E05A26] hover:text-[#E05A26] text-xs font-bold transition shadow-2xs cursor-pointer"
                                                    >
                                                        <span>Action</span>
                                                        <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#E05A26]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* LIGHT CLEAN SLIDE-OVER PRODUCT EDITOR */}
            {drawerOpen && (
                <div
                    onClick={() => setDrawerOpen(false)}
                    className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-xl h-full flex flex-col border-l border-slate-200 shadow-2xl"
                    >
                        {/* Clean Light Header */}
                        <div className="px-5 py-3.5 border-b border-slate-200 bg-white text-slate-900 flex items-center justify-between flex-shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                <button
                                    type="button"
                                    onClick={() => setDrawerOpen(false)}
                                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                    </svg>
                                </button>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                                        Catalog Manager
                                    </p>
                                    <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900 truncate">
                                        {isEditing ? productForm.data.name : 'New Catalog Product'}
                                    </h3>
                                </div>
                            </div>

                            {isEditing && (
                                <button
                                    type="button"
                                    onClick={() => deleteProduct(productForm.data)}
                                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer flex-shrink-0"
                                >
                                    Delete
                                </button>
                            )}
                        </div>

                        {/* Form Body */}
                        <form id="product-editor-form" onSubmit={submit} className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFC] text-xs">
                            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Product Name *</label>
                                    <input
                                        type="text"
                                        value={productForm.data.name}
                                        onChange={(e) => productForm.setData('name', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                        placeholder="e.g. Nyumba Cement 32.5N"
                                        required
                                    />
                                </div>

                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-bold text-slate-700 mb-1">Category *</label>
                                        <select
                                            value={productForm.data.category}
                                            onChange={(e) => productForm.setData('category', e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                        >
                                            <option value="Building Materials">Building Materials</option>
                                            <option value="Hardware">Hardware</option>
                                            <option value="Electronics">Electronics</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-slate-700 mb-1">Unit Weight (KG)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={productForm.data.weight}
                                            onChange={(e) => productForm.setData('weight', e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 tabular-nums focus:outline-hidden focus:border-[#E05A26]"
                                            placeholder="50"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Product Image URL</label>
                                    <input
                                        type="text"
                                        value={productForm.data.image_url}
                                        onChange={(e) => productForm.setData('image_url', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                        placeholder="https://..."
                                    />
                                </div>

                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Short Description</label>
                                    <textarea
                                        rows="3"
                                        value={productForm.data.short_description}
                                        onChange={(e) => productForm.setData('short_description', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>
                            </div>

                            {/* Variants Builder */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="font-extrabold text-slate-900 block">Units &amp; Pricing Variants</span>
                                        <span className="text-[11px] text-slate-400">Customers choose from these units at checkout</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addVariantField}
                                        className="bg-slate-900 hover:bg-black text-white px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition"
                                    >
                                        + Add Variant
                                    </button>
                                </div>

                                <div className="space-y-2.5">
                                    {productForm.data.units.map((unit, index) => {
                                        const measurementOptions = unit.unit_type && !unit_measurements.includes(unit.unit_type)
                                            ? [unit.unit_type, ...unit_measurements]
                                            : unit_measurements;

                                        return (
                                            <div key={index} className="grid grid-cols-12 gap-2 items-end bg-slate-50 border border-slate-200 p-3 rounded-xl">
                                                <div className="col-span-4">
                                                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Type</label>
                                                    <select
                                                        value={unit.unit_type}
                                                        onChange={(e) => updateVariantField(index, 'unit_type', e.target.value)}
                                                        className="w-full bg-white border border-slate-200 rounded-lg px-2 py-2 text-xs font-semibold"
                                                    >
                                                        {measurementOptions.map((m) => (
                                                            <option key={m} value={m}>{m}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="col-span-4">
                                                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Display Label</label>
                                                    <input
                                                        type="text"
                                                        value={unit.label}
                                                        onChange={(e) => updateVariantField(index, 'label', e.target.value)}
                                                        className="w-full bg-white border border-slate-200 rounded-lg px-2 py-2 text-xs font-semibold"
                                                        placeholder="50KG Bag"
                                                        required
                                                    />
                                                </div>
                                                <div className="col-span-3">
                                                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Price (KES)</label>
                                                    <input
                                                        type="number"
                                                        value={unit.price}
                                                        onChange={(e) => updateVariantField(index, 'price', e.target.value)}
                                                        className="w-full bg-white border border-slate-200 rounded-lg px-2 py-2 text-xs font-bold tabular-nums"
                                                        placeholder="750"
                                                        required
                                                    />
                                                </div>
                                                <div className="col-span-1 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => removeVariantField(index)}
                                                        className="p-2 text-rose-500 hover:text-rose-700 cursor-pointer"
                                                        title="Remove variant"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </form>

                        {/* Sticky Sub-Page Footer */}
                        <div className="p-4 border-t border-slate-200 bg-white flex gap-3 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-bold text-xs cursor-pointer transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="product-editor-form"
                                disabled={productForm.processing}
                                className="w-2/3 bg-[#E05A26] hover:bg-[#CF501D] text-white py-3 rounded-xl font-bold text-xs transition cursor-pointer disabled:opacity-50"
                            >
                                {productForm.processing ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}