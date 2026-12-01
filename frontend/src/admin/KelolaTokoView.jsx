import { useState } from 'react';
import api from '../utils/api';
import {
  Pencil, Trash2, Search, ImagePlus, X,
  Star, CheckCircle2, AlertCircle
} from 'lucide-react';
import { processImageFile, normalizeProductImages } from '../utils/imageHelper';

export default function KelolaTokoView({
  products = [],
  categories = [],
  onRefreshData,
}) {
  const [editingProductId, setEditingProductId] = useState(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 3500);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setName('');
    setCategoryId('');
    setPrice('');
    setStock('');
    setDescription('');
    setImages([]);
  };

  const handleSelectFiles = async (e) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const remainingSlots = 4 - images.length;
    if (remainingSlots <= 0) {
      showNotice('error', 'Maksimal 4 foto per produk sudah tercapai.');
      return;
    }

    try {
      const processed = await Promise.all(
        fileList.slice(0, remainingSlots).map((file) => processImageFile(file, 900, 0.82))
      );
      setImages((prev) => [...prev, ...processed].slice(0, 4));
    } catch (err) {
      showNotice('error', err.message || 'Gagal membaca file gambar.');
    }
  };

  const handleReplaceSlotFile = async (slotIndex, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const processed = await processImageFile(file, 900, 0.82);
      setImages((prev) => {
        const next = [...prev];
        next[slotIndex] = processed;
        return next.slice(0, 4);
      });
    } catch (err) {
      showNotice('error', err.message || 'Gagal mengganti foto.');
    }
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSetPrimaryImage = (index) => {
    if (index === 0) return;
    setImages((prev) => {
      const selected = prev[index];
      const others = prev.filter((_, idx) => idx !== index);
      return [selected, ...others];
    });
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) {
      showNotice('error', 'Unggah minimal 1 file foto produk.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category_id: categoryId ? Number(categoryId) : null,
        price: Number(price),
        stock: Number(stock),
        description: description.trim(),
        image_url: images[0],
        images,
      };

      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, payload);
        showNotice('success', 'Produk berhasil diperbarui.');
      } else {
        await api.post('/products', payload);
        showNotice('success', 'Produk baru berhasil ditambahkan ke katalog.');
      }

      resetProductForm();
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Gagal menyimpan produk.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditProductClick = (product) => {
    setEditingProductId(product.id);
    setName(product.name || '');
    setCategoryId(product.category_id ? String(product.category_id) : '');
    setPrice(String(product.price || ''));
    setStock(String(product.stock ?? ''));
    setDescription(product.description || '');
    setImages(normalizeProductImages(product));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProduct = async (productId, productName) => {
    if (!window.confirm(`Hapus produk "${productName}" dari katalog?`)) return;
    try {
      await api.delete(`/products/${productId}`);
      showNotice('success', 'Produk berhasil dihapus.');
      if (editingProductId === productId) resetProductForm();
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Gagal menghapus produk.');
    }
  };

  const filteredProducts = products.filter((p) =>
    p.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: FORM TAMBAH / EDIT PRODUK */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#12213E]">
              {editingProductId ? 'Edit Produk UMKM' : 'Tambah Produk Baru'}
            </h2>
            {editingProductId && (
              <button
                type="button"
                onClick={resetProductForm}
                className="text-xs font-semibold text-[#D92D20] underline cursor-pointer bg-transparent border-0 p-0"
              >
                Batal Edit
              </button>
            )}
          </div>

          <form onSubmit={handleProductSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                Nama Produk
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Outer Tenun Ikat Kirana"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D3D59] mb-1">Kategori</label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
              >
                <option value="">Pilih Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                  Harga (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="125000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2D3D59] mb-1">Stok</label>
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="10"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
                />
              </div>
            </div>

            {/* Upload File Foto Produk (Maksimal 4 Foto) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#2D3D59]">
                  Foto Produk ({images.length}/4 Foto)
                </label>
                <span className="text-[10px] text-[#8F9AAA]">File JPG/PNG/WEBP</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const imgSrc = images[slotIdx];
                  return (
                    <div
                      key={slotIdx}
                      className={`relative aspect-square rounded-xl border border-dashed overflow-hidden flex flex-col items-center justify-center ${
                        imgSrc
                          ? 'border-[#12213E]/30 bg-[#F5F1E8]'
                          : 'border-[#D0D5DD] bg-[#FFFDF8] hover:border-[#12213E]'
                      }`}
                    >
                      {imgSrc ? (
                        <>
                          <img
                            src={imgSrc}
                            alt={`Foto ${slotIdx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {slotIdx === 0 ? (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#12213E] text-[#FAB800] text-[8px] font-bold">
                              Utama
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(slotIdx)}
                              title="Jadikan Foto Utama"
                              className="absolute bottom-1 left-1 p-1 rounded bg-white/90 text-[#12213E] cursor-pointer border-0"
                            >
                              <Star className="w-2.5 h-2.5 text-[#FAB800]" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveImage(slotIdx)}
                            aria-label="Hapus foto"
                            className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#D92D20] text-white flex items-center justify-center cursor-pointer border-0"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>

                          <label
                            title="Ganti file foto"
                            className="absolute inset-x-0 top-0 h-5 bg-black/35 opacity-0 hover:opacity-100 text-white text-[8px] flex items-center justify-center cursor-pointer transition"
                          >
                            Ganti
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleReplaceSlotFile(slotIdx, e)}
                              className="hidden"
                            />
                          </label>
                        </>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center p-1 text-center cursor-pointer text-[#8F9AAA] hover:text-[#12213E]">
                          <ImagePlus className="w-4 h-4 mb-0.5 text-[#2D3D59]" />
                          <span className="text-[9px] font-semibold">+{slotIdx + 1}</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleSelectFiles}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                Deskripsi Produk
              </label>
              <textarea
                rows={3}
                placeholder="Deskripsi detail produk UMKM desa..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer border-0"
            >
              {submitting
                ? 'Menyimpan...'
                : editingProductId
                ? 'Simpan Perubahan Produk'
                : 'Tambah Produk ke Katalog'}
            </button>
          </form>
        </div>

        {/* KOLOM KANAN: DAFTAR PRODUK BUMDES */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#12213E]">
              Daftar Produk BUMDes ({filteredProducts.length})
            </h2>

            <div className="relative w-full sm:w-56">
              <input
                type="text"
                placeholder="Cari nama produk..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-8.5 pl-8 pr-3 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
              />
              <Search className="w-3.5 h-3.5 text-[#8F9AAA] absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <p className="text-xs text-[#8F9AAA] py-8 text-center">
              Belum ada produk di katalog BUMDes.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((prod) => {
                const prodImgs = normalizeProductImages(prod);
                return (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between gap-3.5 p-3.5 rounded-xl border border-[#E8E1D3] bg-[#FFFDF8]/60 hover:bg-white transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-[#F5F1E8] shrink-0">
                        <img
                          src={
                            prodImgs[0] ||
                            'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
                          }
                          alt={prod.name}
                          className="w-full h-full object-cover"
                        />
                        {prodImgs.length > 1 && (
                          <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#12213E]/85 text-white text-[9px] font-bold">
                            {prodImgs.length} foto
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#12213E] truncate">{prod.name}</p>
                        <p className="text-xs text-[#8F9AAA] mt-0.5">
                          {prod.category_name || 'Umum'} • Rp{' '}
                          {Number(prod.price).toLocaleString('id-ID')} •{' '}
                          <span
                            className={
                              Number(prod.stock) <= 5
                                ? 'text-[#D97706] font-semibold'
                                : 'text-[#53647C]'
                            }
                          >
                            Stok: {prod.stock}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditProductClick(prod)}
                        title="Edit Produk"
                        className="p-2 rounded-lg hover:bg-[#F5F1E8] text-[#2D3D59] cursor-pointer bg-transparent border-0"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id, prod.name)}
                        title="Hapus Produk"
                        className="p-2 rounded-lg hover:bg-[#FFF2F1] text-[#D92D20] cursor-pointer bg-transparent border-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}