import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { usePwaInstall } from '../Hooks/usePwaInstall';

export default function ShopAdminLayout({ children, title = 'Store Ops' }) {
    const { url } = usePage();
    const { canInstall, promptInstall } = usePwaInstall();

    const isRouteActive = (pattern) => {
        if (pattern === '/admin/orders') return url === '/admin/orders';
        return url.startsWith(pattern);
    };

    const navItems = [
        {
            name: 'Orders',
            label: 'Orders',
            href: '/admin/orders',
            activePattern: '/admin/orders',
            icon: (active) => (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={active ? '2.3' : '1.8'} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
            ),
        },
        {
            name: 'Schedule',
            label: 'Schedule',
            href: '/admin/schedule',
            activePattern: '/admin/schedule',
            icon: (active) => (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={active ? '2.3' : '1.8'} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 9v7.5" />
                </svg>
            ),
        },
        {
            name: 'Depots',
            label: 'Depots',
            href: '/admin/settings',
            activePattern: '/admin/settings',
            icon: (active) => (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={active ? '2.3' : '1.8'} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
            ),
        },
        {
            name: 'Catalog',
            label: 'Catalog',
            href: '/admin/demo-shop',
            activePattern: '/admin/demo-shop',
            icon: (active) => (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={active ? '2.3' : '1.8'} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                </svg>
            ),
        },
    ];

    return (
        <div className="min-h-screen bg-[#F6F7F9] text-gray-900 flex flex-col antialiased">
            <Head title={title} />

            {/* Flutter-Style Material Top AppBar */}
            <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-gray-100 h-14 px-4 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex-shrink-0">
                <div className="flex items-center gap-2.5">
                    <img
                        src="/images/nyumbalogo.jpg"
                        alt="Nyumba Cement"
                        className="h-7 w-auto object-contain rounded"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                    <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E05A26] block leading-none">
                            Store Ops
                        </span>
                        <h2 className="text-sm font-extrabold text-gray-900 leading-tight">
                            Nyumba Cement
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* The Native PWA Install Button (auto-hides once installed) */}
                    {canInstall && (
                        <button
                            type="button"
                            onClick={promptInstall}
                            className="inline-flex items-center gap-1.5 bg-[#E05A26] hover:bg-[#c94d1d] text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xs transition active:scale-95 cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 12L12 16.5m0 0L16.5 12M12 16.5V3" />
                            </svg>
                            <span>Install App</span>
                        </button>
                    )}

                    <Link
                        href="/shop"
                        target="_blank"
                        className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition"
                    >
                        <span>Storefront</span>
                        <span>↗</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="text-xs font-bold text-gray-600 hover:text-rose-600 p-2 rounded-xl transition"
                        title="Sign Out"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                        </svg>
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 pb-24 md:pb-10">
                {children}
            </main>

            {/* Flutter-Style Mobile Bottom Navigation Bar */}
            <nav
                className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/80 grid grid-cols-4 items-center h-[66px] px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] select-none"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                {navItems.map((item) => {
                    const active = isRouteActive(item.activePattern);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            style={{ WebkitTapHighlightColor: 'transparent' }}
                            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform"
                        >
                            <div
                                className={`w-12 h-7 rounded-full flex items-center justify-center transition-all ${
                                    active ? 'bg-[#E05A26]/15 text-[#E05A26]' : 'text-gray-400'
                                }`}
                            >
                                {item.icon(active)}
                            </div>
                            <span
                                className={`text-[10px] leading-none ${
                                    active ? 'font-bold text-[#E05A26]' : 'font-medium text-gray-500'
                                }`}
                            >
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}