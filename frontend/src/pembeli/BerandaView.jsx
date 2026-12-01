import { useState, useEffect } from 'react';
import {
  ArrowRight, Truck, RotateCcw, Award, Headphones,
  Star, ShoppingCart, Shirt, ShoppingBag, Sparkles,
  Home, Utensils, Coffee, Sprout, Tag
} from 'lucide-react';

const DEFAULT_CATEGORIES = [
  { id: 'cat-1', name: 'Pakaian', icon: Shirt },
  { id: 'cat-2', name: 'Aksesori', icon: ShoppingBag },
  { id: 'cat-3', name: 'Kosmetik', icon: Sparkles },
  { id: 'cat-4', name: 'Dekorasi', icon: Home },
  { id: 'cat-5', name: 'Makanan', icon: Utensils },
  { id: 'cat-6', name: 'Minuman', icon: Coffee },
];

const getCategoryIcon = (name = '') => {
  const lower = name.toLowerCase();
  if (lower.includes('pakaian') || lower.includes('baju') || lower.includes('tenun')) return Shirt;
  if (lower.includes('aksesori') || lower.includes('tas') || lower.includes('dompet')) return ShoppingBag;
  if (lower.includes('kosmetik') || lower.includes('perawatan') || lower.includes('herbal')) return Sparkles;
  if (lower.includes('dekorasi') || lower.includes('rumah') || lower.includes('anyaman')) return Home;
  if (lower.includes('makanan') || lower.includes('kuliner') || lower.includes('camilan')) return Utensils;
  if (lower.includes('minuman') || lower.includes('kopi') || lower.includes('jamu')) return Coffee;
  if (lower.includes('tani') || lower.includes('organik') || lower.includes('ternak')) return Sprout;
  return Tag;
};

