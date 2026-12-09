import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useWebPush } from '../Hooks/useWebPush';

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
    const [liveToast, setLiveToast] = useState(null);

    const notifications = props.notifications || { unread_count: 0, items: [] };
    const unreadCount = Number(notifications.unread_count || 0);
    const notifItems = notifications.items || [];

    const latestIdRef = useRef(Number(notifItems[0]?.id || 0));

    const {
        supported: pushSupported,
        permission: pushPermission,
        isSubscribed: pushSubscribed,
        busy: pushBusy,
        error: pushError,
        enablePush,
        disablePush,
    } = useWebPush(props.vapid_public_key);

    const isShopWorkspace =
        workspace === 'shop' || url.startsWith('/shop-admin');

    const notifPrefix = isShopWorkspace ? '/shop-admin' : '/admin';

    useEffect(() => {
        const topId = Number(notifItems[0]?.id || 0);
        if (topId > latestIdRef.current) {
            latestIdRef.current = topId;
        }
    }, [notifItems]);

    // Lightweight cPanel-compatible polling for instant live toasts & prop refresh
    useEffect(() => {
        let timer = null;

        const checkNewAlerts = async () => {
            if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
                return;
            }

            try {
                const res = await axios.get(`/notifications/poll?since_id=${latestIdRef.current}`);
                const data = res.data || {};
                const newestList = data.new_items || [];

                if (newestList.length > 0) {
                    const top = newestList[0];
                    latestIdRef.current = Math.max(latestIdRef.current, Number(data.latest_id || top.id || 0));

                    setLiveToast({
                        title: top.title || 'New Alert',
                        body: top.body || 'You have a new update.',
                        action_url: top.action_url || null,
                    });

                    router.reload({
                        only: isShopWorkspace ? ['notifications', 'orders'] : ['notifications'],
                        preserveScroll: true,
                    });

                    setTimeout(() => {
                        setLiveToast(null);
                    }, 6000);
                } else if (Number(data.latest_id || 0) > latestIdRef.current) {
                    latestIdRef.current = Number(data.latest_id);
                }
            } catch {
                // Silent fallback if offline or session expired
            }
        };

        timer = setInterval(checkNewAlerts, 12000);
        return () => clearInterval(timer);
    }, [isShopWorkspace]);

    const isRouteActive = (pattern) => {
        if (pattern === '/admin') return url === '/admin' || url === '/admin/merchants';
        if (pattern === '/shop-admin/orders') return url === '/shop-admin' || url.startsWith('/shop-admin/orders');
        return url.startsWith(pattern);
    };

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
            name: 'Orders',
            href: '/shop-admin/orders',
            activePattern: '/shop-admin/orders',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
            ),
        },
        {
            name: 'Collection Schedule',
            href: '/shop-admin/schedule',
            activePattern: '/shop-admin/schedule',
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
            name: 'Pickup Depots',
            href: '/shop-admin/settings',
            activePattern: '/shop-admin/settings',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                </svg>
            ),
        },
        {
            name: 'Inventory & Catalog',
            href: '/shop-admin/catalog',
            activePattern: '/shop-admin/catalog',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
            ),
        },
    ];

    const activeNav = isShopWorkspace ? shopNav : gatewayNav;

    const handleNotificationClick = (n) => {
        if (!n.read_at) {
            router.post(`${notifPrefix}/notifications/${n.id}/read`, {}, { preserveScroll: true });
        }
        setNotifOpen(false);
        if (n.action_url) {
            router.visit(n.action_url);
        }
    };

    const markAllRead = () => {
        router.post(`${notifPrefix}/notifications/read-all`, {}, { preserveScroll: true });
    };

    const SidebarContent = () => (
        <div className="flex flex-col h-full justify-between bg-white select-none">
            <div>
                <div className="px-4 py-3.5 border-b border-slate-200/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <img
                            src={isShopWorkspace ? '/images/nyumbalogo.jpg' : '/images/logo.png'}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            alt="Logo"
                            className="h-6 w-auto object-contain rounded flex-shrink-0"
                        />
                        <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26] leading-none truncate">
                                {isShopWorkspace ? 'Nyumba Cement' : 'Evopay'}
                            </p>
                            <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                                {isShopWorkspace ? 'Depot Operations' : 'Platform Gateway'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        className="relative w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition active:scale-95 flex-shrink-0"
                        title="Notifications"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E05A26] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>

                <div className="p-2.5 space-y-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1.5">
                        {isShopWorkspace ? 'Logistics & Store' : 'Platform Core'}
                    </p>
                    {activeNav.map((item) => {
                        const active = isRouteActive(item.activePattern);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                                    active
                                        ? 'bg-slate-900 text-white shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                                }`}
                            >
                                <span className={active ? 'text-[#E05A26]' : 'text-slate-400'}>{item.icon}</span>
                                <span>{item.name}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            <div className="p-3 border-t border-slate-200/80 space-y-1.5">
                {isShopWorkspace && (
                    <Link
                        href="/shop"
                        target="_blank"
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#E05A26] hover:text-[#E05A26] transition"
                    >
                        <span>Open Nyumba Storefront</span>
                        <span>↗</span>
                    </Link>
                )}

                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50/60 transition cursor-pointer"
                >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                    </svg>
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row antialiased text-[13px]">
            <Head title={title} />

            {/* Live Toast Alert (Top-Right Popup) */}
            {liveToast && (
                <div
                    onClick={() => {
                        if (liveToast.action_url) {
                            router.visit(liveToast.action_url);
                            setLiveToast(null);
                        }
                    }}
                    className="fixed top-5 right-5 z-[999] bg-slate-900 text-white border border-slate-700 rounded-2xl p-4 shadow-2xl max-w-sm w-full cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#E05A26] mt-1 flex-shrink-0 animate-pulse" />
                            <div>
                                <h4 className="text-xs font-extrabold text-white">{liveToast.title}</h4>
                                <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{liveToast.body}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLiveToast(null);
                            }}
                            className="text-slate-400 hover:text-white text-xs font-bold"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Desktop Left Sidebar */}
            <aside className="hidden lg:flex w-56 bg-white border-r border-slate-200/90 fixed inset-y-0 left-0 z-30 flex-col shadow-[1px_0_4px_rgba(0,0,0,0.02)]">
                <SidebarContent />
            </aside>

            {/* Mobile Top App Bar */}
            <header className="lg:hidden sticky top-0 inset-x-0 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between z-30 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                    <img
                        src={isShopWorkspace ? '/images/nyumbalogo.jpg' : '/images/logo.png'}
                        alt="Logo"
                        className="h-6 w-auto object-contain rounded"
                    />
                    <span className="font-extrabold text-xs uppercase tracking-wide text-slate-900">
                        {isShopWorkspace ? 'Nyumba Ops' : 'Gateway Admin'}
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E05A26] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <line x1="3" y1="12" x2="21" y2="12" />
                            <line x1="3" y1="6" x2="21" y2="6" />
                            <line x1="3" y1="18" x2="21" y2="18" />
                        </svg>
                    </button>
                </div>
            </header>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)}>
                    <div className="w-60 bg-white h-full border-r border-slate-200" onClick={(e) => e.stopPropagation()}>
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Notifications Drawer */}
            {notifOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-start sm:justify-end p-0 sm:p-4"
                    onClick={() => setNotifOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm shadow-2xl overflow-hidden mt-0 sm:mt-12"
                    >
                        <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mt-3 sm:hidden" />
                        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-white">
                            <div>
                                <h3 className="text-sm font-extrabold text-slate-900">Notifications</h3>
                                <p className="text-[11px] text-slate-500 tabular-nums">{unreadCount} unread alerts</p>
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
                                    className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer text-xs"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Device Push Notification Controls */}
                        {pushSupported && (
                            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
                                {pushSubscribed ? (
                                    <>
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                            Device push alerts enabled
                                        </span>
                                        <button
                                            type="button"
                                            disabled={pushBusy}
                                            onClick={disablePush}
                                            className="text-[11px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                                        >
                                            {pushBusy ? '...' : 'Turn off'}
                                        </button>
                                    </>
                                ) : pushPermission === 'denied' ? (
                                    <span className="text-[11px] text-rose-600 font-semibold">
                                        Browser notifications are blocked in site settings.
                                    </span>
                                ) : (
                                    <>
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            Get alerts even when browser is closed
                                        </span>
                                        <button
                                            type="button"
                                            disabled={pushBusy}
                                            onClick={enablePush}
                                            className="bg-[#E05A26] hover:bg-[#CF501D] text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition cursor-pointer flex-shrink-0"
                                        >
                                            {pushBusy ? 'Enabling...' : 'Enable Push'}
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                        {pushError && (
                            <div className="px-4 py-2 bg-rose-50 text-[11px] font-semibold text-rose-700 border-b border-rose-100">
                                {pushError}
                            </div>
                        )}

                        <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto divide-y divide-slate-100">
                            {notifItems.length === 0 ? (
                                <div className="p-10 text-center text-xs text-slate-400">
                                    No alerts right now.
                                </div>
                            ) : (
                                notifItems.map((n) => (
                                    <button
                                        key={n.id}
                                        type="button"
                                        onClick={() => handleNotificationClick(n)}
                                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition flex items-start gap-2.5 cursor-pointer ${
                                            !n.read_at ? 'bg-orange-50/30' : 'bg-white'
                                        }`}
                                    >
                                        <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${!n.read_at ? 'bg-[#E05A26]' : 'bg-transparent'}`} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-baseline justify-between gap-2">
                                                <p className="text-xs font-bold text-slate-900 truncate">{n.title}</p>
                                                <span className="text-[10px] text-slate-400 flex-shrink-0 tabular-nums">
                                                    {formatTimeAgo(n.created_at)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.body}</p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content Workspace */}
            <main className="flex-1 lg:pl-56 min-w-0">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-5 lg:px-6 py-4 lg:py-5">
                    {children}
                </div>
            </main>
        </div>
    );
}