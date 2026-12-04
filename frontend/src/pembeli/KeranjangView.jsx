import { ShoppingBag, Trash2 } from 'lucide-react';
import { normalizeProductImages } from '../utils/imageHelper';

export default function KeranjangView({
  cart = [],
  selectedIds = [],
  onToggleSelectAll,
  onToggleSelectItem,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  onBackToKatalog,
}) {
  const allSelected =
    cart.length > 0 && cart.every((item) => selectedIds.includes(item.id));

  const selectedItems = cart.filter((item) => selectedIds.includes(item.id));
  const subtotal = selectedItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#12213E] tracking-tight">
        Keranjang
      </h1>

      {cart.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E1D3] py-16 px-6 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#8F9AAA] mx-auto" />
          <div className="space-y-1">
            <p className="text-base font-bold text-[#12213E]">
              Keranjang Belanjamu Masih Kosong
            </p>
            <p className="text-xs text-[#8F9AAA]">
              Yuk jelajahi produk unggulan UMKM dan hasil tani desa kami!
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToKatalog}
            className="px-6 py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-semibold transition cursor-pointer border-0"
          >
            Mulai Belanja Sekarang
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI: DAFTAR ITEM KERANJANG */}
          <div className="lg:col-span-8 space-y-4">
            {/* Bar Pilih Semua Produk */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] px-5 py-3.5 shadow-2xs flex items-center justify-between">
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  className="w-4 h-4 rounded accent-[#12213E] cursor-pointer"
                />
                <span className="text-xs sm:text-sm font-bold text-[#12213E]">
                  Semua Produk ({cart.length})
                </span>
              </label>

              {selectedItems.length > 0 && (
                <span className="text-xs text-[#8F9AAA]">
                  {selectedItems.length} produk dipilih
                </span>
              )}
            </div>

            {/* Kartu Item Keranjang */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] divide-y divide-[#F0EAE0] shadow-2xs overflow-hidden">
              {cart.map((item) => {
                const isChecked = selectedIds.includes(item.id);
                const images = normalizeProductImages(item);
                const origPrice = Math.round(Number(item.price) * 1.15);

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleSelectItem(item.id)}
                        className="w-4 h-4 rounded accent-[#12213E] shrink-0 cursor-pointer"
                      />

                      <img
                        src={
                          images[0] ||
                          'https://images.unsplash.com/photo-1542838132-92c53300491e?w=300'
                        }
                        alt={item.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover bg-[#F5F1E8] border border-[#E8E1D3] shrink-0"
                      />

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#12213E] line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-[#8F9AAA] mt-0.5">
                          Stok tersedia: {item.stock}
                        </p>
                      </div>
                    </div>

                    {/* Kontrol Qty (- 2 +), Harga & Hapus */}
                    <div className="flex items-center gap-4 sm:gap-6 ml-7 sm:ml-0">
                      <div className="inline-flex items-center border border-[#D0D5DD] rounded-full px-2.5 py-1 bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="w-6 h-6 flex items-center justify-center text-xs font-bold text-[#12213E] cursor-pointer bg-transparent border-0"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-[#12213E]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= Number(item.stock)}
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="w-6 h-6 flex items-center justify-center text-xs font-bold text-[#12213E] disabled:opacity-40 cursor-pointer bg-transparent border-0"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right min-w-[105px]">
                        <p className="text-sm font-extrabold text-[#12213E]">
                          Rp {Number(item.price).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] text-[#8F9AAA] line-through">
                          Rp {origPrice.toLocaleString('id-ID')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D3D59] hover:text-[#D92D20] transition cursor-pointer bg-transparent border-0 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5 sm:hidden" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* KOLOM KANAN: RINGKASAN BELANJA */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs space-y-5 sticky top-24">
            <h2 className="text-base font-extrabold text-[#12213E]">
              Ringkasan Belanja
            </h2>

            <div className="space-y-2.5 text-xs">
              {selectedItems.length === 0 ? (
                <p className="text-[#8F9AAA] py-2">
                  Centang minimal satu produk untuk melanjutkan checkout.
                </p>
              ) : (
                selectedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-[#2D3D59]"
                  >
                    <span className="truncate flex-1">{item.name}</span>
                    <span className="text-[#8F9AAA] shrink-0">x {item.quantity}</span>
                    <span className="font-bold text-[#12213E] shrink-0 min-w-[95px] text-right">
                      Rp {(Number(item.price) * item.quantity).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))
              )}

              <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-between text-xs font-bold text-[#12213E]">
                <span>Subtotal</span>
                <span>Rp {subtotal.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={selectedItems.length === 0}
              onClick={onProceedToCheckout}
              className="w-full py-3 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-50 text-white text-xs font-bold tracking-wide uppercase transition cursor-pointer border-0"
            >
              CHECKOUT SEKARANG
            </button>
          </div>
        </div>
      )}
    </div>
  );
}