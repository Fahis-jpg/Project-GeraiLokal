import { Trash2, X, Truck, Plus, Minus, MapPin, Edit3 } from 'lucide-react';
import { INDONESIAN_PROVINCES, FREE_SHIPPING_MIN } from '../utils/shippingUtils';

export default function CartDrawer({
  isOpen,
  onClose,
  user,
  cart = [],
  totalCartItems = 0,
  subtotalCartAmount = 0,
  shippingCalc,
  grandTotalAmount = 0,
  shippingProvince,
  shippingCity,
  shippingAddress,
  recipientPhone,
  isEditingAddress,
  shippingCourier,
  paymentMethod,
  checkoutError,
  creatingOrder,
  onUpdateQuantity,
  onRemoveItem,
  onChangeProvince,
  onChangeCity,
  onChangeAddress,
  onChangePhone,
  onToggleEditAddress,
  onChangeCourier,
  onChangePaymentMethod,
  onGoToProfile,
  onSubmitCheckout,
}) {
  if (!isOpen) return null;

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_MIN - subtotalCartAmount);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalCartAmount / FREE_SHIPPING_MIN) * 100)
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#12213E]/50 flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF8] w-full max-w-md h-full p-5 sm:p-6 flex flex-col justify-between shadow-xl overflow-y-auto"
      >
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-[#E8E1D3] pb-3.5">
            <h3 className="font-bold text-lg text-[#12213E]">
              Keranjang Belanja ({totalCartItems})
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-[#F5F1E8] rounded-lg text-[#12213E] cursor-pointer bg-transparent border-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {cart.length > 0 && (
            <div className="p-3 rounded-xl bg-white border border-[#E8E1D3] space-y-1.5">
              <p className="text-[11px] font-medium text-[#12213E] flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#FAB800] shrink-0" />
                {remainingForFreeShipping === 0 ? (
                  <span className="text-[#12B76A] font-semibold">
                    Syarat belanja terpenuhi! Gratis Ongkir untuk tujuan Pulau Jawa.
                  </span>
                ) : (
                  <span>
                    Belanja{' '}
                    <strong>Rp {remainingForFreeShipping.toLocaleString('id-ID')}</strong> lagi
                    untuk <strong>Gratis Ongkir Pulau Jawa</strong>
                  </span>
                )}
              </p>
              <div className="w-full h-1.5 rounded-full bg-[#F5F1E8] overflow-hidden">
                <div
                  style={{ width: `${freeShippingProgress}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    remainingForFreeShipping === 0 ? 'bg-[#12B76A]' : 'bg-[#FAB800]'
                  }`}
                />
              </div>
            </div>
          )}

          {cart.length === 0 ? (
            <p className="text-[#8F9AAA] text-sm text-center py-12">Keranjang masih kosong.</p>
          ) : (
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center gap-3 border-b border-[#E8E1D3] pb-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#12213E] truncate">{item.name}</p>
                    <p className="text-[11px] text-[#8F9AAA]">
                      Rp {Number(item.price).toLocaleString('id-ID')} / item
                    </p>

                    <div className="inline-flex items-center gap-2 mt-1.5 bg-white border border-[#E8E1D3] rounded-lg px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label="Kurangi jumlah"
                        className="w-5 h-5 flex items-center justify-center text-[#12213E] hover:bg-[#F5F1E8] rounded cursor-pointer bg-transparent border-0 p-0"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold text-[#12213E] min-w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stock}
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label="Tambah jumlah"
                        className="w-5 h-5 flex items-center justify-center text-[#12213E] hover:bg-[#F5F1E8] disabled:opacity-40 rounded cursor-pointer bg-transparent border-0 p-0"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1.5">
                    <p className="text-xs font-bold text-[#12213E]">
                      Rp {(Number(item.price) * item.quantity).toLocaleString('id-ID')}
                    </p>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label="Hapus item"
                      className="text-[#D92D20] p-1 hover:bg-[#FFF2F1] rounded cursor-pointer bg-transparent border-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <form onSubmit={onSubmitCheckout} className="border-t border-[#E8E1D3] pt-4 space-y-3 mt-4">
            <div className="p-3.5 rounded-xl bg-white border border-[#E8E1D3] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#12213E] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FAB800]" />
                  Alamat Pengiriman
                </span>
                <div className="flex items-center gap-2">
                  {user && (
                    <button
                      type="button"
                      onClick={onGoToProfile}
                      className="text-[11px] font-semibold text-[#2D3D59] hover:text-[#12213E] underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      Atur Profil
                    </button>
                  )}
                  {shippingAddress && shippingProvince && (
                    <button
                      type="button"
                      onClick={onToggleEditAddress}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8F9AAA] hover:text-[#12213E] cursor-pointer bg-transparent border-0 p-0"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{isEditingAddress ? 'Selesai' : 'Ubah'}</span>
                    </button>
                  )}
                </div>
              </div>

              {!isEditingAddress && shippingAddress && shippingProvince ? (
                <div className="text-xs text-[#2D3D59] space-y-1">
                  <p className="font-semibold text-[#12213E]">
                    {user?.name} {recipientPhone ? `(${recipientPhone})` : ''}
                  </p>
                  <p className="leading-relaxed text-[11px]">{shippingAddress}</p>
                  <span className="inline-block px-2 py-0.5 rounded bg-[#FFF9CC] text-[10px] font-semibold text-[#12213E]">
                    Otomatis dari Profil • {shippingCalc.zoneLabel}
                  </span>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      required
                      value={shippingProvince}
                      onChange={(e) => onChangeProvince(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#D0D5DD] rounded-lg text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#2D3D59]"
                    >
                      <option value="">Pilih Provinsi *</option>
                      {INDONESIAN_PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      placeholder="Kota / Kabupaten"
                      value={shippingCity}
                      onChange={(e) => onChangeCity(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#D0D5DD] rounded-lg text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#2D3D59]"
                    />
                  </div>

                  <input
                    type="tel"
                    placeholder="Nomor telepon penerima"
                    value={recipientPhone}
                    onChange={(e) => onChangePhone(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#D0D5DD] rounded-lg text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#2D3D59]"
                  />

                  <input
                    required
                    type="text"
                    placeholder="Alamat lengkap (Jalan, RT/RW, Kode Pos)..."
                    value={shippingAddress}
                    onChange={(e) => onChangeAddress(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#D0D5DD] rounded-lg text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#2D3D59]"
                  />
                </div>
              )}

              {checkoutError && (
                <p className="text-[11px] text-[#D92D20] font-medium">{checkoutError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                  Layanan Kurir
                </label>
                <select
                  value={shippingCourier}
                  onChange={(e) => onChangeCourier(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D0D5DD] rounded-lg text-xs bg-white focus:outline-none focus:border-[#2D3D59]"
                >
                  <option value="reguler">Reguler ({shippingCalc.estimatedDays})</option>
                  <option value="hemat">Kargo Hemat (-20%)</option>
                  <option value="instan">Instan / Kilat</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => onChangePaymentMethod(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D0D5DD] rounded-lg text-xs bg-white focus:outline-none focus:border-[#2D3D59]"
                >
                  <option value="QRIS">QRIS</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F5F1E8]/80 border border-[#E8E1D3] space-y-1.5 text-xs">
              <div className="flex justify-between text-[#53647C]">
                <span>Subtotal Produk</span>
                <span>Rp {subtotalCartAmount.toLocaleString('id-ID')}</span>
              </div>

              <div className="flex justify-between items-center text-[#53647C]">
                <span>
                  Biaya Kirim{' '}
                  {shippingCalc.hasDestination && (
                    <span className="text-[10px] text-[#8F9AAA]">({shippingProvince})</span>
                  )}
                </span>

                {!shippingCalc.hasDestination ? (
                  <span className="text-[11px] italic text-[#8F9AAA]">Pilih provinsi</span>
                ) : shippingCalc.isFreeShipping ? (
                  <span className="flex items-center gap-1.5">
                    <span className="line-through text-[11px] text-[#8F9AAA]">
                      Rp {shippingCalc.baseCost.toLocaleString('id-ID')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#ECFDF3] text-[#12B76A] font-bold text-[10px]">
                      GRATIS ONGKIR
                    </span>
                  </span>
                ) : (
                  <span className="font-semibold text-[#12213E]">
                    Rp {shippingCalc.finalCost.toLocaleString('id-ID')}
                  </span>
                )}
              </div>

              <div className="flex justify-between font-bold text-sm text-[#12213E] pt-2 border-t border-[#E8E1D3]">
                <span>Total Pembayaran</span>
                <span>Rp {grandTotalAmount.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingOrder}
              className="w-full bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white py-2.5 rounded-xl font-semibold text-xs tracking-wide transition cursor-pointer border-0"
            >
              {creatingOrder ? 'Membuat Tagihan...' : 'Lanjut ke Pembayaran'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}