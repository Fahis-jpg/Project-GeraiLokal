import { ShoppingBag, CreditCard } from 'lucide-react';

const ORDER_STATUS_BADGE = {
  unpaid: {
    label: 'Menunggu Pembayaran',
    className: 'bg-[#FFF2F1] text-[#D92D20]',
  },
  pending: {
    label: 'Menunggu Konfirmasi',
    className: 'bg-[#FFF9CC] text-[#12213E]',
  },
  paid: {
    label: 'Sudah Dibayar',
    className: 'bg-[#E0F2FE] text-[#0369A1]',
  },
  processing: {
    label: 'Sedang Dikemas',
    className: 'bg-[#FEF3C7] text-[#B45309]',
  },
  shipped: {
    label: 'Dalam Pengiriman',
    className: 'bg-[#EDE9FE] text-[#6D28D9]',
  },
  completed: {
    label: 'Selesai',
    className: 'bg-[#ECFDF3] text-[#12B76A]',
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-[#F2F4F7] text-[#667085]',
  },
};

export default function PesananSayaView({
  orders = [],
  onBackToKatalog,
  onPayNow,
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[#12213E] flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#2D3D59]" /> Riwayat Pesanan Saya
        </h1>
        <button
          type="button"
          onClick={onBackToKatalog}
          className="text-xs font-semibold text-[#2D3D59] hover:text-[#12213E] underline cursor-pointer bg-transparent border-0"
        >
          Kembali Belanja
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-[#E8E1D3] text-center text-sm text-[#8F9AAA]">
          Belum ada riwayat transaksi pesanan.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusKey = String(order.status || 'unpaid').toLowerCase();
            const statusInfo = ORDER_STATUS_BADGE[statusKey] || {
              label: order.status,
              className: 'bg-[#FFF9CC] text-[#12213E]',
            };
            const isUnpaid = statusKey === 'unpaid';

            return (
              <div
                key={order.id}
                className={`bg-white p-5 rounded-xl border shadow-2xs ${
                  isUnpaid ? 'border-[#D92D20]/40' : 'border-[#E8E1D3]'
                }`}
              >
                <div className="flex flex-wrap justify-between items-center border-b border-[#F5F1E8] pb-3 mb-3 gap-2">
                  <div>
                    <span className="text-xs text-[#8F9AAA]">
                      Pesanan #{order.id} •{' '}
                      {new Date(order.created_at).toLocaleDateString('id-ID')}
                    </span>
                    <p className="text-sm font-medium text-[#2D3D59]">
                      Metode: {order.payment_method}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${statusInfo.className}`}
                    >
                      {statusInfo.label}
                    </span>
                    {isUnpaid && (
                      <button
                        type="button"
                        onClick={() => onPayNow(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-semibold transition cursor-pointer border-0"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#FAB800]" />
                        <span>Bayar Sekarang</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2 mb-3">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.product_name}{' '}
                        <span className="text-[#8F9AAA]">x{item.quantity}</span>
                      </span>
                      <span className="font-medium">
                        Rp {(Number(item.price) * item.quantity).toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap justify-between items-center pt-3 border-t border-[#F5F1E8] gap-2">
                  <span className="text-xs text-[#8F9AAA] max-w-xl">
                    Pengiriman: {order.shipping_address}
                  </span>
                  <span className="font-bold text-[#12213E]">
                    Total: Rp {Number(order.total_price).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}