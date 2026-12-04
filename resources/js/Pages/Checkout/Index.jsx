import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { useCart } from '../../Stores/cart';
import axios from 'axios';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const defaultPickupLocations = [
    {
        id: 'athi_river',
        name: 'Mombasa Cement Limited - Athi River Plant',
        subtitle: 'Cement manufacturer · Athi River Plant',
        address: 'Mombasa Cement Limited - Athi River Plant, Athi River',
    },
    {
        id: 'mombasa_road',
        name: 'Tuff and Steel - Mombasa Road',
        subtitle: 'Hardware & Steel · Mombasa Road, next to Imaara Mall',
        address: 'Tuffsteel Distribution Center, Mombasa Road, Nairobi',
    },
];

export default function CheckoutIndex({ pickup_locations = [] }) {
    const locations = pickup_locations.length > 0 ? pickup_locations : defaultPickupLocations;
    const { items, setQty, removeItem } = useCart();
    const [isProcessing, setIsProcessing] = useState(false);
    const [paymentError, setPaymentError] = useState(null);

    // Compute today's date formatted as YYYY-MM-DD for date-picker min attribute
    const today = new Date().toISOString().split('T')[0];

    const [form, setForm] = useState({
        customer: { name: '', phone: '', email: '' },
        delivery: {
            pickup_location: locations[0]?.id || 'athi_river',
            pickup_date: today,
            pickup_notes: '',
        },
        delivery_method: 'pickup',
    });

    const [errors, setErrors] = useState({});

    const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
    const totalWeight = items.reduce((acc, item) => acc + (item.qty * parseFloat(item.weight || 0)), 0);
    const total = subtotal; // Store Pickup is 100% Free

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
            errs['delivery.pickup_date'] = 'Please select a scheduled pickup date.';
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

    const selectedDepot = locations.find((l) => l.id === form.delivery.pickup_location);

    return (
        <MainLayout minimal homeHref="/shop">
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
                        <span className="mt-0.5 text-red-600 font-bold text-sm">✕</span>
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
                            Choose the factory or warehouse location where you will collect your materials.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {locations.map((loc) => {
                                const isSelected = form.delivery.pickup_location === loc.id;
                                return (
                                    <button
                                        key={loc.id}
                                        type="button"
                                        onClick={() => updateDelivery('pickup_location', loc.id)}
                                        className={`text-left rounded-2xl border p-4 transition-all cursor-pointer relative flex flex-col justify-between ${
                                            isSelected
                                                ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/25 shadow-xs'
                                                : 'border-brand-border bg-white hover:border-brand-primary/60'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                                                    Factory Depot
                                                </span>
                                                <span className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] font-bold ${
                                                    isSelected ? 'bg-brand-primary text-white border-brand-primary' : 'border-gray-300 bg-white'
                                                }`}>
                                                    {isSelected ? '✓' : ''}
                                                </span>
                                            </div>
                                            <p className="font-extrabold text-sm text-brand-dark mt-2 leading-tight">
                                                {{ 'athi_river': 'Athi River Plant', 'mombasa_road': 'Mombasa Road Depot' }[loc.id] || loc.name}
                                            </p>
                                            <p className="text-xs font-medium text-gray-600 mt-1">
                                                {loc.name}
                                            </p>
                                            <p className="text-[11px] text-gray-400 mt-1">
                                                {loc.subtitle}
                                            </p>
                                        </div>

                                        <div className="mt-3 pt-2.5 border-t border-brand-border/60 flex items-center justify-between text-[11px]">
                                            <span className="text-emerald-700 font-bold">Store Pickup</span>
                                            <span className="font-extrabold text-emerald-700">FREE</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        {errors['delivery.pickup_location'] && (
                            <p className="text-xs text-red-600 font-medium mt-2">{errors['delivery.pickup_location']}</p>
                        )}
                    </Section>

                    {/* Collection Date & Vehicle Notes */}
                    <Section title="Scheduled Collection Date & Details">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-brand-dark mb-1.5">
                                    Pickup Date <span className="text-red-500">*</span>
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
                                    <p className="text-[11px] text-gray-400 mt-1">Operating Hours: Mon–Fri 8am–5:30pm · Sat 8am–1:30pm</p>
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
                            <div className="mt-4 p-3.5 rounded-xl bg-brand-light border border-brand-border flex items-start gap-2.5 text-xs text-gray-600">
                                <span className="text-brand-primary text-base">📍</span>
                                <div>
                                    <p className="font-bold text-brand-dark">{selectedDepot.name}</p>
                                    <p className="text-gray-500 mt-0.5">{selectedDepot.address}</p>
                                    <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                                        An SMS pickup pass will be sent to your phone after payment.
                                    </p>
                                </div>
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

                            <div className="flex justify-between items-start">
                                <span className="text-gray-500">Fulfillment</span>
                                <div className="text-right">
                                    <span className="font-extrabold text-emerald-700">Store Pickup (FREE)</span>
                                    <p className="text-[11px] text-gray-400 mt-0.5">
                                        {{ 'athi_river': 'Athi River Plant', 'mombasa_road': 'Mombasa Road Depot' }[form.delivery.pickup_location] || 'Depot'}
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