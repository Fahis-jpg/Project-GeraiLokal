import { useState, useEffect } from 'react';
import {
  MapPin, ShieldCheck, Check, Copy, QrCode, Landmark,
  Headphones, Mail, Phone, ArrowRight, FileCheck2, AlertCircle
} from 'lucide-react';
import { normalizeProductImages } from '../utils/imageHelper';
import { BankLogoBadge, QrisLogoBadge } from '../utils/bankLogoHelper';
import { generateDynamicQrisImage } from '../utils/qrisHelper';

export default function CheckoutFlowView({
  user,
  items = [],
  bumdesProfile = null,
  shippingProvince,
  shippingCity,
  shippingAddress,
  recipientPhone,
  isEditingAddress,
  shippingCourier,
  shippingCalc,
  paymentMethod,
  checkoutError,
  creatingOrder,
  activeOrder,
  confirmingPayment,
  onChangeProvince,
  onChangeCity,
  onChangeAddress,
  onChangePhone,
  onToggleEditAddress,
  onChangeCourier,
  onChangePaymentMethod,
  onUpdateQuantity,
  onSubmitOrder,
  onConfirmPayment,
  onGoToOrders,
  onBackToCart,
}) {
  // Step: 1 = Data Pesanan | 2 = Pembayaran | 3 = Konfirmasi
  const [step, setStep] = useState(1);
  const [orderNote, setOrderNote] = useState('');
  const [copiedRek, setCopiedRek] = useState(false);
  const [dynamicQrisSrc, setDynamicQrisSrc] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(24 * 3600 - 888); // 23:45:12

  const displayItems = step === 1 ? items : activeOrder?.items || items;

  const subtotal = displayItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );
  const shippingCost =
    step === 1
      ? shippingCalc.finalCost
      : Number(activeOrder?.shipping_cost ?? shippingCalc.finalCost);

  const grandTotal =
    step === 1
      ? subtotal + shippingCost
      : Number(activeOrder?.total_amount ?? subtotal + shippingCost);

  // Hitung mundur batas waktu pembayaran 24 jam pada Step 2
  useEffect(() => {
    if (step !== 2) return undefined;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [step]);

  useEffect(() => {
    let active = true;
    if (step === 2 && paymentMethod === 'QRIS' && bumdesProfile?.qris_image_url) {
      generateDynamicQrisImage(bumdesProfile.qris_image_url, grandTotal).then((res) => {
        if (active) setDynamicQrisSrc(res || bumdesProfile.qris_image_url);
      });
    }
    return () => {
      active = false;
    };
  }, [step, paymentMethod, bumdesProfile?.qris_image_url, grandTotal]);

  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleCopyRekening = () => {
    const rek = bumdesProfile?.bank_account_number || '012873712891';
    navigator.clipboard?.writeText(rek);
    setCopiedRek(true);
    setTimeout(() => setCopiedRek(false), 2000);
  };

  const handleCreateOrderClick = async (e) => {
    e.preventDefault();
    const created = await onSubmitOrder(orderNote);
    if (created) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinishPaymentClick = async () => {
    const ok = await onConfirmPayment();
    if (ok) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const fullAddressLine = [shippingAddress, shippingCity, shippingProvince]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-7">
      {/* ============================================================
          STEPPER PROGRESS TERPUSAT DI TENGAH (1 - 2 - 3)
      ============================================================ */}
      <div className="flex flex-col items-center justify-center pt-1 pb-2">
        <div className="flex items-center justify-center gap-3 sm:gap-5 text-xs">
          {/* Step 1 */}
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition ${
                step >= 1
                  ? 'bg-[#12213E] text-white'
                  : 'bg-white border border-[#D0D5DD] text-[#8F9AAA]'
              }`}
            >
              {step > 1 ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : '1'}
            </span>
            <span className={step === 1 ? 'font-bold text-[#12213E]' : 'text-[#8F9AAA]'}>
              Data Pesanan
            </span>
          </div>

          <div className="w-8 sm:w-14 h-px bg-[#D0D5DD]" />

          {/* Step 2 */}
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition ${
                step >= 2
                  ? 'bg-[#12213E] text-white'
                  : 'bg-white border border-[#D0D5DD] text-[#8F9AAA]'
              }`}
            >
              {step > 2 ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : '2'}
            </span>
            <span className={step === 2 ? 'font-bold text-[#12213E]' : 'text-[#8F9AAA]'}>
              Pembayaran
            </span>
          </div>

          <div className="w-8 sm:w-14 h-px bg-[#D0D5DD]" />

          {/* Step 3 */}
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition ${
                step === 3
                  ? 'bg-[#12213E] text-white'
                  : 'bg-white border border-[#D0D5DD] text-[#8F9AAA]'
              }`}
            >
              3
            </span>
            <span className={step === 3 ? 'font-bold text-[#12213E]' : 'text-[#8F9AAA]'}>
              Konfirmasi
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================
          STEP 1: DATA PESANAN (ALAMAT, ITEM, METODE PEMBAYARAN)
      ============================================================ */}
      {step === 1 && (
        <form
          onSubmit={handleCreateOrderClick}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* KOLOM KIRI */}
          <div className="lg:col-span-8 space-y-5">
            {checkoutError && (
              <div className="p-3.5 rounded-xl bg-[#FFF2F1] border border-[#D92D20]/30 text-[#D92D20] text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            {/* Kartu Alamat Pengiriman */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] p-5 sm:p-6 shadow-2xs space-y-3">
              <span className="block text-xs font-medium text-[#8F9AAA]">
                Alamat Pengiriman
              </span>

              {!isEditingAddress && shippingAddress ? (
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs sm:text-sm font-bold text-[#12213E] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#12213E] shrink-0" />
                      <span>
                        Rumah | {user?.name || 'Pembeli'}
                        {recipientPhone ? ` | ${recipientPhone}` : ''}
                      </span>
                    </p>
                    <p className="text-xs text-[#2D3D59] pl-5.5">
                      {fullAddressLine}
                    </p>
                    {user?.address_note && (
                      <p className="text-xs text-[#8F9AAA] pl-5.5 pt-0.5">
                        {user.address_note}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onToggleEditAddress}
                    className="text-xs font-bold text-[#12213E] underline shrink-0 cursor-pointer bg-transparent border-0 p-0"
                  >
                    Ubah
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onToggleEditAddress}
                      className="text-xs font-bold text-[#12213E] underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      Selesai
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                        Provinsi Tujuan *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Jawa Timur"
                        value={shippingProvince}
                        onChange={(e) => onChangeProvince(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                        Kota / Kabupaten
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Kab. Sidoarjo"
                        value={shippingCity}
                        onChange={(e) => onChangeCity(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                        Nomor Telepon Penerima
                      </label>
                      <input
                        type="tel"
                        placeholder="081234567890"
                        value={recipientPhone}
                        onChange={(e) => onChangePhone(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                        Kurir Pengiriman
                      </label>
                      <select
                        value={shippingCourier}
                        onChange={(e) => onChangeCourier(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8]"
                      >
                        <option value="reguler">Reguler</option>
                        <option value="hemat">Kargo Hemat</option>
                        <option value="instan">Instan Lokal</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                        Alamat Lengkap (Jalan, RT/RW, Desa, Kecamatan) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ds. Gedungrowo, RT.01/RW.01, Kec. Prambon, Kab. Sidoarjo"
                        value={shippingAddress}
                        onChange={(e) => onChangeAddress(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Kartu Produk & Catatan */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] p-5 sm:p-6 shadow-2xs space-y-5">
              <div className="divide-y divide-[#F0EAE0]">
                {items.map((item) => {
                  const images = normalizeProductImages(item);
                  const origPrice = Math.round(Number(item.price) * 1.15);

                  return (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-0 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked
                          readOnly
                          className="w-4 h-4 rounded accent-[#12213E]"
                        />
                        <img
                          src={
                            images[0] ||
                            'https://images.unsplash.com/photo-1542838132-92c53300491e?w=300'
                          }
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover bg-[#F5F1E8] border border-[#E8E1D3]"
                        />
                        <h3 className="text-sm font-bold text-[#12213E] line-clamp-2">
                          {item.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-4 sm:gap-7 shrink-0">
                        <div className="inline-flex items-center border border-[#D0D5DD] rounded-full px-2.5 py-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            className="w-5 h-5 text-xs font-bold text-[#12213E] cursor-pointer bg-transparent border-0"
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-[#12213E]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= Number(item.stock)}
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            className="w-5 h-5 text-xs font-bold text-[#12213E] disabled:opacity-40 cursor-pointer bg-transparent border-0"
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
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <input
                  type="text"
                  placeholder="Masukkan Catatan"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  className="w-full h-10 px-4 rounded-xl border border-[#E8E1D3] text-xs bg-[#F7F7F7] text-[#12213E] placeholder:text-[#8F9AAA] focus:outline-none focus:border-[#12213E] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: METODE PEMBAYARAN & RINGKASAN */}
          <div className="lg:col-span-4 space-y-5">
            {/* Metode Pembayaran */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] p-5 sm:p-6 shadow-2xs space-y-3.5">
              <h2 className="text-base font-extrabold text-[#12213E]">
                Metode Pembayaran
              </h2>

              <label
                onClick={() => onChangePaymentMethod('Transfer Bank')}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition ${
                  paymentMethod === 'Transfer Bank'
                    ? 'border-[#12213E] bg-[#FFFDF8]'
                    : 'border-[#D0D5DD] hover:border-[#12213E]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-16 flex items-center">
                    <BankLogoBadge
                      bankName={bumdesProfile?.bank_name || 'Bank Jatim'}
                      customLogoUrl={bumdesProfile?.bank_logo_url}
                      size="sm"
                    />
                  </div>
                  <span className="text-xs font-bold text-[#12213E]">
                    Transfer Bank
                  </span>
                </div>
                <input
                  type="radio"
                  name="payMethod"
                  checked={paymentMethod === 'Transfer Bank'}
                  onChange={() => onChangePaymentMethod('Transfer Bank')}
                  className="w-4 h-4 accent-[#12213E]"
                />
              </label>

              <label
                onClick={() => onChangePaymentMethod('QRIS')}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition ${
                  paymentMethod === 'QRIS'
                    ? 'border-[#12213E] bg-[#FFFDF8]'
                    : 'border-[#D0D5DD] hover:border-[#12213E]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-16 flex items-center">
                    <QrisLogoBadge size="sm" />
                  </div>
                  <span className="text-xs font-bold text-[#12213E]">QRIS</span>
                </div>
                <input
                  type="radio"
                  name="payMethod"
                  checked={paymentMethod === 'QRIS'}
                  onChange={() => onChangePaymentMethod('QRIS')}
                  className="w-4 h-4 accent-[#12213E]"
                />
              </label>
            </div>

            {/* Ringkasan Belanja */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-extrabold text-[#12213E]">
                Ringkasan Belanja
              </h2>

              <div className="space-y-2.5 text-xs">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 items-center gap-1 text-[#2D3D59]"
                  >
                    <span className="col-span-6 truncate">{item.name}</span>
                    <span className="col-span-2 text-center text-[#8F9AAA]">
                      x {item.quantity}
                    </span>
                    <span className="col-span-4 font-bold text-[#12213E] text-right">
                      Rp {(Number(item.price) * item.quantity).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}

                <div className="pt-2.5 border-t border-[#F0EAE0] grid grid-cols-12 items-center text-[#2D3D59]">
                  <span className="col-span-6">Subtotal</span>
                  <span className="col-span-2 text-center text-[#8F9AAA]">:</span>
                  <span className="col-span-4 font-bold text-[#12213E] text-right">
                    Rp {subtotal.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="grid grid-cols-12 items-center text-[#2D3D59]">
                  <span className="col-span-6">Ongkos Kirim</span>
                  <span className="col-span-2 text-center text-[#8F9AAA]">:</span>
                  <span className="col-span-4 font-bold text-[#12213E] text-right">
                    {shippingCost === 0
                      ? 'Gratis'
                      : `Rp ${shippingCost.toLocaleString('id-ID')}`}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[#F0EAE0] grid grid-cols-12 items-center text-sm font-extrabold text-[#12213E]">
                  <span className="col-span-6">Total</span>
                  <span className="col-span-2 text-center text-xs font-normal text-[#8F9AAA]">
                    :
                  </span>
                  <span className="col-span-4 text-right">
                    Rp {grandTotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingOrder}
                className="w-full py-3 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-bold tracking-wide uppercase inline-flex items-center justify-center gap-2 transition cursor-pointer border-0"
              >
                <span>{creatingOrder ? 'MEMPROSES...' : 'BAYAR SEKARANG'}</span>
                <ShieldCheck className="w-4 h-4 text-white" />
              </button>

              <button
                type="button"
                onClick={onBackToCart}
                className="w-full py-1 text-xs font-semibold text-[#8F9AAA] hover:text-[#12213E] bg-transparent border-0 cursor-pointer"
              >
                ← Kembali ke Keranjang
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ============================================================
          STEP 2: PEMBAYARAN (TRANSFER BANK / QRIS)
      ============================================================ */}
      {step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI: INSTRUKSI TRANSFER BANK / QRIS */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E8E1D3] p-6 sm:p-8 shadow-2xs space-y-6">
            {paymentMethod === 'QRIS' ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-12 rounded-xl bg-[#FFFDF8] border border-[#E8E1D3] flex items-center justify-center shrink-0">
                    <QrisLogoBadge size="lg" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#12213E]">QRIS</h2>
                    <p className="text-xs text-[#8F9AAA]">
                      Silakan scan barcode berikut untuk melakukan pembayaran.
                    </p>
                  </div>
                </div>

                {/* Barcode QRIS Asli BUMDes */}
                <div className="py-3 flex flex-col items-center justify-center text-center space-y-3">
                  {bumdesProfile?.qris_image_url ? (
                    <div className="bg-white p-4 rounded-2xl border border-[#E8E1D3] shadow-2xs space-y-2.5">
                      <img
                        src={dynamicQrisSrc || bumdesProfile.qris_image_url}
                        alt="QRIS BUMDes"
                        className="w-60 h-60 sm:w-64 sm:h-64 object-contain mx-auto"
                      />
                      <div className="pt-2 border-t border-[#F0EAE0] space-y-1">
                        <p className="text-xs font-bold text-[#12213E]">
                          {bumdesProfile?.shop_name || 'GeraiLokal BUMDes'}
                        </p>
                        <p className="text-[11px] text-[#8F9AAA]">
                          Nominal pembayaran otomatis:
                        </p>
                        <p className="text-sm font-extrabold text-[#12213E] bg-[#FFF9CC] px-3.5 py-1 rounded-full inline-block">
                          Rp {grandTotal.toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="w-56 h-56 bg-[#F5F1E8] rounded-2xl flex flex-col items-center justify-center p-4 text-center space-y-2 border border-[#E8E1D3]">
                      <QrCode className="w-12 h-12 text-[#12213E]" />
                      <p className="text-xs font-extrabold text-[#12213E]">
                        QRIS BELUM TERSEDIA
                      </p>
                      <p className="text-[11px] text-[#2D3D59]">
                        Admin BUMDes belum mengunggah gambar QRIS.
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F5F1E8] flex items-center justify-center text-[#12213E] shrink-0">
                    <Landmark className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#12213E]">
                      Transfer Bank
                    </h2>
                    <p className="text-xs text-[#8F9AAA]">
                      Silakan lakukan transfer sesuai informasi berikut untuk melakukan pembayaran.
                    </p>
                  </div>
                </div>

                {/* Box Rekening Tujuan Krem Hangat */}
                <div className="bg-[#FDF8EE] border border-[#F2E6CE] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
                  <div className="px-4 py-3 rounded-xl bg-white/80 border border-[#E8E1D3] shrink-0 flex items-center justify-center min-w-[130px]">
                    <BankLogoBadge
                      bankName={bumdesProfile?.bank_name || 'Bank Jatim'}
                      customLogoUrl={bumdesProfile?.bank_logo_url}
                      size="lg"
                    />
                  </div>

                  <div className="space-y-2.5 text-xs flex-1">
                    <div>
                      <p className="text-[#8F9AAA]">Nomor Rekening Tujuan</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-base font-extrabold text-[#12213E] font-mono">
                          {bumdesProfile?.bank_account_number || '012873712891'}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyRekening}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#D0D5DD] hover:border-[#12213E] text-[11px] font-semibold text-[#12213E] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedRek ? 'Tersalin' : 'Salin'}</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-[#8F9AAA]">Nama Pemilik Rekening</p>
                      <p className="font-bold text-[#12213E] mt-0.5">
                        {bumdesProfile?.bank_account_holder ||
                          bumdesProfile?.shop_name ||
                          'BUMDes Keret, Krembung, Sidoarjo'}
                      </p>
                    </div>

                    <div className="pt-0.5 flex items-center gap-3">
                      <span className="text-[#8F9AAA]">Jumlah Transfer :</span>
                      <span className="text-sm font-extrabold text-[#12213E]">
                        Rp {grandTotal.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Informasi Penting */}
            <div className="rounded-xl bg-[#FFF6D6] border border-[#FAB800]/30 p-4 space-y-1.5 text-xs">
              <p className="font-bold text-[#B58100] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>Informasi Penting</span>
              </p>
              <ul className="list-disc list-inside space-y-1 text-[#B58100] text-[11px]">
                <li>Pastikan nominal pembayaran sesuai dengan total pesanan.</li>
                <li>Lakukan transfer melalui ATM, mobile banking, atau internet banking.</li>
              </ul>
            </div>

            {/* Batas Waktu Pembayaran */}
            <div className="text-center space-y-2.5 pt-2">
              <p className="text-xs font-bold text-[#12213E]">
                Batas Waktu Pembayaran
              </p>
              <div className="inline-flex items-center gap-2">
                <span className="w-10 h-10 rounded-lg bg-[#FAB800] text-[#12213E] font-extrabold text-sm flex items-center justify-center">
                  {hrs}
                </span>
                <span className="font-extrabold text-[#12213E]">:</span>
                <span className="w-10 h-10 rounded-lg bg-[#FAB800] text-[#12213E] font-extrabold text-sm flex items-center justify-center">
                  {mins}
                </span>
                <span className="font-extrabold text-[#12213E]">:</span>
                <span className="w-10 h-10 rounded-lg bg-[#FAB800] text-[#12213E] font-extrabold text-sm flex items-center justify-center">
                  {secs}
                </span>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: RINGKASAN BELANJA, BUTUH BANTUAN & TOMBOL LANJUT */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E8E1D3] p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-extrabold text-[#12213E]">
                Ringkasan Belanja
              </h2>

              <div className="space-y-2.5 text-xs">
                {displayItems.map((item, i) => (
                  <div
                    key={item.id || i}
                    className="grid grid-cols-12 items-center gap-1 text-[#2D3D59]"
                  >
                    <span className="col-span-6 truncate">
                      {item.name || item.product_name}
                    </span>
                    <span className="col-span-2 text-center text-[#8F9AAA]">
                      x {item.quantity}
                    </span>
                    <span className="col-span-4 font-bold text-[#12213E] text-right">
                      Rp {(Number(item.price) * Number(item.quantity)).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}

                <div className="pt-2.5 border-t border-[#F0EAE0] grid grid-cols-12 items-center text-[#2D3D59]">
                  <span className="col-span-6">Subtotal</span>
                  <span className="col-span-2 text-center text-[#8F9AAA]">:</span>
                  <span className="col-span-4 font-bold text-[#12213E] text-right">
                    Rp {subtotal.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="grid grid-cols-12 items-center text-[#2D3D59]">
                  <span className="col-span-6">Ongkos Kirim</span>
                  <span className="col-span-2 text-center text-[#8F9AAA]">:</span>
                  <span className="col-span-4 font-bold text-[#12213E] text-right">
                    {shippingCost === 0
                      ? 'Gratis'
                      : `Rp ${shippingCost.toLocaleString('id-ID')}`}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F7F7F7] grid grid-cols-12 items-center text-xs font-extrabold text-[#12213E]">
                <span className="col-span-6">Total Pembayaran</span>
                <span className="col-span-2 text-center font-normal text-[#8F9AAA]">
                  :
                </span>
                <span className="col-span-4 text-right">
                  Rp {grandTotal.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Kartu Butuh Bantuan */}
            <div className="bg-white rounded-2xl border border-[#E8E1D3] p-5 shadow-2xs space-y-2.5 text-xs">
              <p className="font-extrabold text-[#12213E] flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#12213E]" />
                <span>Butuh Bantuan</span>
              </p>
              <p className="text-[11px] text-[#8F9AAA]">
                Jika mengalami kendala, hubungi kami melalui:
              </p>
              <p className="flex items-center gap-2 text-[#2D3D59] font-medium">
                <Phone className="w-3.5 h-3.5 text-[#12B76A]" />
                <span>{bumdesProfile?.phone || '0857 3083 8574'}</span>
              </p>
              <p className="flex items-center gap-2 text-[#2D3D59] font-medium">
                <Mail className="w-3.5 h-3.5 text-[#D92D20]" />
                <span>cs.gerailokal@gmail.com</span>
              </p>
            </div>

            <button
              type="button"
              disabled={confirmingPayment}
              onClick={handleFinishPaymentClick}
              className="w-full py-3.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-bold tracking-wide uppercase inline-flex items-center justify-center gap-2 transition cursor-pointer border-0"
            >
              <span>
                {confirmingPayment ? 'MENGONFIRMASI...' : 'LANJUTKAN PEMBAYARAN'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          STEP 3: KONFIRMASI (PESANAN BERHASIL DIKONFIRMASI!)
      ============================================================ */}
      {step === 3 && (
        <div className="max-w-xl mx-auto py-6 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#F5F1E8] text-[#12213E] flex items-center justify-center mx-auto">
            <FileCheck2 className="w-9 h-9" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#12213E]">
              Pesanan Berhasil Dikonfirmasi!
            </h2>
            <p className="text-xs text-[#8F9AAA] max-w-md mx-auto leading-relaxed">
              Terima kasih, pembayaran Anda telah berhasil kami terima dan sedang dalam proses verifikasi. Kami akan menginformasikan status pesanan Anda melalui email dan dashboard Anda.
            </p>
          </div>

          {/* Kartu Ringkasan Pesanan */}
          <div className="bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs text-left space-y-4">
            <h3 className="text-sm font-extrabold text-[#12213E] flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#12213E]" />
              <span>Ringkasan Pesanan</span>
            </h3>

            <div className="space-y-3.5">
              {displayItems.map((item, i) => {
                const images = normalizeProductImages(item);
                return (
                  <div
                    key={item.id || i}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          images[0] ||
                          'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                        }
                        alt={item.name || item.product_name}
                        className="w-12 h-12 rounded-xl object-cover bg-[#F5F1E8] border border-[#E8E1D3]"
                      />
                      <div>
                        <p className="font-bold text-[#12213E]">
                          {item.name || item.product_name}
                        </p>
                        <p className="text-[#8F9AAA]">
                          {item.quantity} x Rp {Number(item.price).toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>

                    <span className="font-bold text-[#12213E]">
                      Rp {(Number(item.price) * Number(item.quantity)).toLocaleString('id-ID')}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#F0EAE0] space-y-2 text-xs">
              <div className="grid grid-cols-12 items-center text-[#2D3D59]">
                <span className="col-span-6">Subtotal</span>
                <span className="col-span-2 text-center text-[#8F9AAA]">:</span>
                <span className="col-span-4 text-right font-semibold text-[#12213E]">
                  Rp {subtotal.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="grid grid-cols-12 items-center text-[#2D3D59]">
                <span className="col-span-6">Ongkos Kirim</span>
                <span className="col-span-2 text-center text-[#8F9AAA]">:</span>
                <span className="col-span-4 text-right font-semibold text-[#12213E]">
                  {shippingCost === 0
                    ? 'Gratis'
                    : `Rp ${shippingCost.toLocaleString('id-ID')}`}
                </span>
              </div>
              <div className="pt-2 border-t border-[#F0EAE0] grid grid-cols-12 items-center text-sm font-extrabold text-[#12213E]">
                <span className="col-span-6">Total</span>
                <span className="col-span-2 text-center text-xs font-normal text-[#8F9AAA]">
                  :
                </span>
                <span className="col-span-4 text-right">
                  Rp {grandTotal.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToOrders}
            className="px-7 py-3 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-bold transition cursor-pointer border-0"
          >
            Lihat Status di Pesanan Saya
          </button>
        </div>
      )}
    </div>
  );
}