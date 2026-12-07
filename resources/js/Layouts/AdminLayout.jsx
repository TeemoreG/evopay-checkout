import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';

const formatTimeAgo = (iso) => {
    if (!iso) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' });
};

export default function AdminLayout({ children, title = 'Admin', workspace = null }) {
    const { url, props } = usePage();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);

    const notifications = props.notifications || { unread_count: 0, items: [] };
    const unreadCount = Number(notifications.unread_count || 0);
    const notifItems = notifications.items || [];

    const isShopWorkspace =
        workspace === 'shop' ||
        url.startsWith('/admin/demo-shop') ||
        url.startsWith('/admin/orders') ||
        url.startsWith('/admin/schedule') ||
        url.startsWith('/admin/settings');

    const isRouteActive = (pattern) => {
        if (pattern === '/admin') return url === '/admin' || url === '/admin/merchants';
        return url.startsWith(pattern);
    };

    // Modern Fintech SVG Icons
    const gatewayNav = [
        {
            name: 'Merchants Directory',
            href: '/admin',
            activePattern: '/admin',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
            ),
        },
        {
            name: 'Global Transactions',
            href: '/admin/transactions',
            activePattern: '/admin/transactions',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
            ),
        },
    ];

    const shopNav = [
        {
            name: 'Inventory & Products',
            href: '/admin/demo-shop',
            activePattern: '/admin/demo-shop',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
            ),
        },
        {
            name: 'Orders',
            href: '/admin/orders',
            activePattern: '/admin/orders',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                </svg>
            ),
        },
        {
            name: 'Collection Schedule',
            href: '/admin/schedule',
            activePattern: '/admin/schedule',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
            ),
        },
        {
            name: 'Depots & Settings',
            href: '/admin/settings',
            activePattern: '/admin/settings',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                </svg>
            ),
        },
    ];

    const activeNav = isShopWorkspace ? shopNav : gatewayNav;

    const handleNotificationClick = (n) => {
        if (!n.read_at) {
            router.post(`/admin/notifications/${n.id}/read`, {}, { preserveScroll: true });
        }
        setNotifOpen(false);
        if (n.action_url) {
            router.visit(n.action_url);
        }
    };

    const markAllRead = () => {
        router.post('/admin/notifications/read-all', {}, { preserveScroll: true });
    };

    const SidebarContent = () => (
        <div className="flex flex-col h-full justify-between bg-white select-none">
            <div>
                {/* Brand Header */}
                <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-2">
                    <div>
                        <img
                            src="/images/logo.png"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            alt="Evopay"
                            className="h-7 w-auto object-contain mb-2"
                        />
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#E05A26]">
                            {isShopWorkspace ? 'Nyumba Cement Admin' : 'Evopay Platform Admin'}
                        </p>
                        <p className="text-sm font-extrabold text-gray-900">
                            {isShopWorkspace ? 'Store & Depots Ops' : 'Payment Gateway'}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        className="relative w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center cursor-pointer flex-shrink-0 transition active:scale-95"
                        title="Notifications"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E05A26] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Single Workspace Navigation */}
                <div className="p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 px-3 mb-2">
                        {isShopWorkspace ? 'Store Operations' : 'Platform Management'}
                    </p>
                    {activeNav.map((item) => {
                        const active = isRouteActive(item.activePattern);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition active:scale-98 ${
                                    active
                                        ? 'bg-[#E05A26] text-white font-bold shadow-xs'
                                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                                }`}
                            >
                                <span className={active ? 'text-white' : 'text-gray-400'}>{item.icon}</span>
                                <span>{item.name}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Bottom Actions & Switcher */}
            <div className="p-4 border-t border-gray-100 space-y-1.5">
                {isShopWorkspace ? (
                    <>
                        <Link
                            href="/shop"
                            target="_blank"
                            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition"
                        >
                            <span>Open Storefront</span>
                            <span className="text-gray-400">↗</span>
                        </Link>
                        <Link
                            href="/admin"
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-[#E05A26] bg-[#E05A26]/10 hover:bg-[#E05A26]/15 transition"
                        >
                            <span>Switch: Gateway Admin</span>
                            <span>→</span>
                        </Link>
                    </>
                ) : (
                    <Link
                        href="/admin/orders"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-[#E05A26] bg-[#E05A26]/10 hover:bg-[#E05A26]/15 transition"
                    >
                        <span>Switch: Nyumba Admin</span>
                        <span>→</span>
                    </Link>
                )}

                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F6F7F9] text-gray-900 flex flex-col lg:flex-row antialiased">
            <Head title={title} />

            {/* Desktop Left Sidebar */}
            <aside className="hidden lg:flex w-64 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-30 flex-col">
                <SidebarContent />
            </aside>

            {/* Mobile Top App Bar */}
            <header className="lg:hidden sticky top-0 inset-x-0 h-14 bg-white/95 backdrop-blur-md border-b border-gray-200 px-4 flex items-center justify-between z-30 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                    <img
                        src="/images/logo.png"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        alt="Evopay"
                        className="h-6 w-auto object-contain"
                    />
                    <span className="font-extrabold text-xs uppercase tracking-wide text-gray-900">
                        {isShopWorkspace ? 'Nyumba Ops' : 'Gateway Admin'}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        className="relative p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition active:scale-95 cursor-pointer"
                        aria-label="Notifications"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E05A26] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition active:scale-95 cursor-pointer"
                        aria-label="Menu"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                            <line x1="3" y1="12" x2="21" y2="12" />
                            <line x1="3" y1="6" x2="21" y2="6" />
                            <line x1="3" y1="18" x2="21" y2="18" />
                        </svg>
                    </button>
                </div>
            </header>

            {/* Mobile Drawer (Side Menu) */}
            {mobileOpen && (
                <div className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)}>
                    <div className="w-64 bg-white h-full border-r border-gray-200" onClick={(e) => e.stopPropagation()}>
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Notification Drawer (Native Bottom-Sheet on Mobile, Floating Panel on Desktop) */}
            {notifOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-start sm:justify-end p-0 sm:p-4"
                    onClick={() => setNotifOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm shadow-2xl overflow-hidden mt-0 sm:mt-12"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mt-3 sm:hidden" />
                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-extrabold text-gray-900">Notifications</h3>
                                <p className="text-[11px] text-gray-500">{unreadCount} unread alerts</p>
                            </div>
                            <div className="flex items-center gap-3">
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={markAllRead}
                                        className="text-xs font-bold text-[#E05A26] hover:underline cursor-pointer"
                                    >
                                        Mark all read
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setNotifOpen(false)}
                                    className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer"
                                    aria-label="Close"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[65vh] sm:max-h-96 overflow-y-auto divide-y divide-gray-100">
                            {notifItems.length === 0 ? (
                                <div className="p-10 text-center text-xs text-gray-500">
                                    No alerts right now. Paid orders and schedule confirmations will appear here.
                                </div>
                            ) : (
                                notifItems.map((n) => (
                                    <button
                                        key={n.id}
                                        type="button"
                                        onClick={() => handleNotificationClick(n)}
                                        className={`w-full text-left px-5 py-4 hover:bg-gray-50 transition flex items-start gap-3 cursor-pointer ${
                                            !n.read_at ? 'bg-[#FFFBF9]' : 'bg-white'
                                        }`}
                                    >
                                        <span
                                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                                                !n.read_at ? 'bg-[#E05A26]' : 'bg-transparent'
                                            }`}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-baseline justify-between gap-2">
                                                <p className="text-xs font-bold text-gray-900 truncate">{n.title}</p>
                                                <span className="text-[10px] text-gray-400 flex-shrink-0">
                                                    {formatTimeAgo(n.created_at)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{n.body}</p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content Workspace */}
            <main className="flex-1 lg:pl-64 min-w-0">
                <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}