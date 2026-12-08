import { useState } from 'react';
import api from '../utils/api';
import {
  Building2, QrCode, Landmark, Upload, Trash2,
  Save, CheckCircle2, AlertCircle
} from 'lucide-react';
import { processImageFile } from '../utils/imageHelper';
import {  BankLogoBadge } from '../utils/bankLogoHelper';

export default function ProfilBumdesView({
  bumdesProfile = null,
  onRefreshData,
}) {
  const [shopName, setShopName] = useState(bumdesProfile?.shop_name || '');
  const [villageName, setVillageName] = useState(bumdesProfile?.village_name || '');
  const [phone, setPhone] = useState(bumdesProfile?.phone || '');
  const [address, setAddress] = useState(bumdesProfile?.address || '');
  const [description, setDescription] = useState(bumdesProfile?.description || '');

  const [qrisImageUrl, setQrisImageUrl] = useState(bumdesProfile?.qris_image_url || '');
  const [bankName, setBankName] = useState(bumdesProfile?.bank_name || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    bumdesProfile?.bank_account_number || ''
  );
  const [bankAccountHolder, setBankAccountHolder] = useState(
    bumdesProfile?.bank_account_holder || ''
  );

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleUploadQris = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    try {
      const processed = await processImageFile(file, 700, 0.9);
      setQrisImageUrl(processed);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat file gambar QRIS.');
    }
  };

  const BANK_OPTIONS = [
    { value: 'Bank Jatim', label: 'Bank Jatim (BPD Jawa Timur)' },
    { value: 'BRI', label: 'Bank Rakyat Indonesia (BRI)' },
    { value: 'BCA', label: 'Bank Central Asia (BCA)' },
    { value: 'Mandiri', label: 'Bank Mandiri' },
    { value: 'BNI', label: 'Bank Negara Indonesia (BNI)' },
    { value: 'BSI', label: 'Bank Syariah Indonesia (BSI)' },
 ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    const payload = {
      shop_name: shopName.trim(),
      village_name: villageName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      description: description.trim(),
      qris_image_url: qrisImageUrl,
      bank_name: bankName.trim(),
      bank_account_number: bankAccountNumber.trim(),
      bank_account_holder: bankAccountHolder.trim(),
    };

    try {
      await api
        .put('/bumdes', payload)
        .catch(() => api.put('/bumdes/profile', payload));
      setSuccessMsg('Profil BUMDes dan informasi pembayaran toko berhasil disimpan.');
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Gagal menyimpan profil BUMDes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6">
      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#ECFDF3] border border-[#12B76A]/30 text-[#12B76A] text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#FFF2F1] border border-[#D92D20]/30 text-[#D92D20] text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* DUA KARTU SEJAJAR SAMA TINGGI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* KOLOM KIRI: IDENTITAS TOKO & DESA */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#F5F1E8] pb-3.5">
              <Building2 className="w-4 h-4 text-[#FAB800]" />
              <h2 className="text-base font-bold text-[#12213E]">Identitas Gerai & Desa</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                  Nama Gerai / Toko BUMDes *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: GeraiLokal BUMDes Keret"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                  Nama Desa / Wilayah *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Desa Keret, Kec. Krembung"
                  value={villageName}
                  onChange={(e) => setVillageName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                  Nomor Telepon / WhatsApp Layanan
                </label>
                <input
                  type="tel"
                  placeholder="081234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                  Alamat Lengkap Gerai BUMDes
                </label>
                <input
                  type="text"
                  placeholder="Jl. Raya Desa Keret No. 1, Sidoarjo"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
                />
              </div>
            </div>

            <div className="flex-1 flex flex-col">
              <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                Deskripsi Singkat BUMDes
              </label>
              <textarea
                rows={6}
                placeholder="Ceritakan produk unggulan warga desa dan misi pemberdayaan BUMDes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full flex-1 min-h-[140px] p-3.5 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
              />
            </div>
          </div>
        </div>

        {/* KOLOM KANAN: INFORMASI PEMBAYARAN TOKO (QRIS & REKENING) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#F5F1E8] pb-3.5">
              <QrCode className="w-4 h-4 text-[#FAB800]" />
              <h2 className="text-base font-bold text-[#12213E]">Metode Pembayaran Toko</h2>
            </div>

            {/* Upload File Foto QRIS */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#2D3D59]">
                Foto Kode QRIS BUMDes
              </label>

              {qrisImageUrl ? (
                <div className="p-3.5 rounded-xl border border-[#E8E1D3] bg-[#FFFDF8] flex flex-col items-center space-y-2.5">
                  <img
                    src={qrisImageUrl}
                    alt="QRIS BUMDes"
                    className="w-36 h-36 object-contain rounded-lg border border-[#E8E1D3] bg-white p-1.5"
                  />
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12213E] hover:bg-[#2D3D59] text-white text-[11px] font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Ganti QRIS</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadQris}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setQrisImageUrl('')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFF2F1] text-[#D92D20] text-[11px] font-semibold cursor-pointer border-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ) : (
                <label className="py-5 px-4 rounded-xl border-2 border-dashed border-[#D0D5DD] hover:border-[#12213E] bg-[#FFFDF8] flex flex-col items-center text-center cursor-pointer transition">
                  <QrCode className="w-7 h-7 text-[#2D3D59] mb-1.5" />
                  <span className="text-xs font-bold text-[#12213E]">
                    Unggah File Gambar QRIS
                  </span>
                  <span className="text-[11px] text-[#8F9AAA] mt-0.5">
                    Pilih foto/screenshot QRIS resmi toko (JPG/PNG)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadQris}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Informasi Rekening Bank */}
            <div className="space-y-3 pt-2 border-t border-[#F5F1E8]">
              <p className="text-xs font-bold text-[#12213E] flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-[#FAB800]" />
                <span>Rekening Transfer Bank</span>
              </p>

                <div>
                    <label className="block text-xs font-bold text-[#12213E] mb-1.5">
                        Pilih Bank Rekening BUMDes
                    </label>
                    <div className="flex items-center gap-3">
                        <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="flex-1 h-10 px-3.5 rounded-xl border border-[#D0D5DD] text-xs bg-white text-[#12213E]"
                        >
                        {BANK_OPTIONS.map((b) => (
                            <option key={b.value} value={b.value}>
                            {b.label}
                            </option>
                        ))}
                        </select>
                        <div className="h-10 px-4 rounded-xl border border-[#E8E1D3] bg-[#FFFDF8] flex items-center justify-center shrink-0">
                        <BankLogoBadge bankName={bankName} size="sm" />
                        </div>
                    </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                    Nomor Rekening
                  </label>
                  <input
                    type="text"
                    placeholder="026301004821539"
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs font-mono bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
                  />
                </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2D3D59] mb-1">
                  Atas Nama Pemilik Rekening
                </label>
                <input
                  type="text"
                  placeholder="Contoh: BUMDes Keret - GeraiLokal"
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#D0D5DD] text-xs bg-[#FFFDF8] focus:outline-none focus:border-[#12213E]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BARIS TOMBOL SIMPAN SEJAJAR KANAN */}
      <div className="bg-white rounded-2xl border border-[#E8E1D3] px-6 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-[#8F9AAA]">
          Perubahan profil gerai, kode QRIS, dan rekening tujuan akan langsung tampil di halaman pembeli.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer border-0"
        >
          <Save className="w-4 h-4 text-[#FAB800]" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan BUMDes'}</span>
        </button>
      </div>
    </form>
  );
}