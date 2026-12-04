import { useState } from 'react';
import api from '../utils/api';
import {
  ClipboardList, RefreshCw, Search, Eye, X, User,
  Phone, Mail, MapPin, CreditCard, Package, CheckCircle2, AlertCircle
} from 'lucide-react';

const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Menunggu Konfirmasi' },
  { value: 'paid', label: 'Sudah Dibayar' },
  { value: 'processing', label: 'Sedang Dikemas' },
  { value: 'shipped', label: 'Dalam Pengiriman' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

const STATUS_BADGE_MAP = {
  pending: {
    label: 'Menunggu Konfirmasi',
    badgeClass: 'bg-[#FFF9CC] text-[#92400E] border-[#FDE68A]',
  },
  paid: {
    label: 'Sudah Dibayar',
    badgeClass: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]',
  },
  processing: {
    label: 'Sedang Dikemas',
    badgeClass: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  },
  shipped: {
    label: 'Dalam Pengiriman',
    badgeClass: 'bg-[#EDE9FE] text-[#6D28D9] border-[#DDD6FE]',
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-[#ECFDF3] text-[#12B76A] border-[#A6F4C5]',
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'bg-[#FFF2F1] text-[#D92D20] border-[#FECDCA]',
  },
};

export default function PesananMasukView({
  orders = [],
  loadingOrders = false,
  onRefreshOrders,
  onRefreshData,
}) {
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 3500);
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      await api
        .put(`/orders/${orderId}/status`, { status: newStatus })
        .catch(() => api.patch(`/orders/${orderId}/status`, { status: newStatus }))
        .catch(() => api.put(`/orders/${orderId}`, { status: newStatus }));

      const formattedCode = `#GL${String(orderId).padStart(6, '0')}`;
      const statusLabel =
        ORDER_STATUS_OPTIONS.find((opt) => opt.value === newStatus)?.label || newStatus;
      showNotice('success', `Status pesanan ${formattedCode} diperbarui menjadi "${statusLabel}".`);

      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      if (onRefreshOrders) await onRefreshOrders();
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Gagal memperbarui status pesanan.');
    } finally {
      setUpdatingId(null);
    }
  };

  const safeOrders = Array.isArray(orders) ? orders : [];
  const filteredOrders = safeOrders.filter((o) => {
    const matchStatus =
      orderStatusFilter === 'all' ||
      String(o.status || '').toLowerCase() === orderStatusFilter.toLowerCase();

    const q = searchQuery.trim().toLowerCase();
    const orderCode = `#gl${String(o.id).padStart(6, '0')}`;
    const customerName = String(o.customer_name || o.user_name || '').toLowerCase();
    const matchSearch =
      !q ||
      orderCode.includes(q) ||
      String(o.id).includes(q) ||
      customerName.includes(q);

    return matchStatus && matchSearch;
  });

  const activeModalOrder = selectedOrder
    ? safeOrders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;

  return (
    <div className="bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs space-y-5">
        
      {/* Header & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ClipboardList className="w-5 h-5 text-[#FAB800]" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#12213E]">
              Pesanan Masuk BUMDes ({filteredOrders.length})
            </h2>
            <p className="text-[11px] text-[#8F9AAA]">
              Klik baris pesanan untuk melihat detail produk, alamat pengiriman, dan verifikasi pembayaran.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-48 sm:w-56">
            <input
              type="text"
              placeholder="Cari #GL... atau pembeli..."   
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
            />
            <Search className="w-3.5 h-3.5 text-[#8F9AAA] absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            className="h-9 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs font-medium text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
          >
            <option value="all">Semua Status</option>
            {ORDER_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {onRefreshOrders && (
            <button
              type="button"
              onClick={onRefreshOrders}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#E8E1D3] bg-[#F7F4EC] hover:bg-[#EFE9DC] text-xs font-semibold text-[#12213E] transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          )}
        </div>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#ECFDF3] text-[#12B76A] border border-[#12B76A]/25'
              : 'bg-[#FFF2F1] text-[#D92D20] border border-[#D92D20]/25'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Daftar Pesanan Ringkas & Terstruktur */}
      {loadingOrders && filteredOrders.length === 0 ? (
        <div className="py-12 text-center text-xs text-[#8F9AAA]">
          Memuat daftar pesanan masuk...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-12 text-center text-xs text-[#8F9AAA] border border-dashed border-[#E8E1D3] rounded-xl">
          Belum ada pesanan masuk pada filter status ini.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E8E1D3]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFFDF8] border-b border-[#E8E1D3] text-[11px] font-bold uppercase tracking-wider text-[#8F9AAA]">
                <th className="py-3 px-4">ID & Waktu</th>
                <th className="py-3 px-4">Pembeli</th>
                <th className="py-3 px-4">Ringkasan Produk</th>
                <th className="py-3 px-4">Total & Metode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F1E8] text-xs">
              {filteredOrders.map((order) => {
                const statusKey = String(order.status || 'pending').toLowerCase();
                const statusInfo = STATUS_BADGE_MAP[statusKey] || {
                  label: order.status,
                  badgeClass: 'bg-[#F5F1E8] text-[#12213E] border-[#E8E1D3]',
                };
                const items = Array.isArray(order.items) ? order.items : [];
                const totalQty = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
                const firstItemName = items[0]?.product_name || 'Produk UMKM';

                return (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`cursor-pointer transition ${
                      statusKey === 'pending'
                        ? 'bg-[#FFFDF5] hover:bg-[#FFF9E6]'
                        : 'bg-white hover:bg-[#FFFDF8]'
                    }`}
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-bold text-xs text-[#12213E] font-mono">
                        #GL{String(order.id).padStart(6, '0')}</p>    
                      <p className="text-[11px] text-[#8F9AAA]">
                        {new Date(order.created_at).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#12213E]">
                        {order.customer_name || order.user_name || 'Pembeli'}
                      </p>
                      <p className="text-[11px] text-[#8F9AAA] truncate max-w-[170px]">
                        {order.customer_phone || order.customer_email || 'Pelanggan GeraiLokal'}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#2D3D59] line-clamp-1 max-w-[210px]">
                        {firstItemName}
                        {items.length > 1 && (
                          <span className="text-[#8F9AAA]"> (+{items.length - 1} produk)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#8F9AAA]">{totalQty} item</p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-bold text-[#12213E]">
                        Rp {Number(order.total_price).toLocaleString('id-ID')}
                      </p>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-[#F5F1E8] text-[#2D3D59] text-[10px] font-semibold">
                        {order.payment_method}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full border text-[11px] font-semibold ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </td>

                    <td
                      onClick={(e) => e.stopPropagation()}
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                    >
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#E8E1D3] bg-[#FFFDF8] hover:bg-[#F5F1E8] text-[11px] font-semibold text-[#12213E] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#2D3D59]" />
                          <span>Detail</span>
                        </button>

                        <select
                          disabled={updatingId === order.id}
                          value={statusKey}
                          onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                          aria-label={`Status Order #${order.id}`}
                          className="h-8 px-2.5 rounded-lg border border-[#D0D5DD] bg-white text-[11px] font-semibold text-[#12213E] focus:outline-none focus:border-[#2D3D59] cursor-pointer"
                        >
                          {ORDER_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL POPUP KETERANGAN DETAIL PESANAN */}
      {activeModalOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-50 bg-[#12213E]/60 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF8] w-full max-w-2xl rounded-2xl border border-[#E8E1D3] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header Modal */}
            <div className="bg-[#12213E] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-bold font-mono">
                    Detail Pesanan #GL{String(activeModalOrder.id).padStart(6, '0')}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAB800] text-[#12213E] text-[10px] font-bold uppercase">
                    {STATUS_BADGE_MAP[String(activeModalOrder.status || '').toLowerCase()]?.label ||
                      activeModalOrder.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#DFCAA0] mt-0.5">
                  Dipesan pada {new Date(activeModalOrder.created_at).toLocaleString('id-ID')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer border-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Isi Modal */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Info Pembeli & Pengiriman */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-[#E8E1D3] p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8F9AAA]">
                    Informasi Pembeli
                  </p>
                  <p className="font-bold text-sm text-[#12213E] flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-[#FAB800]" />
                    <span>{activeModalOrder.customer_name || activeModalOrder.user_name || 'Pembeli'}</span>
                  </p>
                  {(activeModalOrder.customer_phone || activeModalOrder.phone) && (
                    <p className="text-[#53647C] flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#8F9AAA]" />
                      <span>{activeModalOrder.customer_phone || activeModalOrder.phone}</span>
                    </p>
                  )}
                  {(activeModalOrder.customer_email || activeModalOrder.user_email) && (
                    <p className="text-[#53647C] flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#8F9AAA]" />
                      <span>{activeModalOrder.customer_email || activeModalOrder.user_email}</span>
                    </p>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-[#E8E1D3] p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8F9AAA]">
                    Alamat Tujuan & Pembayaran
                  </p>
                  <p className="text-[#2D3D59] flex items-start gap-2 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-[#FAB800] shrink-0 mt-0.5" />
                    <span>{activeModalOrder.shipping_address || 'Alamat belum dicantumkan'}</span>
                  </p>
                  <p className="text-[#12213E] font-semibold flex items-center gap-2 pt-1">
                    <CreditCard className="w-3.5 h-3.5 text-[#8F9AAA]" />
                    <span>Metode: {activeModalOrder.payment_method}</span>
                  </p>
                </div>
              </div>

              {/* Daftar Produk Dipesan */}
              <div className="bg-white rounded-xl border border-[#E8E1D3] overflow-hidden">
                <div className="px-4 py-3 bg-[#F7F4EC] border-b border-[#E8E1D3] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#12213E]" />
                  <span className="font-bold text-[#12213E]">
                    Rincian Produk Dipesan ({activeModalOrder.items?.length || 0} jenis)
                  </span>
                </div>

                <div className="divide-y divide-[#F5F1E8]">
                  {activeModalOrder.items?.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-[#12213E]">{item.product_name}</p>
                        <p className="text-[11px] text-[#8F9AAA]">
                          {item.quantity} × Rp {Number(item.price).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <p className="font-bold text-[#12213E]">
                        Rp {(Number(item.price) * Number(item.quantity)).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="px-4 py-3.5 bg-[#FFFDF8] border-t border-[#E8E1D3] flex items-center justify-between">
                  <span className="font-bold text-[#2D3D59]">Total Pembayaran</span>
                  <span className="text-base font-extrabold text-[#12213E]">
                    Rp {Number(activeModalOrder.total_price).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Aksi Admin */}
            <div className="px-6 py-4 bg-white border-t border-[#E8E1D3] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#2D3D59]">Ubah Status:</span>
                <select
                  disabled={updatingId === activeModalOrder.id}
                  value={String(activeModalOrder.status || 'pending').toLowerCase()}
                  onChange={(e) =>
                    handleOrderStatusChange(activeModalOrder.id, e.target.value)
                  }
                  className="h-9 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs font-semibold text-[#12213E] cursor-pointer"
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                {String(activeModalOrder.status || '').toLowerCase() === 'pending' && (
                  <button
                    type="button"
                    disabled={updatingId === activeModalOrder.id}
                    onClick={() => handleOrderStatusChange(activeModalOrder.id, 'paid')}
                    className="h-9 px-4 rounded-xl bg-[#12B76A] hover:bg-[#0E9F5B] text-white text-xs font-bold cursor-pointer border-0"
                  >
                    Konfirmasi Sudah Dibayar
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="h-9 px-4 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-semibold cursor-pointer border-0"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}