import { useState } from 'react';
import {
  Search, User, LogOut, X, ShoppingCart,
  ChevronLeft, ChevronRight, ChevronDown
} from 'lucide-react';

const PROMO_ANNOUNCEMENTS = [
  'Gratis Ongkir ke seluruh Pulau Jawa minimal belanja Rp 150.000',
];

export default function Navbar({
  user,
  activePage,
  unpaidOrdersCount = 0,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  onClearSearch,
  totalCartItems,
  onOpenCart,
  onNavigatePage,
  onOpenAboutModal,
  onOpenAuth,
  onSwitchToAdmin,
  onLogout,
}) {
  const [promoIndex, setPromoIndex] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const isAdminRole = user?.role === 'admin' || user?.role === 'admin_master';

  return (
    <>
      {/* TOP ANNOUNCEMENT BAR */}
      <div className="bg-[#12213E] text-white text-[11px] sm:text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() =>
              setPromoIndex(
                (prev) => (prev - 1 + PROMO_ANNOUNCEMENTS.length) % PROMO_ANNOUNCEMENTS.length
              )
            }
            aria-label="Promo sebelumnya"
            className="text-white/70 hover:text-white transition cursor-pointer bg-transparent border-0 p-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <p className="font-normal tracking-wide text-center">{PROMO_ANNOUNCEMENTS[promoIndex]}</p>
          <button
            type="button"
            onClick={() => setPromoIndex((prev) => (prev + 1) % PROMO_ANNOUNCEMENTS.length)}
            aria-label="Promo berikutnya"
            className="text-white/70 hover:text-white transition cursor-pointer bg-transparent border-0 p-0"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* MAIN NAVBAR (3 MENU UTAMA: BERANDA, KATALOG, PESANAN SAYA) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E8E1D3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigatePage('beranda')}
            className="flex items-center gap-2.5 cursor-pointer bg-transparent border-0 p-0 shrink-0"
          >
            <img
              src="/Images/Logo.png"
              alt="GeraiLokal"
              className="w-8 h-8 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-[#12213E]">
              Gerai<span className="text-[#FAB800]">Lokal</span>
            </span>
          </button>

          {/* 3 Menu Navigasi Utama */}
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <button
              type="button"
              onClick={() => onNavigatePage('beranda')}
              className={`transition cursor-pointer bg-transparent border-0 p-0 ${
                activePage === 'beranda'
                  ? 'font-bold text-[#12213E]'
                  : 'font-medium text-[#2D3D59] hover:text-[#12213E]'
              }`}
            >
              Beranda
            </button>

            <button
              type="button"
              onClick={() => onNavigatePage('katalog')}
              className={`transition cursor-pointer bg-transparent border-0 p-0 ${
                activePage === 'katalog' || activePage === 'product'
                  ? 'font-bold text-[#12213E]'
                  : 'font-medium text-[#2D3D59] hover:text-[#12213E]'
              }`}
            >
              Katalog
            </button>

            <button
                type="button"
                onClick={() => onNavigatePage('orders')}
                className={`relative inline-flex items-center gap-1.5 transition cursor-pointer bg-transparent border-0 p-0 ${
                    activePage === 'orders'
                    ? 'font-bold text-[#12213E]'
                    : 'font-medium text-[#2D3D59] hover:text-[#12213E]'
                }`}
                >
                <span>Pesanan Saya</span>
                {unpaidOrdersCount > 0 && (
                    <span
                    title={`${unpaidOrdersCount} pesanan menunggu pembayaran`}
                    className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#D92D20] text-white text-[10px] font-extrabold leading-none"
                    >
                    {unpaidOrdersCount}
                    </span>
                )}
            </button>
          </nav>

          {/* Pencarian, Keranjang & Akun */}
          <div className="flex items-center gap-3 sm:gap-4">
            <form onSubmit={onSearchSubmit} className="hidden sm:flex items-center w-52 lg:w-64">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Cari produk"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  className="w-full h-9 pl-3.5 pr-12 rounded-xl border border-[#D0D5DD] bg-white text-xs text-[#12213E] placeholder:text-[#8F9AAA] focus:outline-none focus:border-[#12213E] transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    aria-label="Hapus pencarian"
                    className="absolute right-8 top-1/2 -translate-y-1/2 text-[#8F9AAA] hover:text-[#12213E] cursor-pointer bg-transparent border-0 p-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  aria-label="Cari"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#12213E] hover:text-[#2D3D59] cursor-pointer bg-transparent border-0 p-0"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Tombol Keranjang */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Keranjang Belanja"
              className="relative p-2 text-[#12213E] hover:bg-[#F5F1E8] rounded-full transition cursor-pointer bg-transparent border-0"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalCartItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#FAB800] text-[#12213E] text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
                  {totalCartItems}
                </span>
              )}
            </button>

            {/* Tombol Profil / Masuk */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowUserMenu((prev) => !prev)}
                  className="flex items-center gap-1.5 py-1.5 px-2.5 rounded-full hover:bg-[#F5F1E8] text-[#12213E] text-xs font-medium transition cursor-pointer bg-transparent border border-[#E8E1D3]"
                >
                  <User className="w-4 h-4 text-[#12213E]" />
                  <span className="hidden lg:inline max-w-[96px] truncate">{user.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8F9AAA]" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#E8E1D3] shadow-lg py-1.5 z-40 text-xs">
                    <div className="px-3.5 py-2.5 border-b border-[#F5F1E8]">
                      <p className="font-semibold text-[#12213E] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#8F9AAA] truncate">
                        {user.city && user.province ? `${user.city}, ${user.province}` : user.email}
                      </p>
                    </div>

                    {isAdminRole && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onSwitchToAdmin();
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-[#FFF9CC]/60 text-[#12213E] font-semibold flex items-center gap-2 cursor-pointer bg-transparent border-0"
                      >
                        Kembali ke Panel Admin
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigatePage('profile');
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F5F1E8] text-[#12213E] font-semibold flex items-center justify-between cursor-pointer bg-transparent border-0"
                    >
                      <span>Profil & Alamat Saya</span>
                      {(!user.address || !user.province) && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FFF9CC] text-[10px] font-bold text-[#12213E]">
                          Lengkapi
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigatePage('orders');
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F5F1E8] text-[#2D3D59] font-medium flex items-center gap-2 cursor-pointer bg-transparent border-0"
                    >
                      Pesanan Saya
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onOpenAboutModal();
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F5F1E8] text-[#2D3D59] font-medium flex items-center gap-2 cursor-pointer bg-transparent border-0"
                    >
                      Tentang BUMDes
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#FFF2F1] text-[#D92D20] font-medium flex items-center gap-2 cursor-pointer bg-transparent border-0 border-t border-[#F5F1E8] mt-1"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Masuk Akun"
                className="p-2 text-[#12213E] hover:bg-[#F5F1E8] rounded-full transition cursor-pointer bg-transparent border-0"
              >
                <User className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
}