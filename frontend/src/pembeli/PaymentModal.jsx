import { useState } from 'react';
import { QrCode, Landmark, Copy, Check, X } from 'lucide-react';

export default function PaymentModal({
  order,
  bumdesProfile,
  confirming,
  onConfirmPaid,
  onPayLater,
  onClose,
}) {
  const [copiedAccount, setCopiedAccount] = useState(false);

  if (!order) return null;

  const bankName = bumdesProfile?.bank_name || 'Bank Jatim / BRI BUMDes';
  const accountNumber = bumdesProfile?.bank_account_number || '026301004821539';
  const accountHolder =
    bumdesProfile?.bank_account_holder ||
    bumdesProfile?.shop_name ||
    'BUMDes Keret - GeraiLokal';

  const qrisImageSrc =
    bumdesProfile?.qris_image_url ||
    `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
      `GERAILOKAL-ORDER-${order.id}-RP-${order.total_price}`
    )}`;

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#12213E]/65 backdrop-blur-2xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF8] w-full max-w-md rounded-2xl border border-[#E8E1D3] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#E8E1D3] pb-3.5">
          <div className="flex items-center gap-2">
            {order.payment_method === 'QRIS' ? (
              <QrCode className="w-5 h-5 text-[#FAB800]" />
            ) : (
              <Landmark className="w-5 h-5 text-[#FAB800]" />
            )}
            <div>
              <h3 className="font-bold text-base text-[#12213E]">
                Pembayaran {order.payment_method}
              </h3>
              <p className="text-[11px] text-[#8F9AAA] font-mono">
                Tagihan Pesanan #GL{String(order.id).padStart(6, '0')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F5F1E8] text-[#12213E] cursor-pointer bg-transparent border-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[#12213E] text-white text-center space-y-1">
          <p className="text-[11px] text-[#DFCAA0] uppercase tracking-wider font-semibold">
            Total Pembayaran
          </p>
          <p className="text-2xl font-extrabold text-[#FAB800]">
            Rp {Number(order.total_price).toLocaleString('id-ID')}
          </p>
        </div>

        {order.payment_method === 'QRIS' ? (
          <div className="bg-white rounded-xl border border-[#E8E1D3] p-5 flex flex-col items-center text-center space-y-3">
            <p className="text-xs font-bold text-[#12213E]">
              {bumdesProfile?.shop_name || 'GERAILOKAL BUMDES'}
            </p>
            <div className="p-3 rounded-xl border-2 border-[#12213E] bg-white">
              <img
                src={qrisImageSrc}
                alt="QRIS Toko BUMDes"
                className="w-48 h-48 object-contain"
              />
            </div>
            <p className="text-[11px] text-[#53647C] leading-relaxed max-w-xs">
              Pindai kode QRIS di atas melalui aplikasi mobile banking atau dompet digital Anda, lalu tekan tombol konfirmasi di bawah.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-[#E8E1D3] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#F5F1E8] pb-2.5">
              <span className="text-[#8F9AAA]">Bank Tujuan</span>
              <span className="font-bold text-[#12213E]">{bankName}</span>
            </div>

            <div className="flex items-center justify-between border-b border-[#F5F1E8] pb-2.5">
              <span className="text-[#8F9AAA]">Nomor Rekening</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-[#12213E]">
                  {accountNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F7F4EC] hover:bg-[#EFE9DC] text-[11px] font-semibold text-[#12213E] cursor-pointer border border-[#E8E1D3]"
                >
                  {copiedAccount ? (
                    <>
                      <Check className="w-3 h-3 text-[#12B76A]" />
                      <span className="text-[#12B76A]">Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#8F9AAA]">Atas Nama</span>
              <span className="font-semibold text-[#12213E]">{accountHolder}</span>
            </div>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={confirming}
            onClick={onConfirmPaid}
            className="w-full py-3 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-bold tracking-wide transition cursor-pointer border-0"
          >
            {confirming
              ? 'Mengirim Konfirmasi...'
              : 'Saya Sudah Bayar'}
          </button>

          <button
            type="button"
            onClick={onPayLater}
            className="w-full py-2 rounded-xl bg-transparent hover:bg-[#F5F1E8] text-[#8F9AAA] hover:text-[#12213E] text-xs font-medium transition cursor-pointer border-0"
          >
            Bayar Nanti
          </button>
        </div>
      </div>
    </div>
  );
}