export default function BerandaView({
  products = [],
  categories = [],
  bumdesProfile = null,
  loading = false,
  onGoToKatalog,
  onSelectCategoryToKatalog,
  onOpenProduct,
  onAddToCart,
  onBuyPromoNow,
}) {
  const [timeLeft, setTimeLeft] = useState(23 * 3600 + 45 * 60 + 12);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 23 * 3600 + 45 * 60 + 12));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = String(Math.floor(timeLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((timeLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(timeLeft % 60).padStart(2, '0');

  const displayCategories =
    categories.length > 0
      ? categories.slice(0, 6).map((cat) => ({
          id: cat.id,
          name: cat.name,
          icon: getCategoryIcon(cat.name),
        }))
      : DEFAULT_CATEGORIES;

  const featuredPromoProduct = products[0] || {
    id: 'promo-1',
    name: 'Outer Tenun Ikat Kirana',
    description: 'Luaran kasual aksen tenun asli',
    price: 125000,
    stock: 4,
    image_url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500',
  };

  const previewProducts = products.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10 sm:space-y-12">
      {/* HERO BANNER */}
      <section className="relative overflow-hidden rounded-2xl bg-[#12213E] text-white px-6 py-10 sm:px-12 sm:py-14 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
          <div className="lg:col-span-7 space-y-4 z-10">
            <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#FAB800]">
              SELAMAT DATANG DI {bumdesProfile?.shop_name?.toUpperCase() || 'GERAILOKAL'}
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold leading-[1.15] tracking-tight text-white">
              KARYA TANGAN
              <br />
              NUSANTARA
            </h1>
            <p className="text-lg sm:text-2xl italic font-medium text-[#DFCAA0]">
              Asli Lokal, Kualitas Terbaik
            </p>
            <p className="text-xs sm:text-sm text-[#D0D5DD] max-w-md leading-relaxed">
              {bumdesProfile?.description ||
                'Temukan berbagai macam produk berkualitas tinggi yang dipilih sendiri hanya untuk Anda'}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onGoToKatalog}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4BB80] hover:bg-[#C9AB6D] text-white text-xs font-semibold tracking-wider uppercase transition cursor-pointer border-0"
              >
                <span>BELANJA SEKARANG</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoToKatalog}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-white/40 hover:border-white hover:bg-white/10 text-white text-xs font-semibold tracking-wider uppercase transition cursor-pointer bg-transparent"
              >
                JELAJAHI KOLEKSI
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-sm">
              <img
                src="https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=700&auto=format&fit=crop&q=80"
                alt="Koleksi Kerajinan Nusantara"
                className="w-full h-64 sm:h-72 object-cover rounded-2xl border border-white/15 shadow-xl"
              />
              <div className="absolute -bottom-3 -left-3 bg-[#FFFDF8] text-[#12213E] px-3.5 py-2 rounded-xl border border-[#E8E1D3] shadow-md">
                <p className="text-[10px] font-medium text-[#8F9AAA]">100% Pengrajin Lokal</p>
                <p className="text-xs font-bold text-[#12213E]">
                  {bumdesProfile?.village_name || 'Kurasi BUMDes Nusantara'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUE PROPOSITION BAR */}
      <section className="bg-white rounded-xl border border-[#E8E1D3] px-5 py-4 sm:px-8 sm:py-5 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#FFFDF8] border border-[#E8E1D3] flex items-center justify-center text-[#12213E] shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-[#12213E]">Gratis Ongkir</h2>
              <p className="text-[11px] text-[#8F9AAA]">Min. belanja 150.000</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#FFFDF8] border border-[#E8E1D3] flex items-center justify-center text-[#12213E] shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-[#12213E]">Pengembalian Mudah</h2>
              <p className="text-[11px] text-[#8F9AAA]">Dalam 30 hari</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#FFFDF8] border border-[#E8E1D3] flex items-center justify-center text-[#12213E] shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-[#12213E]">Kualitas Premium</h2>
              <p className="text-[11px] text-[#8F9AAA]">100% produk asli lokal</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#FFFDF8] border border-[#E8E1D3] flex items-center justify-center text-[#12213E] shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-[#12213E]">Bantuan 24 Jam</h2>
              <p className="text-[11px] text-[#8F9AAA]">Siap membantu</p>
            </div>
          </div>
        </div>
      </section>

      {/* KATEGORI PRODUK */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-bold text-[#12213E]">Kategori Produk</h2>
          <button
            type="button"
            onClick={onGoToKatalog}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2D3D59] hover:bg-[#12213E] text-white text-xs font-medium transition cursor-pointer border-0"
          >
            <span>Semua Kategori</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {displayCategories.map((cat) => {
            const IconComponent = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategoryToKatalog(cat.id)}
                className="group flex flex-col items-center justify-center p-4 rounded-xl border bg-white border-[#E8E1D3] hover:border-[#D5CBBB] hover:shadow-md transition-all cursor-pointer"
              >
                <div className="w-11 h-11 rounded-lg bg-[#FFF9CC] group-hover:bg-[#FFE499] flex items-center justify-center text-[#2D3D59] mb-2.5 transition">
                  <IconComponent className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-[#12213E] text-center line-clamp-1">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* PROMO SPESIAL HARI INI */}
      <section className="rounded-2xl bg-[#12213E] p-6 sm:p-8 text-white shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FAB800]">
              PROMO SPESIAL HARI INI
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Stok Terbatas!</h2>
            <p className="text-xs sm:text-sm text-[#D0D5DD] leading-relaxed">
              Nikmati potongan hingga 50% khusus hari ini untuk produk pilihan!
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onBuyPromoNow(featuredPromoProduct)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4BB80] hover:bg-[#C9AB6D] text-white text-xs font-semibold transition cursor-pointer border-0"
              >
                <span>Beli Sekarang</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white text-[#12213E] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5 shadow-md">
              <img
                src={
                  featuredPromoProduct.image_url ||
                  'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500'
                }
                alt={featuredPromoProduct.name}
                className="w-full sm:w-44 h-44 object-cover rounded-lg bg-[#F5F1E8] shrink-0"
              />
              <div className="flex-1 w-full space-y-2">
                <h3 className="text-base sm:text-lg font-bold text-[#12213E] line-clamp-1">
                  {featuredPromoProduct.name}
                </h3>
                <p className="text-xs text-[#8F9AAA] line-clamp-1">
                  {featuredPromoProduct.description || 'Luaran kasual aksen tenun asli'}
                </p>
                <div className="flex items-baseline gap-2.5 pt-1">
                  <span className="text-base sm:text-lg font-bold text-[#12213E]">
                    Rp {Number(featuredPromoProduct.price).toLocaleString('id-ID')}
                  </span>
                  <span className="text-xs text-[#8F9AAA] line-through">
                    Rp {(Number(featuredPromoProduct.price) * 2).toLocaleString('id-ID')}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-[#53647C]">
                  Tersisa {featuredPromoProduct.stock ?? 4} produk lagi
                </p>

                <div className="flex items-center gap-2 pt-1.5">
                  <span className="w-9 h-9 rounded-md bg-[#FFD566] text-[#12213E] font-bold text-sm flex items-center justify-center">
                    {hours}
                  </span>
                  <span className="font-bold text-[#12213E]">:</span>
                  <span className="w-9 h-9 rounded-md bg-[#FFD566] text-[#12213E] font-bold text-sm flex items-center justify-center">
                    {minutes}
                  </span>
                  <span className="font-bold text-[#12213E]">:</span>
                  <span className="w-9 h-9 rounded-md bg-[#FFD566] text-[#12213E] font-bold text-sm flex items-center justify-center">
                    {seconds}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUK PILIHAN PREVIEW */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-bold text-[#12213E]">Produk Pilihan</h2>
          <button
            type="button"
            onClick={onGoToKatalog}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#2D3D59] hover:bg-[#12213E] text-white text-xs font-medium transition cursor-pointer border-0"
          >
            <span>Semua Produk</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-sm text-[#8F9AAA]">
            Memuat produk pilihan...
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {previewProducts.map((product, idx) => {
              const discountPercent = [20, 30, 20, 20, 50][idx % 5];
              const isOutOfStock = Number(product.stock) <= 0;

              return (
                <div
                  key={product.id}
                  className="group bg-white rounded-xl border border-[#E8E1D3] overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <div
                    onClick={() => onOpenProduct(product)}
                    className="relative aspect-square bg-[#F5F1E8] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={
                        product.image_url ||
                        'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500'
                      }
                      alt={product.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                        isOutOfStock ? 'opacity-60 grayscale' : ''
                      }`}
                    />
                    {isOutOfStock ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#12213E] text-white text-[10px] font-semibold">
                        Stok Habis
                      </span>
                    ) : (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF9CC] border border-[#E8E1D3] text-[#12213E] text-[10px] font-semibold">
                        % {discountPercent}%
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1 text-[11px] text-[#8F9AAA] mb-1">
                      <Star className="w-3.5 h-3.5 fill-[#FAB800] text-[#FAB800]" />
                      <span className="font-semibold text-[#12213E]">4.9</span>
                      <span>|</span>
                      <span>Stok {product.stock}</span>
                    </div>

                    <h3
                      onClick={() => onOpenProduct(product)}
                      className="text-xs sm:text-sm font-semibold text-[#12213E] hover:text-[#2D3D59] line-clamp-1 mb-1 cursor-pointer"
                    >
                      {product.name}
                    </h3>

                    <p className="text-sm font-bold text-[#12213E] mb-3">
                      Rp {Number(product.price).toLocaleString('id-ID')}
                    </p>

                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#8F9AAA] truncate">
                        {product.shop_name || bumdesProfile?.shop_name || 'BUMDes'}
                      </span>
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => onAddToCart(product)}
                        title={isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
                        className="w-8 h-8 rounded-full bg-[#2D3D59] hover:bg-[#12213E] disabled:bg-[#D0D5DD] text-white flex items-center justify-center shrink-0 transition cursor-pointer border-0"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}