import { useState } from 'react';
import {
  ShoppingCart,
  ArrowRight,
  Star,
  TicketPercent,
  Minus,
  Plus,
  ZoomIn,
  X,
} from 'lucide-react';
import { normalizeProductImages } from '../utils/imageHelper';

export default function ProductOverview({
  product,
  products = [],
  bumdesProfile = null,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  onGoToKatalog,
  onBack,
}) {
  const [quantity, setQuantity] = useState(1);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (!product) return null;

  const maxStock = Math.max(0, Number(product.stock) || 0);
  const isOutOfStock = maxStock <= 0;

  const uploadedImages = normalizeProductImages(product);
  const fallbackImage =
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=700';

  const thumbnails = uploadedImages.length > 0 ? uploadedImages : [fallbackImage];
  const safeSelectedIndex = selectedThumb < thumbnails.length ? selectedThumb : 0;
  const activeImage = thumbnails[safeSelectedIndex];

  const currentPrice = Number(product.price) || 0;
  const originalPrice = Number(product.original_price) || currentPrice * 2;

  const formatPriceWithDecimals = (val) =>
    Number(val).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const otherProducts = products.filter((item) => item.id !== product.id);
  const sameCategoryProducts = otherProducts.filter(
    (item) =>
      product.category_id &&
      String(item.category_id) === String(product.category_id)
  );
  const fallbackProducts = otherProducts.filter(
    (item) =>
      !product.category_id ||
      String(item.category_id) !== String(product.category_id)
  );
  const similarProducts = [...sameCategoryProducts, ...fallbackProducts].slice(0, 5);

  const handleDecreaseQty = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncreaseQty = () => {
    if (isOutOfStock) return;
    setQuantity((prev) => Math.min(maxStock, prev + 1));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14 sm:space-y-16">
      {/* 1. DETAIL UTAMA PRODUK (2 KOLOM) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Kolom Kiri: Gambar Utama + Thumbnail Foto yang Diunggah */}
        <div className="lg:col-span-5 space-y-4">
          <div
            onClick={() => setIsLightboxOpen(true)}
            title="Klik untuk memperbesar foto"
            className="group relative aspect-square w-full rounded-2xl bg-[#F5F1E8] border border-[#E8E1D3] overflow-hidden shadow-xs cursor-zoom-in"
          >
            <img
              src={activeImage}
              alt={product.name}
              className={`w-full h-full object-cover transition-all duration-300 ${
                isOutOfStock ? 'opacity-65 grayscale' : 'group-hover:scale-[1.02]'
              }`}
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#12213E]/80 text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition">
              <ZoomIn className="w-3.5 h-3.5 text-[#FAB800]" />
              <span>Perbesar</span>
            </span>
          </div>

          {/* Baris Thumbnail Foto Unggahan */}
          <div className="grid grid-cols-4 gap-3 sm:gap-3.5 max-w-sm mx-auto lg:max-w-none">
            {thumbnails.map((thumbUrl, idx) => {
              const isSelected = safeSelectedIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedThumb(idx)}
                  aria-label={`Lihat foto ${idx + 1}`}
                  className={`aspect-square rounded-xl overflow-hidden bg-[#F5F1E8] border-2 transition cursor-pointer p-0 ${
                    isSelected
                      ? 'border-[#12213E] ring-2 ring-[#FAB800]/60 shadow-xs'
                      : 'border-[#E8E1D3] opacity-75 hover:opacity-100 hover:border-[#2D3D59]'
                  }`}
                >
                  <img
                    src={thumbUrl}
                    alt={`${product.name} foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Nama, Harga, Deskripsi, Qty & Tombol Aksi */}
        <div className="lg:col-span-7 space-y-5 lg:pt-2">
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold text-[#12213E] tracking-tight leading-snug">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-xl sm:text-2xl font-bold text-[#12213E]">
                Rp. {formatPriceWithDecimals(currentPrice)}
              </span>
              {originalPrice > currentPrice && (
                <span className="text-sm sm:text-base font-medium text-[#8F9AAA] line-through">
                  Rp. {formatPriceWithDecimals(originalPrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#53647C] pt-0.5">
              <span className="inline-flex items-center gap-1 font-semibold text-[#12213E]">
                <Star className="w-3.5 h-3.5 fill-[#FAB800] text-[#FAB800]" />
                4.9
              </span>
              <span>•</span>
              <span>
                {isOutOfStock ? (
                  <span className="text-[#D92D20] font-semibold">Stok Habis</span>
                ) : (
                  <>
                    Tersedia <strong className="text-[#12213E]">{maxStock}</strong> produk
                  </>
                )}
              </span>
              {(product.shop_name || bumdesProfile?.shop_name) && (
                <>
                  <span>•</span>
                  <span>{product.shop_name || bumdesProfile?.shop_name}</span>
                </>
              )}
            </div>
          </div>

          <div className="text-xs sm:text-sm text-[#2D3D59] leading-relaxed space-y-3 border-t border-[#E8E1D3] pt-4">
            <p className="whitespace-pre-line">
              {product.description ||
                'Hadirkan sentuhan tradisi yang elegan ke dalam gaya harianmu bersama produk unggulan UMKM lokal GeraiLokal. Diproduksi langsung oleh pengrajin desa menggunakan bahan pilihan berkualitas tinggi yang nyaman, awet, dan bernilai seni.'}
            </p>
          </div>

          <div className="pt-1">
            <div className="inline-flex items-center border border-[#12213E]/30 rounded-lg bg-white h-10 px-1.5">
              <button
                type="button"
                disabled={isOutOfStock || quantity <= 1}
                onClick={handleDecreaseQty}
                aria-label="Kurangi jumlah"
                className="w-8 h-8 flex items-center justify-center text-[#12213E] hover:bg-[#F5F1E8] disabled:opacity-40 rounded-md transition cursor-pointer bg-transparent border-0"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-[#12213E]">
                {isOutOfStock ? 0 : quantity}
              </span>
              <button
                type="button"
                disabled={isOutOfStock || quantity >= maxStock}
                onClick={handleIncreaseQty}
                aria-label="Tambah jumlah"
                className="w-8 h-8 flex items-center justify-center text-[#12213E] hover:bg-[#F5F1E8] disabled:opacity-40 rounded-md transition cursor-pointer bg-transparent border-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 max-w-xl">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product, quantity)}
              className="h-12 px-5 rounded-lg border border-[#12213E] bg-white hover:bg-[#F5F1E8] disabled:opacity-50 text-[#12213E] text-xs font-bold tracking-wider uppercase inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>TAMBAH KE KERANJANG</span>
              <ShoppingCart className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onBuyNow(product, quantity)}
              className="h-12 px-5 rounded-lg bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-50 text-white text-xs font-bold tracking-wider uppercase inline-flex items-center justify-center transition cursor-pointer border-0"
            >
              {isOutOfStock ? 'STOK HABIS' : 'BELI SEKARANG'}
            </button>
          </div>
        </div>
      </section>

      {/* 2. BAGIAN PRODUK SERUPA */}
      {similarProducts.length > 0 && (
        <section className="space-y-5 pt-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-bold text-[#12213E] tracking-tight">
              Produk Serupa
            </h2>

            <button
              type="button"
              onClick={onGoToKatalog || onBack}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-semibold transition cursor-pointer border-0"
            >
              <span>Semua Produk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white/70 rounded-3xl border border-[#E8E1D3] p-4 sm:p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {similarProducts.map((item, idx) => {
                const discountBadge = [20, 30, 30, 30, 50][idx % 5];
                const itemOutOfStock = Number(item.stock) <= 0;
                const itemImages = normalizeProductImages(item);

                return (
                  <div
                    key={item.id}
                    className="group bg-white rounded-2xl border border-[#E8E1D3] overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                  >
                    <div
                      onClick={() =>
                        onSelectProduct ? onSelectProduct(item) : undefined
                      }
                      className="relative aspect-square bg-[#F5F1E8] overflow-hidden cursor-pointer"
                    >
                      <img
                        src={
                          itemImages[0] ||
                          'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500'
                        }
                        alt={item.name}
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                          itemOutOfStock ? 'opacity-60 grayscale' : ''
                        }`}
                      />

                      {itemOutOfStock ? (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#12213E] text-white text-[10px] font-bold">
                          Stok Habis
                        </span>
                      ) : (
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF9CC] border border-[#E8E1D3] text-[#12213E] text-[10px] font-bold">
                          <TicketPercent className="w-3 h-3 text-[#12213E]" />
                          <span>{discountBadge}%</span>
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col">
                      <div className="flex items-center gap-1 text-[11px] text-[#8F9AAA] mb-1">
                        <Star className="w-3.5 h-3.5 fill-[#FAB800] text-[#FAB800]" />
                        <span className="font-bold text-[#12213E]">4.9</span>
                        <span>|</span>
                        <span>Stok {item.stock}</span>
                      </div>

                      <h3
                        onClick={() =>
                          onSelectProduct ? onSelectProduct(item) : undefined
                        }
                        className="text-xs sm:text-sm font-bold text-[#12213E] group-hover:text-[#2D3D59] line-clamp-1 cursor-pointer"
                      >
                        {item.name}
                      </h3>

                      <p className="text-sm font-extrabold text-[#12213E] mt-1 mb-3">
                        Rp {Number(item.price).toLocaleString('id-ID')}
                      </p>

                      <div className="mt-auto flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#8F9AAA] truncate">
                          {item.village_name ||
                            item.shop_name ||
                            bumdesProfile?.village_name ||
                            'Desa Keret'}
                        </span>

                        <button
                          type="button"
                          disabled={itemOutOfStock}
                          onClick={() => onAddToCart(item, 1)}
                          title={itemOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
                          className="w-8 h-8 rounded-full bg-[#12213E] hover:bg-[#2D3D59] disabled:bg-[#D0D5DD] text-white flex items-center justify-center shrink-0 transition cursor-pointer border-0"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* MODAL LIGHTBOX PERBESAR FOTO */}
      {isLightboxOpen && (
        <div
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#12213E]/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-white rounded-2xl p-3 shadow-2xl space-y-3"
          >
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#12213E] text-white flex items-center justify-center shadow-md cursor-pointer border-0"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={activeImage}
              alt={product.name}
              className="w-full max-h-[72vh] object-contain rounded-xl bg-[#F5F1E8]"
            />

            {thumbnails.length > 1 && (
              <div className="flex items-center justify-center gap-2.5 pb-1">
                {thumbnails.map((thumbUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedThumb(idx)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border-2 p-0 cursor-pointer ${
                      safeSelectedIndex === idx
                        ? 'border-[#12213E] ring-2 ring-[#FAB800]'
                        : 'border-[#E8E1D3] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={thumbUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}