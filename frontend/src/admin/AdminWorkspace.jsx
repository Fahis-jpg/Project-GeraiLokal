import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import {
  LayoutDashboard, Store, ShoppingBag, Tag,
  Building2, ShieldCheck, ExternalLink, LogOut,
  Menu, X, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import ExecutiveDashboard from './ExecutiveDashboard';
import KelolaTokoView from './KelolaTokoView';
import PesananMasukView from './PesananMasukView';
import KategoriView from './KategoriView';
import ProfilBumdesView from './ProfilBumdesView';
import AdminMasterPanel from './AdminMasterPanel';

const SECTION_SUBTITLE = {
  master: 'Manajemen Akun & Wilayah Pengelola BUMDes',
  dashboard: 'Ringkasan Analitik & Performa Penjualan',
  store: 'Kelola Katalog & Stok Produk UMKM',
  orders: 'Pantau & Proses Pesanan Masuk Pembeli',
  categories: 'Atur Kategori Produk Etalase',
  profile: 'Informasi Resmi Toko, QRIS & Rekening BUMDes',
};

function extractList(payload, key) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (key && Array.isArray(payload?.[key])) return payload[key];
  return [];
}

export default function AdminWorkspace({
  user,
  products = [],
  initialProducts = [],
  categories = [],
  bumdesProfile = null,
  onRefreshData,
  onSwitchToStorefront,
  onLogout,
}) {
  const isMaster = user?.role === 'admin_master';

  const [activeTab, setActiveTab] = useState(() => (isMaster ? 'master' : 'dashboard'));
  const [adminOrders, setAdminOrders] = useState([]);
  const [localProducts, setLocalProducts] = useState([]);
  const [localCategories, setLocalCategories] = useState([]);
  const [localBumdes, setLocalBumdes] = useState(null);
  const [hasFetchedCatalog, setHasFetchedCatalog] = useState(false);

  const [loadingOrders, setLoadingOrders] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const fetchAdminOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await api.get('/orders');
      setAdminOrders(extractList(res.data, 'orders'));
    } catch (err) {
      console.error('Gagal memuat pesanan admin:', err);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const handleRefreshAll = useCallback(async () => {
    const [prodRes, catRes, bumdesRes] = await Promise.allSettled([
      api.get('/products'),
      api.get('/categories'),
      api.get('/bumdes').catch(() => api.get('/bumdes/profile')),
    ]);

    if (prodRes.status === 'fulfilled') {
      setLocalProducts(extractList(prodRes.value.data, 'products'));
    }
    if (catRes.status === 'fulfilled') {
      setLocalCategories(extractList(catRes.value.data, 'categories'));
    }
    if (bumdesRes.status === 'fulfilled') {
      const prof = bumdesRes.value.data?.data || bumdesRes.value.data;
      if (prof && typeof prof === 'object' && !Array.isArray(prof)) {
        setLocalBumdes(prof);
      }
    }
    setHasFetchedCatalog(true);

    if (onRefreshData) {
      await onRefreshData();
    }
  }, [onRefreshData]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get('/orders'),
      api.get('/products'),
      api.get('/categories'),
      api.get('/bumdes').catch(() => api.get('/bumdes/profile')),
    ]).then(([ordersRes, prodRes, catRes, bumdesRes]) => {
      if (!active) return;

      if (ordersRes.status === 'fulfilled') {
        setAdminOrders(extractList(ordersRes.value.data, 'orders'));
      }
      if (prodRes.status === 'fulfilled') {
        setLocalProducts(extractList(prodRes.value.data, 'products'));
      }
      if (catRes.status === 'fulfilled') {
        setLocalCategories(extractList(catRes.value.data, 'categories'));
      }
      if (bumdesRes.status === 'fulfilled') {
        const prof = bumdesRes.value.data?.data || bumdesRes.value.data;
        if (prof && typeof prof === 'object' && !Array.isArray(prof)) {
          setLocalBumdes(prof);
        }
      }
      setHasFetchedCatalog(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const propProducts = extractList(
    Array.isArray(products) && products.length > 0 ? products : initialProducts,
    'products'
  );
  const propCategories = extractList(categories, 'categories');

  const effectiveProducts = hasFetchedCatalog ? localProducts : propProducts;
  const effectiveCategories = hasFetchedCatalog ? localCategories : propCategories;
  const effectiveBumdes = localBumdes || bumdesProfile;

  const pendingOrdersCount = adminOrders.filter(
    (order) => String(order.status || '').toLowerCase() === 'pending'
  ).length;

  const navItems = isMaster
    ? [
        { id: 'master', label: 'Admin Master', icon: ShieldCheck },
        { id: 'dashboard', label: 'Dashboard Eksekutif', icon: LayoutDashboard },
      ]
    : [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'store', label: 'Kelola Toko', icon: Store },
        { id: 'orders', label: 'Pesanan Masuk', icon: ShoppingBag, badgeCount: pendingOrdersCount },
        { id: 'categories', label: 'Kategori', icon: Tag },
        { id: 'profile', label: 'Profil BUMDes', icon: Building2 },
      ];

  const currentTab = navItems.some((item) => item.id === activeTab)
    ? activeTab
    : navItems[0].id;

  return (
    <div className="min-h-screen flex bg-[#FFFDF8] text-[#12213E]">
      {/* SIDEBAR DESKTOP */}
      <aside
        className={`hidden lg:flex lg:flex-col bg-[#12213E] text-white shrink-0 sticky top-0 h-screen transition-all duration-300 ${
          isSidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div
          className={`border-b border-white/10 flex items-center ${
            isSidebarCollapsed ? 'justify-center p-4' : 'justify-between p-5'
          }`}
        >
          {!isSidebarCollapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/Images/Logo.png"
                alt="GeraiLokal"
                className="w-8 h-8 object-contain shrink-0"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="truncate">
                <span className="font-bold text-lg tracking-tight block leading-none">
                  Gerai<span className="text-[#FAB800]">Lokal</span>
                </span>
                <span className="text-[10px] text-[#DFCAA0] uppercase tracking-wider font-semibold">
                  {isMaster ? 'Admin Master Pusat' : 'Pengelola Toko BUMDes'}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            title={isSidebarCollapsed ? 'Buka Sidebar' : 'Tutup Sidebar'}
            aria-label={isSidebarCollapsed ? 'Buka Sidebar' : 'Tutup Sidebar'}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer border-0 shrink-0"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 text-[#FAB800]" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => setActiveTab(item.id)}
                className={`relative w-full flex items-center rounded-xl text-xs font-semibold transition cursor-pointer border-0 ${
                  isSidebarCollapsed
                    ? 'justify-center px-2 py-3'
                    : 'justify-between px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#FAB800] text-[#12213E]'
                    : 'bg-transparent text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && <span>{item.label}</span>}
                </span>

                {item.badgeCount > 0 &&
                  (isSidebarCollapsed ? (
                    <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#D92D20]" />
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#D92D20] animate-ping" />
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive ? 'bg-[#12213E] text-white' : 'bg-[#D92D20] text-white'
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    </span>
                  ))}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          {onSwitchToStorefront && (
            <button
              type="button"
              title="Lihat Etalase Toko"
              onClick={onSwitchToStorefront}
              className={`w-full flex items-center rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium cursor-pointer border-0 ${
                isSidebarCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3.5 py-2'
              }`}
            >
              <ExternalLink className="w-4 h-4 text-[#FAB800] shrink-0" />
              {!isSidebarCollapsed && <span>Lihat Etalase Toko</span>}
            </button>
          )}
          <button
            type="button"
            title="Keluar"
            onClick={onLogout}
            className={`w-full flex items-center rounded-xl bg-transparent hover:bg-[#D92D20]/20 text-[#FDA29B] text-xs font-medium cursor-pointer border-0 ${
              isSidebarCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3.5 py-2'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* KONTEN KANAN */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Mobile */}
        <header className="lg:hidden bg-[#12213E] text-white px-4 h-14 flex items-center justify-between sticky top-0 z-30">
          <span className="font-bold text-base">
            Gerai<span className="text-[#FAB800]">Lokal</span>{' '}
            {isMaster ? 'Master' : 'Admin'}
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-lg bg-white/10 text-white border-0 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#12213E] text-white px-4 pb-4 space-y-1 border-b border-white/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border-0 cursor-pointer ${
                    currentTab === item.id
                      ? 'bg-[#FAB800] text-[#12213E]'
                      : 'bg-transparent text-white/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badgeCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#D92D20] text-white text-[10px]">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Header Banner Sesuai Peran */}
          <div className="bg-white rounded-2xl border border-[#E8E1D3] px-6 py-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#8F9AAA]">
                {isMaster ? 'PANEL ADMIN MASTER PUSAT' : 'PUSAT OPERASIONAL BUMDES'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#12213E] mt-0.5">
                {isMaster
                  ? user?.name || 'Admin Master GeraiLokal'
                  : effectiveBumdes?.shop_name || 'GeraiLokal BUMDes Keret'}
              </h1>
            </div>
            <span className="px-3.5 py-1.5 rounded-xl bg-[#F7F4EC] border border-[#E8E1D3] text-xs font-semibold text-[#2D3D59]">
              {SECTION_SUBTITLE[currentTab] || 'Panel Pengelola'}
            </span>
          </div>

          {/* KONTEN KHUSUS ADMIN MASTER */}
          {isMaster && currentTab === 'master' && <AdminMasterPanel />}

          {currentTab === 'dashboard' && (
            <ExecutiveDashboard
              products={effectiveProducts}
              categories={effectiveCategories}
              orders={adminOrders}
              bumdesProfile={effectiveBumdes}
            />
          )}

          {/* KONTEN OPERASIONAL KHUSUS ADMIN PENGELOLA TOKO */}
          {!isMaster && currentTab === 'store' && (
            <KelolaTokoView
              products={effectiveProducts}
              categories={effectiveCategories}
              onRefreshData={handleRefreshAll}
            />
          )}

          {!isMaster && currentTab === 'orders' && (
            <PesananMasukView
              orders={adminOrders}
              loadingOrders={loadingOrders}
              onRefreshOrders={fetchAdminOrders}
              onRefreshData={handleRefreshAll}
            />
          )}

          {!isMaster && currentTab === 'categories' && (
            <KategoriView
              categories={effectiveCategories}
              products={effectiveProducts}
              onRefreshData={handleRefreshAll}
            />
          )}

          {!isMaster && currentTab === 'profile' && (
            <ProfilBumdesView
              key={effectiveBumdes?.id || effectiveBumdes?.shop_name || 'bumdes-profile'}
              bumdesProfile={effectiveBumdes}
              onRefreshData={handleRefreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}