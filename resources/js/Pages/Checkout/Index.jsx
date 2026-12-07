import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { useCart } from '../../Stores/cart';
import axios from 'axios';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const defaultPickupLocations = [
    {
        id: 'athi_river',
        company_name: 'Mombasa Cement Limited',
        name: 'Mombasa Cement Limited - Athi River Plant',
        subtitle: 'Cement manufacturer · Athi River Plant',
        address: 'Mombasa Cement Limited - Athi River Plant, Athi River',
        google_maps_url: 'https://www.google.com/maps/search/?api=1&query=-1.4547,36.9784',
        operating_hours: 'Mon–Fri 8:00 AM–5:30 PM · Sat 8:00 AM–1:30 PM',
    },
    {
        id: 'mombasa_road',
        company_name: 'Tuff and Steel',
        name: 'Tuff and Steel - Mombasa Road',
        subtitle: 'Hardware & Steel · Mombasa Road, next to Imaara Mall',
        address: 'Tuffsteel Distribution Center, Mombasa Road, Nairobi',
        google_maps_url: 'https://www.google.com/maps/search/?api=1&query=-1.3264,36.8856',
        operating_hours: 'Mon–Fri 8:00 AM–5:30 PM · Sat 8:00 AM–1:30 PM',
    },
];

const getGoogleMapsUrl = (loc) => {
    if (!loc) return null;
    if (loc.google_maps_url) return loc.google_maps_url;
    if (loc.latitude != null && loc.longitude != null) {
        return `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.address || loc.name)}`;
};

export default function CheckoutIndex({ pickup_locations = [] }) {
    const locations = pickup_locations.length > 0 ? pickup_locations : defaultPickupLocations;
    const { items, setQty, removeItem } = useCart();
    const [isProcessing, setIsProcessing] = useState(false);
    const [paymentError, setPaymentError] = useState(null);

    const today = new Date().toISOString().split('T')[0];

    const [form, setForm] = useState({
        customer: { name: '', phone: '', email: '' },
        delivery: {
            pickup_location: locations[0]?.id || '',
            pickup_date: today,
            pickup_notes: '',
        },
        delivery_method: 'pickup',
    });

    const [errors, setErrors] = useState({});

    const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
    const totalWeight = items.reduce((acc, item) => acc + (item.qty * parseFloat(item.weight || 0)), 0);
    const total = subtotal;

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const urlError = params.get('error');
        if (urlError) {
            setPaymentError(urlError);
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, []);

    const showError = (message) => {
        setPaymentError(message);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const clearFieldError = (key) => {
        if (errors[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const updateCustomer = (key, value) => {
        setForm((f) => ({ ...f, customer: { ...f.customer, [key]: value } }));
        clearFieldError(`customer.${key}`);
    };

    const updateDelivery = (key, value) => {
        setForm((f) => ({ ...f, delivery: { ...f.delivery, [key]: value } }));
        clearFieldError(`delivery.${key}`);
    };

    const validateForm = () => {
        const errs = {};

        if (!form.customer.name.trim()) {
            errs['customer.name'] = 'Please enter your full name.';
        }

        const phoneDigits = form.customer.phone.replace(/\D/g, '');
        if (!phoneDigits) {
            errs['customer.phone'] = 'Please enter your phone number.';
        } else if (phoneDigits.length < 9 || phoneDigits.length > 12) {
            errs['customer.phone'] = 'Please enter a valid phone number (e.g. 0712345678).';
        }

        if (form.customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customer.email.trim())) {
            errs['customer.email'] = 'Please enter a valid email address.';
        }

        if (!form.delivery.pickup_location) {
            errs['delivery.pickup_location'] = 'Please select a collection depot.';
        }

        if (!form.delivery.pickup_date) {
            errs['delivery.pickup_date'] = 'Please select a preferred pickup date.';
        } else if (form.delivery.pickup_date < today) {
            errs['delivery.pickup_date'] = 'Collection date cannot be in the past.';
        }

        return errs;
    };

    const submit = async (e) => {
        e.preventDefault();

        if (items.length === 0) {
            showError('Your cart is empty. Please add items before checking out.');
            return;
        }

        const validationErrors = validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            showError('Please check the highlighted details below to continue.');
            return;
        }

        setPaymentError(null);
        setErrors({});
        setIsProcessing(true);

        try {
            const response = await axios.post('/checkout/process', {
                items: items,
                subtotal: subtotal,
                delivery_method: 'pickup',
                customer: form.customer,
                delivery: form.delivery,
            });

            if (response.data.status === 'redirect' && response.data.url) {
                window.location.href = response.data.url;
                return;
            }

            showError('Unable to proceed to payment. Please try again.');
            setIsProcessing(false);
        } catch (error) {
            console.error(error);

            if (error.response?.status === 422 && error.response?.data?.errors) {
                const backendErrors = {};
                Object.entries(error.response.data.errors).forEach(([k, v]) => {
                    backendErrors[k] = Array.isArray(v) ? v[0] : v;
                });
                setErrors(backendErrors);
                showError('Please correct the highlighted fields below.');
            } else {
                showError(
                    error.response?.data?.error ||
                    'Something went wrong while setting up payment. Please try again.'
                );
            }

            setIsProcessing(false);
        }
    };

    const selectedDepot = locations.find((l) => String(l.id) === String(form.delivery.pickup_location));
    const selectedDepotMapsUrl = getGoogleMapsUrl(selectedDepot);

    return (
        <MainLayout minimal homeHref="/shop">
            <Head title="Checkout — Nyumba Shop" />

            <div className="hidden md:flex mb-8 items-center gap-2 text-sm text-gray-500">
                <Link href="/shop" className="hover:text-brand-primary">Shop</Link>
                <span>›</span>
                <span className="text-brand-dark font-medium">Pickup Details</span>
                <span>›</span>
                <span>Payment</span>
            </div>

            {paymentError && (
                <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start justify-between gap-3 shadow-xs">
                    <div className="flex items-start gap-3">
                        <span className="mt-0.5 text-red-600 font-bold text-sm">!</span>
                        <div>
                            <p className="text-sm font-bold text-red-800">Action required</p>
                            <p className="text-sm text-red-700 mt-0.5">{paymentError}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setPaymentError(null)}
                        className="text-xs font-semibold text-red-600 hover:text-red-800 cursor-pointer"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
                <div className="lg:col-span-2 space-y-4 md:space-y-6">
                    {/* Contact Details */}
                    <Section title="Contact details">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field
                                label="Full name"
                                required
                                value={form.customer.name}
                                onChange={(e) => updateCustomer('name', e.target.value)}
                                placeholder="e.g. John Kamau"
                                error={errors['customer.name']}
                            />
                            <Field
                                label="Phone number (for SMS receipt & collection)"
                                required
                                value={form.customer.phone}
                                onChange={(e) => updateCustomer('phone', e.target.value)}
                                placeholder="e.g. 0712345678"
                                error={errors['customer.phone']}
                            />
                            <div className="sm:col-span-2">
                                <Field
                                    label="Email address (optional, for email receipt)"
                                    type="email"
                                    value={form.customer.email}
                                    onChange={(e) => updateCustomer('email', e.target.value)}
                                    placeholder="you@example.com"
                                    error={errors['customer.email']}
                                />
                            </div>
                        </div>
                    </Section>

                    {/* Collection Depot Selector */}
                    <Section title="Select Collection Depot">
                        <p className="text-xs text-gray-500 mb-3 -mt-2">
                            Choose the factory or partner depot where you will collect your materials.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {locations.map((loc) => {
                                const isSelected = String(form.delivery.pickup_location) === String(loc.id);
                                const mapsUrl = getGoogleMapsUrl(loc);

                                return (
                                    <div
                                        key={loc.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => updateDelivery('pickup_location', loc.id)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                updateDelivery('pickup_location', loc.id);
                                            }
                                        }}
                                        className={`text-left rounded-2xl border p-4 transition-all cursor-pointer relative flex flex-col justify-between ${
                                            isSelected
                                                ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/25 shadow-xs'
                                                : 'border-brand-border bg-white hover:border-brand-primary/60'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary truncate">
                                                    {loc.company_name || 'Collection Depot'}
                                                </span>
                                                <span
                                                    className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                                                        isSelected
                                                            ? 'bg-brand-primary border-brand-primary'
                                                            : 'border-gray-300 bg-white'
                                                    }`}
                                                >
                                                    {isSelected && (
                                                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                                        </svg>
                                                    )}
                                                </span>
                                            </div>

                                            <p className="font-extrabold text-sm text-brand-dark mt-2 leading-tight">
                                                {loc.name}
                                            </p>
                                            {loc.subtitle && (
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {loc.subtitle}
                                                </p>
                                            )}
                                            <p className="text-[11px] text-gray-400 mt-1">
                                                {loc.address}
                                            </p>
                                        </div>

                                        <div className="mt-3 pt-2.5 border-t border-brand-border/60 flex items-center justify-between gap-2 text-[11px]">
                                            {mapsUrl ? (
                                                <a
                                                    href={mapsUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="inline-flex items-center gap-1 font-bold text-brand-primary hover:underline"
                                                >
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                                                    </svg>
                                                    <span>See location</span>
                                                </a>
                                            ) : (
                                                <span className="text-emerald-700 font-bold">Store Pickup</span>
                                            )}
                                            <span className="font-extrabold text-emerald-700">FREE</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        {errors['delivery.pickup_location'] && (
                            <p className="text-xs text-red-600 font-medium mt-2">{errors['delivery.pickup_location']}</p>
                        )}
                    </Section>

                    {/* Preferred Collection Date & Vehicle Notes */}
                    <Section title="Preferred Collection Date & Details">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-brand-dark mb-1.5">
                                    Preferred Pickup Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    min={today}
                                    value={form.delivery.pickup_date}
                                    onChange={(e) => updateDelivery('pickup_date', e.target.value)}
                                    className={`w-full rounded-xl px-4 py-3 text-sm bg-brand-input border transition ${
                                        errors['delivery.pickup_date']
                                            ? 'border-red-500 bg-red-50/50'
                                            : 'border-transparent focus:border-brand-primary'
                                    }`}
                                    required
                                />
                                {errors['delivery.pickup_date'] ? (
                                    <p className="text-xs text-red-600 font-medium mt-1">{errors['delivery.pickup_date']}</p>
                                ) : (
                                    <p className="text-[11px] text-gray-500 mt-1">
                                        Proposed date is subject to depot confirmation after payment.
                                    </p>
                                )}
                            </div>

                            <Field
                                label="Vehicle / Driver Plate Notes (optional)"
                                value={form.delivery.pickup_notes}
                                onChange={(e) => updateDelivery('pickup_notes', e.target.value)}
                                placeholder="e.g. Lorry KBZ 123A, Driver: Peter"
                            />
                        </div>

                        {selectedDepot && (
                            <div className="mt-4 p-4 rounded-xl bg-brand-light border border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-600">
                                <div className="space-y-0.5">
                                    <p className="font-bold text-brand-dark">{selectedDepot.name}</p>
                                    <p className="text-gray-500">{selectedDepot.address}</p>
                                    {selectedDepot.operating_hours && (
                                        <p className="text-[11px] text-gray-500">{selectedDepot.operating_hours}</p>
                                    )}
                                    <p className="text-[11px] text-emerald-700 font-semibold pt-0.5">
                                        You will receive SMS &amp; Email updates once the depot confirms your collection schedule.
                                    </p>
                                </div>

                                {selectedDepotMapsUrl && (
                                    <a
                                        href={selectedDepotMapsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center justify-center gap-1.5 bg-white border border-brand-border text-brand-dark px-3.5 py-2 rounded-xl font-bold text-xs hover:border-brand-primary hover:text-brand-primary transition flex-shrink-0"
                                    >
                                        <svg className="w-4 h-4 text-brand-primary" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                                        </svg>
                                        <span>See location</span>
                                    </a>
                                )}
                            </div>
                        )}
                    </Section>
                </div>

                {/* Cart Summary */}
                <aside className="lg:col-span-1 lg:sticky lg:top-28 mt-6 lg:mt-0">
                    <div className="bg-white rounded-3xl border border-brand-border p-5 md:p-6 shadow-xs">
                        <h2 className="text-lg font-bold text-brand-dark mb-4">Your Cart</h2>

                        {items.length === 0 ? (
                            <div className="text-center py-8">
                                <p className="text-gray-500 text-sm">Your cart is empty.</p>
                                <Link href="/shop" className="inline-block mt-3 text-sm text-brand-primary font-semibold hover:underline">
                                    Continue shopping →
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-4 mb-6 max-h-[300px] md:max-h-[400px] overflow-y-auto pr-1">
                                {items.map((item) => (
                                    <div key={item.key} className="flex gap-3">
                                        <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0 border border-brand-border">
                                            {item.image_url ? (
                                                <img src={item.image_url} alt={item.productName} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-gray-400 font-bold text-[10px]">Item</span>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold truncate text-brand-dark">{item.productName}</p>
                                            <p className="text-xs text-gray-500">{item.unitLabel}</p>
                                            <div className="mt-1.5 flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setQty(item.key, Math.max(1, item.qty - 1))}
                                                    className="w-6 h-6 rounded-lg border border-brand-border text-xs hover:border-brand-primary flex items-center justify-center bg-white cursor-pointer"
                                                >
                                                    −
                                                </button>
                                                <span className="text-xs font-semibold w-4 text-center">{item.qty}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setQty(item.key, item.qty + 1)}
                                                    className="w-6 h-6 rounded-lg border border-brand-border text-xs hover:border-brand-primary flex items-center justify-center bg-white cursor-pointer"
                                                >
                                                    +
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(item.key)}
                                                    className="ml-auto text-[11px] text-red-500 hover:underline cursor-pointer"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                        <p className="text-sm font-semibold whitespace-nowrap text-brand-dark">{formatKES(item.lineTotal)}</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="border-t border-brand-border pt-3 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Materials Subtotal</span>
                                <span className="font-medium text-brand-dark">{formatKES(subtotal)}</span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-gray-500">Total Cargo Weight</span>
                                <span className="font-medium text-brand-dark">{totalWeight.toLocaleString()} kg</span>
                            </div>

                            <div className="flex justify-between items-start gap-3">
                                <span className="text-gray-500">Fulfillment</span>
                                <div className="text-right">
                                    <span className="font-extrabold text-emerald-700">Store Pickup (FREE)</span>
                                    <p className="text-[11px] text-gray-500 mt-0.5">
                                        {selectedDepot?.name || 'Collection Depot'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-between pt-3 border-t border-brand-border mt-3 text-base">
                                <span className="font-bold text-brand-dark">Total Payable</span>
                                <span className="font-extrabold text-brand-primary text-xl">
                                    {formatKES(total)}
                                </span>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={items.length === 0 || isProcessing}
                            className="mt-6 w-full bg-brand-dark text-white py-4 rounded-2xl font-bold text-sm hover:bg-black disabled:opacity-40 transition cursor-pointer shadow-sm hover:shadow-md"
                        >
                            {isProcessing ? 'Proceeding to Payment...' : `Pay · ${formatKES(total)}`}
                        </button>

                        <Link href="/shop" className="mt-4 block text-center text-sm text-gray-500 hover:text-brand-primary font-medium">
                            ← Continue Shopping
                        </Link>
                    </div>
                </aside>
            </form>
        </MainLayout>
    );
}

function Section({ title, children }) {
    return (
        <section className="bg-white rounded-3xl border border-brand-border p-5 md:p-6 shadow-xs">
            <h2 className="text-lg font-bold text-brand-dark mb-4">{title}</h2>
            {children}
        </section>
    );
}

function Field({ label, value, onChange, placeholder, error, type = 'text', required, disabled }) {
    return (
        <div>
            <label className="block text-sm font-medium text-brand-dark mb-1.5">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <input
                type={type}
                value={value || ''}
                onChange={onChange}
                placeholder={placeholder}
                disabled={disabled}
                className={`w-full rounded-xl px-4 py-3 text-sm placeholder-gray-400 transition ${
                    error
                        ? 'border-2 border-red-500 bg-red-50/50 text-red-900 focus:border-red-600 focus:ring-2 focus:ring-red-200'
                        : 'bg-brand-input border border-transparent focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/25'
                } ${disabled ? 'bg-gray-50 text-gray-500' : ''}`}
            />
            {error && <p className="mt-1 text-xs text-red-600 font-medium">{error}</p>}
        </div>
    );
}