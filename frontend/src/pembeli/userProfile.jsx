import { useState, useEffect } from 'react';
import {
  User, FileText, MapPin, LogOut, Search,
  CheckCircle2, AlertCircle, Eye, EyeOff, CreditCard,
  X, Package, Calendar, Receipt
} from 'lucide-react';
import api from '../utils/api';
import { normalizeProductImages } from '../utils/imageHelper';

// API Wilayah Indonesia (EMSIFA)
const WILAYAH_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/api';

const ORDER_STATUS_META = {
  unpaid: { label: 'Menunggu Pembayaran', badge: 'bg-[#FFF9CC] text-[#8A6300]' },
  pending_payment: { label: 'Menunggu Pembayaran', badge: 'bg-[#FFF9CC] text-[#8A6300]' },
  waiting_verification: { label: 'Menunggu Verifikasi', badge: 'bg-[#E0F2FE] text-[#0369A1]' },
  paid: { label: 'Sudah Dibayar', badge: 'bg-[#ECFDF3] text-[#027A48]' },
  processing: { label: 'Pesanan diproses', badge: 'bg-[#EEF2FF] text-[#3730A3]' },
  shipped: { label: 'Dalam Pengiriman', badge: 'bg-[#FEF3C7] text-[#B45309]' },
  completed: { label: 'Pesanan Selesai', badge: 'bg-[#ECFDF3] text-[#027A48]' },
  cancelled: { label: 'Dibatalkan', badge: 'bg-[#FEF3F2] text-[#B42318]' },
};

function computeOrderTotals(order) {
  const itemsSubtotal = Array.isArray(order?.items)
    ? order.items.reduce(
        (acc, it) => acc + Number(it.price || 0) * Number(it.quantity || 1),
        0
      )
    : 0;
  const orderTotal = Number(
    order?.total_price ?? order?.total_amount ?? order?.grand_total ?? itemsSubtotal
  );
  const shippingCost = Number(
    order?.shipping_cost ?? Math.max(0, orderTotal - itemsSubtotal)
  );
  return { itemsSubtotal, shippingCost, orderTotal };
}

