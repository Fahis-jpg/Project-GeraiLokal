import { Star, ShoppingCart, TicketPercent } from 'lucide-react';

const FALLBACK_CATEGORY_PILLS = [
  { id: 'cat-1', name: 'Pakaian' },
  { id: 'cat-2', name: 'Aksesori' },
  { id: 'cat-3', name: 'Kosmetik' },
  { id: 'cat-4', name: 'Dekorasi' },
  { id: 'cat-5', name: 'Kebersihan' },
  { id: 'cat-6', name: 'Makanan' },
  { id: 'cat-7', name: 'Minuman' },
  { id: 'cat-8', name: 'Sembako' },
  { id: 'cat-9', name: 'Pertanian' },
];

export default function KatalogView({
  products = [],
  categories = [],
  bumdesProfile = null,
  loading = false,
  selectedCategory = '',
  searchQuery = '',
  sortBy = 'default',
  onSelectCategory,
  onSortChange,
  onResetFilters,
  onOpenProduct,
  onAddToCart,
}) {
  const pillCategories = categories.length > 0 ? categories : FALLBACK_CATEGORY_PILLS;

  const q = (searchQuery || '').trim().toLowerCase();

  const sortedProducts = [...products]
    .filter((product) => {
      if (!q) return true;
      const name = String(product.name || '').toLowerCase();
      const desc = String(product.description || '').toLowerCase();
      const cat = String(product.category_name || '').toLowerCase();
      return name.includes(q) || desc.includes(q) || cat.includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return Number(b.id) - Number(a.id);
      if (sortBy === 'price-asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price-desc') return Number(b.price) - Number(a.price);
      return 0;
    });

  const activeCategoryObj = pillCategories.find(
    (c) => String(c.id) === String(selectedCategory)
  );

  const isNewestActive = sortBy === 'newest';
  const priceSelectValue =
    sortBy === 'price-asc' || sortBy === 'price-desc' ? sortBy : 'default';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-7">
      {/* 1. BAR KAPSUL KATEGORI HORIZONTAL */}
      <div className="bg-white rounded-3xl sm:rounded-full border border-[#E8E1D3] px-4 py-3 shadow-xs">
        <div className="flex items-center justify-start lg:justify-between gap-2.5 overflow-x-auto no-scrollbar">
          {pillCategories.map((cat) => {
            const isSelected = String(selectedCategory) === String(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(isSelected ? '' : cat.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#12213E] text-white border border-[#12213E] shadow-2xs'
                    : 'bg-white text-[#12213E] border border-[#12213E]/30 hover:border-[#12213E] hover:bg-[#F7F4EC]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. HEADER EKSPLORASI PRODUK & KONTROL SORTIR */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#12213E] tracking-tight leading-tight">
            Eksplorasi Produk
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <p className="text-xs sm:text-sm text-[#2D3D59]">
              {searchQuery
                ? `Hasil pencarian "${searchQuery}" (${sortedProducts.length} produk)`
                : activeCategoryObj
                ? `Menampilkan kategori ${activeCategoryObj.name} (${sortedProducts.length} produk)`
                : 'Menampilkan produk unggulan UMKM'}
            </p>
            {(selectedCategory || searchQuery || sortBy !== 'default') && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-semibold text-[#12213E] underline cursor-pointer bg-transparent border-0 p-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Tombol Terbaru & Dropdown Harga */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSortChange(isNewestActive ? 'default' : 'newest')}
            className={`h-9 px-4 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              isNewestActive
                ? 'bg-[#12213E] text-white border-[#12213E]'
                : 'bg-white text-[#12213E] border-[#D0D5DD] hover:border-[#12213E]'
            }`}
          >
            Terbaru
          </button>

          <select
            value={priceSelectValue}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Urutkan berdasarkan harga"
            className="h-9 px-3.5 rounded-lg border border-[#D0D5DD] bg-white hover:border-[#12213E] text-xs font-semibold text-[#12213E] focus:outline-none focus:border-[#12213E] cursor-pointer"
          >
            <option value="default">Harga</option>
            <option value="price-asc">Terendah</option>
            <option value="price-desc">Tertinggi</option>
          </select>
        </div>
      </div>

      {/* 3. GRID KATALOG PRODUK (5 KOLOM DESKTOP) */}
      {loading ? (
        <div className="py-16 text-center text-sm text-[#8F9AAA]">
          Memuat katalog produk UMKM...
        </div>
      ) : sortedProducts.length === 0 ? (
        <div className="py-16 bg-white rounded-2xl border border-[#E8E1D3] text-center space-y-3">
          <p className="text-sm text-[#8F9AAA]">
            {searchQuery
              ? `Produk "${searchQuery}" tidak ditemukan.`
              : 'Produk yang kamu cari tidak ditemukan pada kategori ini.'}
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded-lg bg-[#12213E] text-white text-xs font-semibold cursor-pointer border-0"
          >
            Tampilkan Semua Produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
          {sortedProducts.map((product, idx) => {
            const discountPercent = [20, 20, 30, 20, 50][idx % 5];
            const isOutOfStock = Number(product.stock) <= 0;

            return (
              <div
                key={product.id}
                className="group bg-white rounded-2xl border border-[#E8E1D3] overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
              >
                {/* Gambar Produk + Badge Diskon */}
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
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-[#12213E] text-white text-[10px] font-bold">
                      Stok Habis
                    </span>
                  ) : (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF9CC] border border-[#E8E1D3] text-[#12213E] text-[10px] font-bold">
                      <TicketPercent className="w-3 h-3 text-[#12213E]" />
                      <span>{discountPercent}%</span>
                    </span>
                  )}
                </div>

                {/* Info Produk */}
                <div className="p-3.5 flex-1 flex flex-col">
                  <div className="flex items-center gap-1 text-[11px] text-[#8F9AAA] mb-1">
                    <Star className="w-3.5 h-3.5 fill-[#FAB800] text-[#FAB800]" />
                    <span className="font-bold text-[#12213E]">4.9</span>
                    <span>|</span>
                    <span>Stok {product.stock}</span>
                  </div>

                  <h2
                    onClick={() => onOpenProduct(product)}
                    className="text-sm font-bold text-[#12213E] group-hover:text-[#2D3D59] line-clamp-1 cursor-pointer"
                  >
                    {product.name}
                  </h2>

                  <p className="text-sm font-extrabold text-[#12213E] mt-1 mb-3">
                    Rp {Number(product.price).toLocaleString('id-ID')}
                  </p>

                  {/* Lokasi Asal / Toko & Tombol Keranjang Bulat Navy */}
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <span className="text-xs text-[#8F9AAA] truncate">
                      {product.village_name ||
                        product.shop_name ||
                        bumdesProfile?.village_name ||
                        'Desa Keret'}
                    </span>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => onAddToCart(product)}
                      title={isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
                      className="w-9 h-9 rounded-full bg-[#12213E] hover:bg-[#2D3D59] disabled:bg-[#D0D5DD] text-white flex items-center justify-center shrink-0 transition cursor-pointer border-0"
                    >
                      <ShoppingCart className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}