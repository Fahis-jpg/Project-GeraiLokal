import { useState } from 'react';
import api from '../utils/api';
import {
  Tag, Plus, Save, Pencil, Trash2, CheckCircle2, AlertCircle
} from 'lucide-react';

export default function KategoriView({
  categories = [],
  products = [],
  onRefreshData,
}) {
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const showNotice = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 3200);
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCategoryForm({ name: '', description: '' });
  };

  const handleEditClick = (cat) => {
    setEditingCategoryId(cat.id);
    setCategoryForm({
      name: cat.name || '',
      description: cat.description || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    setSubmitting(true);

    try {
      if (editingCategoryId) {
        await api.put(`/categories/${editingCategoryId}`, categoryForm);
        showNotice('success', 'Kategori berhasil diperbarui.');
      } else {
        await api.post('/categories', categoryForm);
        showNotice('success', 'Kategori baru berhasil ditambahkan.');
      }

      resetCategoryForm();
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Gagal menyimpan kategori.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (catId, catName) => {
    if (!window.confirm(`Hapus kategori "${catName}"?`)) return;
    try {
      await api.delete(`/categories/${catId}`);
      showNotice('success', 'Kategori berhasil dihapus.');
      if (editingCategoryId === catId) resetCategoryForm();
      if (onRefreshData) await onRefreshData();
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Gagal menghapus kategori.');
    }
  };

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
        {/* KOLOM KIRI: FORM TAMBAH / EDIT KATEGORI */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#12213E] flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#FAB800]" />
              <span>{editingCategoryId ? 'Edit Kategori' : 'Tambah Kategori Baru'}</span>
            </h2>

            {editingCategoryId && (
              <button
                type="button"
                onClick={resetCategoryForm}
                className="text-xs font-semibold text-[#D92D20] underline cursor-pointer bg-transparent border-0 p-0"
              >
                Batal Edit
              </button>
            )}
          </div>

          <form onSubmit={handleCategorySubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                Nama Kategori
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Kerajinan Bambu"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D3D59] mb-1">
                Deskripsi Singkat
              </label>
              <input
                type="text"
                placeholder="Keterangan kategori..."
                value={categoryForm.description}
                onChange={(e) =>
                  setCategoryForm({ ...categoryForm, description: e.target.value })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-[#FFFDF8] text-xs focus:outline-none focus:border-[#2D3D59]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#12213E] hover:bg-[#2D3D59] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer border-0"
            >
              {editingCategoryId ? (
                <>
                  <Save className="w-4 h-4 text-[#FAB800]" />
                  <span>{submitting ? 'Menyimpan...' : 'Simpan Perubahan Kategori'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-[#FAB800]" />
                  <span>{submitting ? 'Menyimpan...' : 'Simpan Kategori'}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* KOLOM KANAN: DAFTAR KATEGORI TERDAFTAR */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E1D3] p-6 shadow-2xs space-y-3">
          <h2 className="text-base font-bold text-[#12213E]">
            Daftar Kategori Produk ({categories.length})
          </h2>

          {categories.length === 0 ? (
            <p className="text-xs text-[#8F9AAA] py-6 text-center">
              Belum ada kategori tersimpan.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((cat) => {
                const count = products.filter(
                  (p) => String(p.category_id) === String(cat.id)
                ).length;
                const isEditing = editingCategoryId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border transition ${
                      isEditing
                        ? 'border-[#FAB800] bg-[#FFFDF2]'
                        : 'border-[#E8E1D3] bg-[#FFFDF8]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#12213E] truncate">{cat.name}</p>
                      <p className="text-[11px] text-[#8F9AAA] truncate">
                        {cat.description ? `${cat.description} • ` : ''}
                        {count} produk
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditClick(cat)}
                        title="Ubah Kategori"
                        className="p-1.5 rounded-lg hover:bg-[#F5F1E8] text-[#2D3D59] cursor-pointer bg-transparent border-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id, cat.name)}
                        title="Hapus Kategori"
                        className="p-1.5 rounded-lg hover:bg-[#FFF2F1] text-[#D92D20] cursor-pointer bg-transparent border-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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