export default function UserProfile({
  user,
  initialTab = 'profile', // 'profile' | 'orders' | 'address'
  orders = [],
  onPayNow,
  onProfileSaved,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);

  // --- STATE TAB 1: PROFIL SAYA ---
  const nameParts = (user?.name || '').trim().split(/\s+/);
  const [firstName, setFirstName] = useState(nameParts[0] || '');
  const [lastName, setLastName] = useState(nameParts.slice(1).join(' ') || '');
  const [gender, setGender] = useState(user?.gender || 'Laki-laki');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url || '');

  // --- STATE TAB 2: PESANAN SAYA ---
  const [orderSearch, setOrderSearch] = useState('');

  // --- STATE TAB 3: ALAMAT SAYA (DROPDOWN WILAYAH BERJENJANG) ---
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);

  const [selectedProvId, setSelectedProvId] = useState('');
  const [selectedRegId, setSelectedRegId] = useState('');
  const [selectedDistId, setSelectedDistId] = useState('');

  const [provinceName, setProvinceName] = useState(user?.province || '');
  const [cityName, setCityName] = useState(user?.city || '');
  const [districtName, setDistrictName] = useState(user?.district || '');
  const [villageName, setVillageName] = useState(user?.village || '');
  const [postalCode, setPostalCode] = useState(user?.postal_code || '');
  const [detailAddress, setDetailAddress] = useState(user?.address || '');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // 1. Ambil daftar Provinsi saat komponen dimuat
  useEffect(() => {
    let active = true;
    fetch(`${WILAYAH_BASE}/provinces.json`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        setProvinces(data);
        if (user?.province) {
          const found = data.find(
            (p) => p.name.toLowerCase() === user.province.toLowerCase()
          );
          if (found) setSelectedProvId(found.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.province]);

  // 2. Ambil daftar Kabupaten/Kota saat Provinsi berubah
  useEffect(() => {
    if (!selectedProvId) return undefined;
    let active = true;
    fetch(`${WILAYAH_BASE}/regencies/${selectedProvId}.json`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        setRegencies(data);
        if (user?.city) {
          const found = data.find(
            (r) => r.name.toLowerCase() === user.city.toLowerCase()
          );
          if (found) setSelectedRegId(found.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedProvId, user?.city]);

  // 3. Ambil daftar Kecamatan saat Kabupaten/Kota berubah
  useEffect(() => {
    if (!selectedRegId) return undefined;
    let active = true;
    fetch(`${WILAYAH_BASE}/districts/${selectedRegId}.json`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        setDistricts(data);
        if (user?.district) {
          const found = data.find(
            (d) => d.name.toLowerCase() === user.district.toLowerCase()
          );
          if (found) setSelectedDistId(found.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedRegId, user?.district]);

  // 4. Ambil daftar Desa/Kelurahan saat Kecamatan berubah
  useEffect(() => {
    if (!selectedDistId) return undefined;
    let active = true;
    fetch(`${WILAYAH_BASE}/villages/${selectedDistId}.json`)
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data)) setVillages(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedDistId]);

  const visibleRegencies = selectedProvId ? regencies : [];
  const visibleDistricts = selectedRegId ? districts : [];
  const visibleVillages = selectedDistId ? villages : [];

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Ukuran gambar maksimal 1 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSaving(true);
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      const payload = {
        name: fullName || user?.name,
        gender,
        phone: phone.trim(),
        avatar_url: avatarPreview || user?.avatar_url,
        ...(newPassword.trim() ? { password: newPassword.trim() } : {}),
      };
      const res = await api.put('/profile', payload);
      const updated = res.data?.data || { ...user, ...payload };
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Perubahan profil berhasil disimpan.' });
      if (onProfileSaved) onProfileSaved(updated);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menyimpan profil.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSaving(true);
    try {
      const payload = {
        name: user?.name,
        phone: user?.phone,
        province: provinceName,
        city: cityName,
        district: districtName,
        village: villageName,
        postal_code: postalCode.trim(),
        address: detailAddress.trim(),
      };
      const res = await api.put('/profile', payload);
      const updated = res.data?.data || { ...user, ...payload };
      setFeedback({ type: 'success', text: 'Alamat pengiriman berhasil diperbarui.' });
      if (onProfileSaved) onProfileSaved(updated);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menyimpan alamat.',
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredOrders = orders.filter((ord) => {
    if (!orderSearch.trim()) return true;
    const q = orderSearch.toLowerCase();
    const orderCode = `#gl${String(ord.id).padStart(6, '0')}`;
    const itemMatch = (ord.items || []).some((it) =>
      (it.product_name || it.name || '').toLowerCase().includes(q)
    );
    return orderCode.includes(q) || String(ord.id).includes(q) || itemMatch;
  });

  const displayName = `${firstName} ${lastName}`.trim() || user?.name || 'Pengguna';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SIDEBAR KIRI */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E8E1D3] overflow-hidden shadow-2xs flex flex-col justify-between min-h-[420px]">
          <div>
            <div className="bg-[#12213E] px-5 py-5 flex items-center gap-3.5">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={displayName}
                  className="w-11 h-11 rounded-full object-cover border-2 border-white/25 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-white text-[#12213E] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{displayName}</p>
                <p className="text-[11px] text-white/75 truncate">{email}</p>
              </div>
            </div>

            <nav className="p-3 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setFeedback({ type: '', text: '' });
                  setActiveTab('profile');
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition cursor-pointer border-0 text-left ${
                  activeTab === 'profile'
                    ? 'font-bold text-[#12213E] bg-[#F7F4EC]'
                    : 'font-medium text-[#8F9AAA] hover:text-[#12213E] bg-transparent'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Profil Saya</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFeedback({ type: '', text: '' });
                  setActiveTab('orders');
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition cursor-pointer border-0 text-left ${
                  activeTab === 'orders'
                    ? 'font-bold text-[#12213E] bg-[#F7F4EC]'
                    : 'font-medium text-[#8F9AAA] hover:text-[#12213E] bg-transparent'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>Pesanan Saya</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFeedback({ type: '', text: '' });
                  setActiveTab('address');
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition cursor-pointer border-0 text-left ${
                  activeTab === 'address'
                    ? 'font-bold text-[#12213E] bg-[#F7F4EC]'
                    : 'font-medium text-[#8F9AAA] hover:text-[#12213E] bg-transparent'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Alamat Saya</span>
              </button>
            </nav>
          </div>

          <div className="p-5 pt-2">
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer border-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>

        {/* KONTEN KANAN */}
        <section className="lg:col-span-9 bg-white rounded-2xl border border-[#E8E1D3] p-6 sm:p-8 shadow-2xs min-h-[420px]">
          {feedback.text && (
            <div
              className={`mb-5 p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-[#ECFDF3] border border-[#027A48]/25 text-[#027A48]'
                  : 'bg-[#FEF3F2] border border-[#D92D20]/25 text-[#D92D20]'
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

          {/* TAB 1: PROFIL SAYA */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#12213E]">
                Profil Saya
              </h1>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
                <div className="md:col-span-4 flex flex-col items-center text-center space-y-3">
                  <div className="w-full aspect-square max-w-[210px] rounded-xl bg-[#D9D9D9] overflow-hidden flex items-center justify-center">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-20 h-20 text-white stroke-[1.5]" />
                    )}
                  </div>

                  <label className="w-full max-w-[210px] py-2 rounded-lg border border-[#12213E] text-xs font-bold text-[#12213E] hover:bg-[#F7F4EC] transition cursor-pointer">
                    Pilih Gambar
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>

                  <div className="text-[10px] text-[#8F9AAA] leading-relaxed">
                    <p>Ukuran gambar: Maksimal 1 MB</p>
                    <p>Format gambar: .JPEG .PNG</p>
                  </div>
                </div>

                <div className="md:col-span-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                        Nama Depan
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                        Nama Belakang
                      </label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                        Jenis Kelamin
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] bg-white focus:outline-none focus:border-[#12213E]"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                        Nomor Telepon
                      </label>
                      <input
                        type="tel"
                        placeholder="+62 812-5536-0988"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      readOnly
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E1D3] bg-[#F9FAFB] text-xs text-[#2D3D59]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="•••••• (kosongkan jika tidak ingin mengubah)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full h-10 px-3.5 pr-10 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8F9AAA] bg-transparent border-0 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-7 py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer border-0"
                    >
                      {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: PESANAN SAYA */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#12213E]">
                  Pesanan Saya
                </h1>

                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Cari pesanan"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full h-9 pl-3.5 pr-9 rounded-lg border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                  />
                  <Search className="w-4 h-4 text-[#12213E] absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8F9AAA]">
                  Belum ada riwayat pesanan yang ditemukan.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => {
                    const statusInfo = ORDER_STATUS_META[order.status] || {
                      label: order.status || 'Pesanan diproses',
                      badge: 'bg-[#F5F1E8] text-[#12213E]',
                    };
                    const orderNumber = `#GL${String(order.id).padStart(6, '0')}`;
                    const { orderTotal } = computeOrderTotals(order);

                    return (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrderDetail(order)}
                        className="rounded-2xl border border-[#E8E1D3] p-5 space-y-4 hover:border-[#12213E]/50 hover:shadow-xs transition cursor-pointer"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0EAE0] pb-3.5">
                          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
                            <div>
                              <p className="text-xs font-bold text-[#12213E]">
                                Nomor Pesanan
                              </p>
                              <p className="text-xs font-semibold text-[#2D3D59] mt-0.5 font-mono">
                                {orderNumber}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs font-bold text-[#12213E]">
                                Status Pesanan
                              </p>
                              <span
                                className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusInfo.badge}`}
                              >
                                {statusInfo.label}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="text-[11px] text-[#8F9AAA]">Total Bayar</p>
                            <p className="text-sm font-extrabold text-[#12213E]">
                              Rp {orderTotal.toLocaleString('id-ID')}
                            </p>
                          </div>
                        </div>

                        {Array.isArray(order.items) && order.items.length > 0 && (
                          <div className="space-y-2.5">
                            {order.items.map((item, idx) => {
                              const imgs = normalizeProductImages(item);
                              return (
                                <div
                                  key={item.id || idx}
                                  className="flex items-center justify-between gap-3 text-xs"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <img
                                      src={
                                        imgs[0] ||
                                        'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                                      }
                                      alt={item.product_name || item.name}
                                      className="w-11 h-11 rounded-lg object-cover bg-[#F5F1E8] border border-[#E8E1D3]"
                                    />
                                    <div className="min-w-0">
                                      <p className="font-bold text-[#12213E] truncate">
                                        {item.product_name || item.name}
                                      </p>
                                      <p className="text-[#8F9AAA]">
                                        {item.quantity} x Rp{' '}
                                        {Number(item.price || 0).toLocaleString('id-ID')}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pt-2 border-t border-[#F7F4EC] flex flex-wrap items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedOrderDetail(order)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#12213E] hover:text-[#2D3D59] bg-transparent border-0 p-0 cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5 text-[#FAB800]" />
                            <span>Lihat Rincian Pesanan</span>
                          </button>

                          {(order.status === 'unpaid' || order.status === 'pending_payment') &&
                            onPayNow && (
                              <button
                                type="button"
                                onClick={() => onPayNow(order)}
                                className="px-4 py-2 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0"
                              >
                                <CreditCard className="w-3.5 h-3.5 text-[#FAB800]" />
                                <span>Bayar Sekarang</span>
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ALAMAT SAYA (DROPDOWN WILAYAH BERJENJANG) */}
          {activeTab === 'address' && (
            <form onSubmit={handleSaveAddress} className="space-y-5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#12213E]">
                Alamat Saya
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                    Provinsi
                  </label>
                  <select
                    required
                    value={selectedProvId}
                    onChange={(e) => {
                      const id = e.target.value;
                      const found = provinces.find((p) => p.id === id);
                      setSelectedProvId(id);
                      setProvinceName(found ? found.name : '');
                      setRegencies([]);
                      setSelectedRegId('');
                      setCityName('');
                      setDistricts([]);
                      setSelectedDistId('');
                      setDistrictName('');
                      setVillages([]);
                      setVillageName('');
                    }}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] bg-white focus:outline-none focus:border-[#12213E]"
                  >
                    <option value="">
                      {provinceName || 'Pilih Provinsi'}
                    </option>
                    {provinces.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {prov.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                    Kabupaten/Kota
                  </label>
                  <select
                    required
                    disabled={!selectedProvId && visibleRegencies.length === 0}
                    value={selectedRegId}
                    onChange={(e) => {
                      const id = e.target.value;
                      const found = visibleRegencies.find((r) => r.id === id);
                      setSelectedRegId(id);
                      setCityName(found ? found.name : '');
                      setDistricts([]);
                      setSelectedDistId('');
                      setDistrictName('');
                      setVillages([]);
                      setVillageName('');
                    }}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] bg-white disabled:bg-[#F9FAFB] focus:outline-none focus:border-[#12213E]"
                  >
                    <option value="">
                      {cityName || 'Pilih Kabupaten/Kota'}
                    </option>
                    {visibleRegencies.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {reg.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                    Kecamatan
                  </label>
                  <select
                    disabled={!selectedRegId && visibleDistricts.length === 0}
                    value={selectedDistId}
                    onChange={(e) => {
                      const id = e.target.value;
                      const found = visibleDistricts.find((d) => d.id === id);
                      setSelectedDistId(id);
                      setDistrictName(found ? found.name : '');
                      setVillages([]);
                      setVillageName('');
                    }}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] bg-white disabled:bg-[#F9FAFB] focus:outline-none focus:border-[#12213E]"
                  >
                    <option value="">
                      {districtName || 'Pilih Kecamatan'}
                    </option>
                    {visibleDistricts.map((dist) => (
                      <option key={dist.id} value={dist.id}>
                        {dist.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                    Desa/Kelurahan
                  </label>
                  <select
                    disabled={!selectedDistId && visibleVillages.length === 0}
                    value={villageName}
                    onChange={(e) => setVillageName(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] bg-white disabled:bg-[#F9FAFB] focus:outline-none focus:border-[#12213E]"
                  >
                    <option value="">
                      {villageName || 'Pilih Desa/Kelurahan'}
                    </option>
                    {visibleVillages.map((vil) => (
                      <option key={vil.id} value={vil.name}>
                        {vil.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                    Kode Pos
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="61264"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                  Detail Alamat
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
                  value={detailAddress}
                  onChange={(e) => setDetailAddress(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs text-[#12213E] focus:outline-none focus:border-[#12213E]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-7 py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer border-0"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* ============================================================
          MODAL POP-UP RINCIAN PESANAN
      ============================================================ */}
      {selectedOrderDetail && (() => {
        const detailStatus = ORDER_STATUS_META[selectedOrderDetail.status] || {
          label: selectedOrderDetail.status || 'Pesanan diproses',
          badge: 'bg-[#F5F1E8] text-[#12213E]',
        };
        const { itemsSubtotal, shippingCost, orderTotal } =
          computeOrderTotals(selectedOrderDetail);
        const orderDate = selectedOrderDetail.created_at
          ? new Date(selectedOrderDetail.created_at).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '-';

        return (
          <div
            onClick={() => setSelectedOrderDetail(null)}
            className="fixed inset-0 z-50 bg-[#12213E]/60 flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FFFDF8] w-full max-w-lg rounded-2xl border border-[#E8E1D3] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header Modal */}
              <div className="bg-[#12213E] px-6 py-4 flex items-center justify-between text-white">
                <div>
                  <p className="text-[11px] text-white/70">Rincian Transaksi</p>
                  <h3 className="text-base font-extrabold font-mono">
                    #GL{String(selectedOrderDetail.id).padStart(6, '0')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetail(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Isi Modal */}
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Status & Info Waktu */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#E8E1D3]">
                  <div className="space-y-1">
                    <p className="text-[#8F9AAA] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#FAB800]" />
                      <span>{orderDate}</span>
                    </p>
                    <p className="font-bold text-[#12213E]">
                      Metode:{' '}
                      {selectedOrderDetail.payment_method === 'TRANSFER'
                        ? 'Transfer Bank'
                        : selectedOrderDetail.payment_method || 'QRIS'}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold ${detailStatus.badge}`}
                  >
                    {detailStatus.label}
                  </span>
                </div>

                {/* Alamat Pengiriman */}
                {selectedOrderDetail.shipping_address && (
                  <div className="bg-white p-4 rounded-xl border border-[#E8E1D3] space-y-1">
                    <p className="font-bold text-[#12213E] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FAB800]" />
                      <span>Alamat & Info Pengiriman</span>
                    </p>
                    <p className="text-[#2D3D59] leading-relaxed pl-5">
                      {selectedOrderDetail.shipping_address}
                    </p>
                  </div>
                )}

                {/* Daftar Produk */}
                <div className="bg-white p-4 rounded-xl border border-[#E8E1D3] space-y-3">
                  <p className="font-bold text-[#12213E] flex items-center gap-1.5 border-b border-[#F0EAE0] pb-2.5">
                    <Package className="w-3.5 h-3.5 text-[#FAB800]" />
                    <span>Produk Dibeli</span>
                  </p>

                  <div className="space-y-3">
                    {(selectedOrderDetail.items || []).map((item, idx) => {
                      const imgs = normalizeProductImages(item);
                      const lineTotal =
                        Number(item.price || 0) * Number(item.quantity || 1);
                      return (
                        <div
                          key={item.id || idx}
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={
                                imgs[0] ||
                                'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                              }
                              alt={item.product_name || item.name}
                              className="w-12 h-12 rounded-xl object-cover bg-[#F5F1E8] border border-[#E8E1D3]"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-[#12213E] truncate">
                                {item.product_name || item.name}
                              </p>
                              <p className="text-[#8F9AAA]">
                                {item.quantity} x Rp{' '}
                                {Number(item.price || 0).toLocaleString('id-ID')}
                              </p>
                            </div>
                          </div>

                          <span className="font-bold text-[#12213E] shrink-0">
                            Rp {lineTotal.toLocaleString('id-ID')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rincian Biaya */}
                <div className="bg-white p-4 rounded-xl border border-[#E8E1D3] space-y-2">
                  <div className="flex items-center justify-between text-[#2D3D59]">
                    <span>Subtotal Produk</span>
                    <span className="font-semibold text-[#12213E]">
                      Rp {itemsSubtotal.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#2D3D59]">
                    <span>Ongkos Kirim</span>
                    <span className="font-semibold text-[#12213E]">
                      {shippingCost === 0
                        ? 'Gratis'
                        : `Rp ${shippingCost.toLocaleString('id-ID')}`}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#F0EAE0] flex items-center justify-between text-sm font-extrabold text-[#12213E]">
                    <span>Total Bayar</span>
                    <span>Rp {orderTotal.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              {/* Footer Modal */}
              <div className="px-6 py-4 bg-white border-t border-[#E8E1D3] flex items-center justify-end gap-3">
                {(selectedOrderDetail.status === 'unpaid' ||
                  selectedOrderDetail.status === 'pending_payment') &&
                  onPayNow && (
                    <button
                      type="button"
                      onClick={() => {
                        const ord = selectedOrderDetail;
                        setSelectedOrderDetail(null);
                        onPayNow(ord);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-[#FAB800]" />
                      <span>Bayar Sekarang</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => setSelectedOrderDetail(null)}
                  className="px-5 py-2.5 rounded-xl border border-[#D0D5DD] text-xs font-bold text-[#12213E] hover:bg-[#F5F1E8] bg-white cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}