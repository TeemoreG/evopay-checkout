import { Head, Link, usePage } from '@inertiajs/react';

export default function MerchantLayout({ children, title = 'Evopay Wallet', merchant = {} }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    const isActive = (matchPaths) => {
        return matchPaths.some((p) => {
            if (p === '/merchant') return path === '/merchant';
            return path.startsWith(p);
        });
    };

    const navItems = [
        {
            name: 'Wallet',
            mobileLabel: 'Wallet',
            href: '/merchant',
            matchPaths: ['/merchant'],
            renderIcon: (active) => (
                <svg
                    className="w-5 h-5 lg:w-4 lg:h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? '2.15' : '1.85'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                    <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
            ),
        },
        {
            name: 'Pay Links',
            mobileLabel: 'Pay Link',
            href: '/merchant/links',
            matchPaths: ['/merchant/links'],
            isIllustration: true,
            renderIcon: () => (
                <svg
                    viewBox="0 0 64 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-6 h-6 lg:w-5 lg:h-5"
                >
                    <defs>
                        <linearGradient id="evopayNavPayLinkGrad" x1="7" y1="22" x2="38" y2="42" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#E45C25" />
                            <stop offset="100%" stopColor="#F48356" />
                        </linearGradient>
                    </defs>
                    <circle cx="34" cy="30" r="24" fill="#FFF1EB" />
                    <rect x="27" y="10" width="24" height="44" rx="5" fill="#14171D" />
                    <rect x="29.5" y="12.5" width="19" height="39" rx="3.2" fill="#F8FAFC" />
                    <rect x="35.5" y="14.5" width="7" height="1.8" rx="0.9" fill="#14171D" />
                    <rect x="7" y="22" width="31" height="20" rx="3.5" fill="url(#evopayNavPayLinkGrad)" />
                    <rect x="7" y="26.5" width="31" height="4" fill="#14171D" fillOpacity="0.9" />
                    <rect x="10.5" y="34" width="11" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.95" />
                    <circle cx="41" cy="39" r="10.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
                    <path d="M39.5 36.2h-2.3a2.8 2.8 0 000 5.6h2.3" stroke="#E45C25" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M42.5 36.2h2.3a2.8 2.8 0 010 5.6h-2.3" stroke="#14171D" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M38.5 39h5" stroke="#E45C25" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            ),
        },
        {
            name: 'Payouts',
            mobileLabel: 'Payouts',
            href: '/merchant/payouts',
            matchPaths: ['/merchant/payouts'],
            renderIcon: (active) => (
                <svg
                    className="w-5 h-5 lg:w-4 lg:h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? '2.15' : '1.85'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M12 18H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4.5" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="M6 12h.01" />
                    <path d="M18 14v7" />
                    <path d="m15 17 3-3 3 3" />
                </svg>
            ),
        },
        {
            name: 'Profile & API',
            mobileLabel: 'Profile',
            href: '/merchant/profile',
            matchPaths: ['/merchant/profile', '/merchant/developers'],
            renderIcon: (active) => (
                <svg
                    className="w-5 h-5 lg:w-4 lg:h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? '2.15' : '1.85'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="10" r="3" />
                    <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
                </svg>
            ),
        },
    ];

    return (
        <div className="min-h-dvh w-full max-w-full overflow-x-hidden bg-[#F6F7F9] text-gray-900 flex flex-col lg:flex-row">
            <Head title={title} />

            {/* Desktop Full-Height Fixed Sidebar */}
            <aside className="hidden lg:flex w-72 fixed inset-y-0 left-0 bg-white border-r border-gray-200 flex-col justify-between z-30">
                <div>
                    <div className="h-20 px-6 border-b border-gray-200 flex items-center justify-center">
                        <img
                            src="/images/logo.png"
                            onError={(e) => { e.currentTarget.src = '/assets/logo.png'; }}
                            alt="Evopay"
                            className="h-9 w-auto object-contain"
                        />
                    </div>

                    <nav className="p-4 space-y-1">
                        {navItems.map((item) => {
                            const active = isActive(item.matchPaths);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition select-none ${
                                        active
                                            ? 'bg-[#E45C25]/10 text-[#E45C25] font-bold border border-[#E45C25]/20'
                                            : 'text-gray-600 font-semibold hover:text-gray-900 hover:bg-gray-100 border border-transparent'
                                    }`}
                                >
                                    <span className={active ? 'text-[#E45C25]' : 'text-gray-400'}>
                                        {item.renderIcon(active)}
                                    </span>
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {merchant?.fee_percent !== undefined && (
                    <div className="p-4 border-t border-gray-200">
                        <div className="px-3 py-2 text-xs text-gray-500 flex items-center justify-between">
                            <div>
                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                    Gateway Fee
                                </span>
                                <span className="font-bold text-gray-900">{merchant.fee_percent}% / txn</span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                Active
                            </span>
                        </div>
                    </div>
                )}
            </aside>

            {/* Mobile Sticky Top Header */}
            <header className="lg:hidden sticky top-0 z-30 w-full bg-white/95 backdrop-blur-xs border-b border-gray-200 h-14 px-4 flex items-center justify-center">
                <img
                    src="/images/logo.png"
                    onError={(e) => { e.currentTarget.src = '/assets/logo.png'; }}
                    alt="Evopay"
                    className="h-7 w-auto object-contain"
                />
            </header>

            {/* Main Content Workspace */}
            <main className="flex-1 w-full min-w-0 overflow-x-hidden lg:pl-72 pb-24 lg:pb-12">
                <div className="w-full max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-4 sm:pt-7 space-y-5">
                    {children}
                </div>
            </main>

            {/* Flutter Material 3 Style Orange-Themed Bottom Navigation Bar */}
            <nav
                className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-100 grid grid-cols-4 items-center h-[68px] px-2 shadow-[0_-6px_24px_rgba(0,0,0,0.06)] select-none"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                {navItems.map((item) => {
                    const active = isActive(item.matchPaths);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            style={{ WebkitTapHighlightColor: 'transparent' }}
                            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform duration-150 focus:outline-hidden"
                        >
                            {/* Material 3 Pill Indicator */}
                            <div
                                className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                                    active
                                        ? 'bg-[#E45C25]/15 text-[#E45C25]'
                                        : 'bg-transparent text-gray-400'
                                }`}
                            >
                                <span className={item.isIllustration && !active ? 'opacity-75' : ''}>
                                    {item.renderIcon(active)}
                                </span>
                            </div>

                            <span
                                className={`text-[11px] leading-none tracking-tight transition-colors duration-150 ${
                                    active
                                        ? 'font-bold text-[#E45C25]'
                                        : 'font-medium text-gray-500'
                                }`}
                            >
                                {item.mobileLabel}
                            </span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}