import { useState, useEffect } from 'react';
import api from '../utils/api';
import {
  User, Phone, MapPin, CheckCircle2, ArrowLeft,
  Truck, Save, ShieldCheck, AlertCircle, Loader2
} from 'lucide-react';
import {
  INDONESIAN_PROVINCES,
  calculateShipping,
  formatProfileAddress,
  toTitleCaseRegion,
} from '../utils/shippingUtils';

const WILAYAH_API = 'https://www.emsifa.com/api-wilayah-indonesia/api';

export default function UserProfile({ user, onProfileSaved, onBack }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    province: user?.province || '',
    city: user?.city || '',
    district: user?.district || '',
    village: user?.village || '',
    postal_code: user?.postal_code || '',
    address: user?.address || '',
  });

  // Daftar opsi dropdown bertingkat
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);

  // Indikator loading tiap tingkat wilayah & cadangan input manual
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingRegencies, setLoadingRegencies] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [useManualRegion, setUseManualRegion] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Muat profil pengguna sekaligus opsi dropdown berantai jika wilayah sebelumnya sudah tersimpan
  useEffect(() => {
    let active = true;

    const initProfileAndRegions = async () => {
      try {
        const [profRes, provData] = await Promise.all([
          api.get('/profile'),
          fetch(`${WILAYAH_API}/provinces.json`).then((r) => r.json()),
        ]);

        if (!active) return;

        const formattedProvs = (provData || []).map((item) => ({
          id: item.id,
          name: toTitleCaseRegion(item.name),
        }));
        setProvinces(formattedProvs);

        const p = profRes.data?.data || user || {};
        const initialForm = {
          name: p.name || '',
          phone: p.phone || '',
          province: p.province || '',
          city: p.city || '',
          district: p.district || '',
          village: p.village || '',
          postal_code: p.postal_code || '',
          address: p.address || '',
        };
        setForm(initialForm);

        // Otomatis muat Kab/Kota, Kecamatan, & Desa jika profil sudah punya data tersimpan
        const matchedProv = formattedProvs.find(
          (item) => item.name.toLowerCase() === initialForm.province.trim().toLowerCase()
        );
        if (matchedProv) {
          const regData = await fetch(`${WILAYAH_API}/regencies/${matchedProv.id}.json`).then((r) =>
            r.json()
          );
          if (!active) return;

          const formattedRegs = (regData || []).map((item) => ({
            id: item.id,
            name: toTitleCaseRegion(item.name),
          }));
          setRegencies(formattedRegs);

          const matchedReg = formattedRegs.find(
            (item) =>
              item.name.toLowerCase() === initialForm.city.trim().toLowerCase() ||
              item.name.toLowerCase().replace('kabupaten ', 'kab. ') ===
                initialForm.city.trim().toLowerCase()
          );
          if (matchedReg) {
            if (matchedReg.name !== initialForm.city) {
              setForm((prev) => ({ ...prev, city: matchedReg.name }));
            }

            const distData = await fetch(`${WILAYAH_API}/districts/${matchedReg.id}.json`).then(
              (r) => r.json()
            );
            if (!active) return;

            const formattedDists = (distData || []).map((item) => ({
              id: item.id,
              name: toTitleCaseRegion(item.name),
            }));
            setDistricts(formattedDists);

            const matchedDist = formattedDists.find(
              (item) => item.name.toLowerCase() === initialForm.district.trim().toLowerCase()
            );
            if (matchedDist) {
              const villData = await fetch(`${WILAYAH_API}/villages/${matchedDist.id}.json`).then(
                (r) => r.json()
              );
              if (!active) return;

              const formattedVills = (villData || []).map((item) => ({
                id: item.id,
                name: toTitleCaseRegion(item.name),
              }));
              setVillages(formattedVills);
            }
          }
        }
      } catch {
        if (active) setUseManualRegion(true);
      } finally {
        if (active) setLoadingProfile(false);
      }
    };

    initProfileAndRegions();
    return () => {
      active = false;
    };
  }, [user]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (feedback.text) setFeedback({ type: '', text: '' });
  };

  // 1. Saat Provinsi dipilih -> muat Kabupaten/Kota
  const handleProvinceSelect = async (selectedName) => {
    setForm((prev) => ({
      ...prev,
      province: selectedName,
      city: '',
      district: '',
      village: '',
    }));
    setRegencies([]);
    setDistricts([]);
    setVillages([]);
    if (feedback.text) setFeedback({ type: '', text: '' });

    const matched = provinces.find((p) => p.name === selectedName);
    if (!matched) return;

    setLoadingRegencies(true);
    try {
      const data = await fetch(`${WILAYAH_API}/regencies/${matched.id}.json`).then((r) =>
        r.json()
      );
      setRegencies(
        (data || []).map((item) => ({
          id: item.id,
          name: toTitleCaseRegion(item.name),
        }))
      );
    } catch {
      setUseManualRegion(true);
    } finally {
      setLoadingRegencies(false);
    }
  };

  // 2. Saat Kabupaten/Kota dipilih -> muat Kecamatan
  const handleCitySelect = async (selectedName) => {
    setForm((prev) => ({
      ...prev,
      city: selectedName,
      district: '',
      village: '',
    }));
    setDistricts([]);
    setVillages([]);
    if (feedback.text) setFeedback({ type: '', text: '' });

    const matched = regencies.find((r) => r.name === selectedName);
    if (!matched) return;

    setLoadingDistricts(true);
    try {
      const data = await fetch(`${WILAYAH_API}/districts/${matched.id}.json`).then((r) =>
        r.json()
      );
      setDistricts(
        (data || []).map((item) => ({
          id: item.id,
          name: toTitleCaseRegion(item.name),
        }))
      );
    } catch {
      setUseManualRegion(true);
    } finally {
      setLoadingDistricts(false);
    }
  };

  // 3. Saat Kecamatan dipilih -> muat Desa/Kelurahan
  const handleDistrictSelect = async (selectedName) => {
    setForm((prev) => ({
      ...prev,
      district: selectedName,
      village: '',
    }));
    setVillages([]);
    if (feedback.text) setFeedback({ type: '', text: '' });

    const matched = districts.find((d) => d.name === selectedName);
    if (!matched) return;

    setLoadingVillages(true);
    try {
      const data = await fetch(`${WILAYAH_API}/villages/${matched.id}.json`).then((r) =>
        r.json()
      );
      setVillages(
        (data || []).map((item) => ({
          id: item.id,
          name: toTitleCaseRegion(item.name),
        }))
      );
    } catch {
      setUseManualRegion(true);
    } finally {
      setLoadingVillages(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await api.put('/profile', form);
      if (res.data?.success) {
        setFeedback({
          type: 'success',
          text: res.data.message || 'Profil dan alamat berhasil disimpan!',
        });
        if (onProfileSaved && res.data.data) {
          onProfileSaved(res.data.data);
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menyimpan perubahan profil.',
      });
    } finally {
      setSaving(false);
    }
  };

  // Hitung kelengkapan profil (7 komponen)
  const filledFields = [
    form.name,
    form.phone,
    form.province,
    form.city,
    form.district,
    form.village,
    form.address,
  ].filter((v) => String(v || '').trim().length > 0).length;
  const completionPercent = Math.round((filledFields / 7) * 100);

  const shippingPreview = calculateShipping({
    province: form.province,
    city: form.city,
    subtotal: 0,
    courier: 'reguler',
  });

  const userInitial = (form.name || user?.name || 'U').charAt(0).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Navigasi */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#12213E]">Profil & Alamat Pengiriman</h1>
          <p className="text-xs text-[#8F9AAA] mt-0.5">
            Pilih wilayah bertingkat otomatis agar alamat pengiriman dan ongkir terhitung presisi.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E8E1D3] hover:border-[#C9AB6D] text-xs font-semibold text-[#12213E] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali Belanja</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: RINGKASAN AKUN & PREVIEW ONGKIR */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#12213E] text-[#FAB800] font-extrabold text-xl flex items-center justify-center shrink-0">
                {userInitial}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#12213E] truncate">
                  {form.name || user?.name}
                </h2>
                <p className="text-xs text-[#8F9AAA] truncate">{user?.email}</p>
                <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-[#FFF9CC] text-[#12213E] text-[10px] font-bold uppercase">
                  <ShieldCheck className="w-3 h-3 text-[#FAB800]" />
                  {user?.role === 'admin_master'
                    ? 'Admin Master'
                    : user?.role === 'admin'
                    ? 'Admin BUMDes'
                    : 'Akun Pembeli'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#F5F1E8] space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-[#53647C]">Kelengkapan Alamat</span>
                <span className="font-bold text-[#12213E]">{completionPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F5F1E8] overflow-hidden">
                <div
                  style={{ width: `${completionPercent}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    completionPercent === 100 ? 'bg-[#12B76A]' : 'bg-[#FAB800]'
                  }`}
                />
              </div>
              <p className="text-[11px] text-[#8F9AAA]">
                {completionPercent === 100
                  ? 'Alamat utama lengkap dan siap dipakai untuk checkout cepat.'
                  : 'Lengkapi pilihan Provinsi, Kabupaten/Kota, Kecamatan, Desa, dan detail alamat.'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#12213E] text-white p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-[#FAB800] text-xs font-bold uppercase tracking-wider">
              <Truck className="w-4 h-4" />
              <span>Estimasi Ongkir Otomatis</span>
            </div>

            {shippingPreview.hasDestination ? (
              <div className="space-y-2 text-xs">
                <p className="text-[#D0D5DD] leading-relaxed">
                  Tujuan: <strong className="text-white">{formatProfileAddress(form)}</strong>
                </p>
                <div className="p-3 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-[#DFCAA0]">{shippingPreview.zoneLabel}</p>
                    <p className="text-[11px] text-white/75">
                      Estimasi tiba {shippingPreview.estimatedDays}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[#FAB800]">
                    Rp {shippingPreview.baseCost.toLocaleString('id-ID')}
                  </span>
                </div>
                <p className="text-[11px] text-[#DFCAA0]">
                  *Gratis Ongkir otomatis untuk tujuan Pulau Jawa dengan belanja minimal Rp 150.000.
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#D0D5DD] leading-relaxed">
                Pilih <strong>Provinsi</strong> dan <strong>Kabupaten/Kota</strong> di formulir samping untuk melihat tarif pengiriman otomatis.
              </p>
            )}
          </div>
        </div>

        {/* KOLOM KANAN: FORM BIODATA & WILAYAH BERTINGKAT */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E8E1D3] p-6 sm:p-7 shadow-2xs">
          {loadingProfile ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#8F9AAA]">
              <Loader2 className="w-4 h-4 animate-spin text-[#FAB800]" />
              <span>Memuat data profil & daftar wilayah...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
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

              {/* Bagian 1: Informasi Kontak */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#12213E] flex items-center gap-2 border-b border-[#F5F1E8] pb-2">
                  <User className="w-4 h-4 text-[#FAB800]" />
                  <span>Informasi Kontak Penerima</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                      Nama Lengkap Penerima *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                      Nomor Telepon / WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-[#8F9AAA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => handleFieldChange('phone', e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bagian 2: Alamat Pengiriman Utama (Dropdown Bertingkat) */}
              <div className="space-y-4 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5F1E8] pb-2">
                  <h3 className="text-sm font-bold text-[#12213E] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#FAB800]" />
                    <span>Alamat Pengiriman Utama</span>
                  </h3>

                  <button
                    type="button"
                    onClick={() => setUseManualRegion((prev) => !prev)}
                    className="text-[11px] font-medium text-[#2D3D59] hover:text-[#12213E] underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    {useManualRegion ? 'Gunakan Pilihan Otomatis' : 'Ketik Wilayah Manual'}
                  </button>
                </div>

                {!useManualRegion ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* 1. Provinsi */}
                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        1. Provinsi *
                      </label>
                      <select
                        required
                        value={form.province}
                        onChange={(e) => handleProvinceSelect(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      >
                        <option value="">-- Pilih Provinsi --</option>
                        {(provinces.length > 0
                          ? provinces
                          : INDONESIAN_PROVINCES.map((name, i) => ({ id: i, name }))
                        ).map((prov) => (
                          <option key={prov.id} value={prov.name}>
                            {prov.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 2. Kabupaten / Kota */}
                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        2. Kabupaten / Kota *
                      </label>
                      <select
                        required
                        disabled={!form.province || loadingRegencies}
                        value={form.city}
                        onChange={(e) => handleCitySelect(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] disabled:bg-[#F5F1E8] disabled:text-[#8F9AAA] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      >
                        <option value="">
                          {!form.province
                            ? '-- Pilih Provinsi Dulu --'
                            : loadingRegencies
                            ? 'Memuat Kabupaten/Kota...'
                            : '-- Pilih Kabupaten / Kota --'}
                        </option>
                        {regencies.map((reg) => (
                          <option key={reg.id} value={reg.name}>
                            {reg.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 3. Kecamatan */}
                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        3. Kecamatan *
                      </label>
                      <select
                        required
                        disabled={!form.city || loadingDistricts}
                        value={form.district}
                        onChange={(e) => handleDistrictSelect(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] disabled:bg-[#F5F1E8] disabled:text-[#8F9AAA] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      >
                        <option value="">
                          {!form.city
                            ? '-- Pilih Kab/Kota Dulu --'
                            : loadingDistricts
                            ? 'Memuat Kecamatan...'
                            : '-- Pilih Kecamatan --'}
                        </option>
                        {districts.map((dist) => (
                          <option key={dist.id} value={dist.name}>
                            {dist.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 4. Desa / Kelurahan */}
                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        4. Desa / Kelurahan *
                      </label>
                      <select
                        required
                        disabled={!form.district || loadingVillages}
                        value={form.village}
                        onChange={(e) => handleFieldChange('village', e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] disabled:bg-[#F5F1E8] disabled:text-[#8F9AAA] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      >
                        <option value="">
                          {!form.district
                            ? '-- Pilih Kecamatan Dulu --'
                            : loadingVillages
                            ? 'Memuat Desa/Kelurahan...'
                            : '-- Pilih Desa / Kelurahan --'}
                        </option>
                        {villages.map((vill) => (
                          <option key={vill.id} value={vill.name}>
                            {vill.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  /* Mode Input Manual Cadangan (Jika Offline) */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        Provinsi *
                      </label>
                      <select
                        required
                        value={form.province}
                        onChange={(e) => handleFieldChange('province', e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      >
                        <option value="">-- Pilih Provinsi --</option>
                        {INDONESIAN_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        Kabupaten / Kota *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.city}
                        onChange={(e) => handleFieldChange('city', e.target.value)}
                        placeholder="Contoh: Kabupaten Sidoarjo"
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        Kecamatan *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.district}
                        onChange={(e) => handleFieldChange('district', e.target.value)}
                        placeholder="Contoh: Prambon"
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                        Desa / Kelurahan *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.village}
                        onChange={(e) => handleFieldChange('village', e.target.value)}
                        placeholder="Contoh: Jatikalang"
                        className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                      />
                    </div>
                  </div>
                )}

                {/* 5. Kode Pos & 6. Detail Alamat */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                      5. Kode Pos
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={form.postal_code}
                      onChange={(e) => handleFieldChange('postal_code', e.target.value)}
                      placeholder="Contoh: 61264"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#2D3D59] mb-1.5">
                      6. Detail Alamat (Dusun / Nama Jalan, RT/RW, Nomor Rumah) *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => handleFieldChange('address', e.target.value)}
                      placeholder="Contoh: Dsn. Jati Dukuh, RT 02 / RW 01, No. 15"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs text-[#12213E] focus:outline-none focus:border-[#2D3D59]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer border-0"
                >
                  <Save className="w-4 h-4 text-[#FAB800]" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Profil & Alamat'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}