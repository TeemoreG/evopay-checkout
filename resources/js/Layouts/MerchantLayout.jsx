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
            renderIcon: (active) => (
                <svg
                    className="w-6 h-6 lg:w-5 lg:h-5"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Card outline with bottom gap for link & top-right gap for + badge */}
                    <path
                        d="M7.5 23H5.5A2.5 2.5 0 0 1 3 20.5v-10A2.5 2.5 0 0 1 5.5 8H19.5"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                    />
                    <path
                        d="M25 13.5v7a2.5 2.5 0 0 1-2.5 2.5h-2"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                    />
                    {/* Card stripe & detail lines */}
                    <path d="M3.5 12h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M6.5 16.8h5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M6.5 19.6h3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />

                    {/* Interlocked chain link across bottom border */}
                    <path
                        d="M13 20.8h-2a2.2 2.2 0 0 0 0 4.4h2"
                        stroke={active ? '#14171D' : 'currentColor'}
                        strokeWidth="2.1"
                        strokeLinecap="round"
                    />
                    <path
                        d="M15 20.8h2a2.2 2.2 0 0 1 0 4.4h-2"
                        stroke={active ? '#14171D' : 'currentColor'}
                        strokeWidth="2.1"
                        strokeLinecap="round"
                    />
                    <path
                        d="M12.3 23h3.4"
                        stroke={active ? '#E45C25' : 'currentColor'}
                        strokeWidth="2.1"
                        strokeLinecap="round"
                    />

                    {/* Evopay-branded circular + badge */}
                    <circle
                        cx="24.5"
                        cy="8.5"
                        r="4.8"
                        fill="#E45C25"
                        fillOpacity={active ? '1' : '0.72'}
                    />
                    <path
                        d="M24.5 6.4v4.2M22.4 8.5h4.2"
                        stroke="#FFFFFF"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                    />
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
                                {item.renderIcon(active)}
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