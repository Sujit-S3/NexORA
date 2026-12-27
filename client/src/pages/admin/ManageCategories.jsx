import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Folder, X, Check } from 'lucide-react';
import Spinner from '@components/common/Spinner';
import api from '@services/api';

const ManageCategories = () => {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data || res.data);
    } catch {
      alert('Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchCategories(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', description: '' });
    setShowForm(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat._id);
    setForm({ name: cat.name, description: cat.description || '' });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return alert('Category name is required');
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, form);
      } else {
        await api.post('/categories', form);
      }
      setShowForm(false);
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category? Products in this category may be affected.')) return;
    try {
      await api.delete(`/categories/${id}`);
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete category');
    }
  };

  if (isLoading) return <div className="min-h-screen flex justify-center items-center"><Spinner size="lg" /></div>;

  return (
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
          <h1 className="text-3xl font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] tracking-tight font-playfair">
            Categories
          </h1>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#500908] to-[#AC8870] text-white text-sm font-medium shadow-lg hover:shadow-[0_4px_20px_rgba(172,136,112,0.4)] transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>

        {/* Create / Edit Form */}
        {showForm && (
          <div className="glass-panel rounded-[24px] p-6 mb-8 border border-[#AC8870]/30">
            <h2 className="text-lg font-bold text-[#0E0605] dark:text-[#FCF3E6] mb-4">
              {editingId ? 'Edit Category' : 'New Category'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C5B5A] uppercase tracking-widest mb-1">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/50 dark:bg-[#17100D]/60 border border-[#DDBFA5]/60 dark:border-[rgba(172,136,112,0.15)] text-[#0E0605] dark:text-[#FCF3E6] rounded-[20px] focus:outline-none focus:ring-2 focus:ring-[#AC8870]/50 transition-all motion-reduce:transition-none"
                  placeholder="e.g. Watches"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C5B5A] uppercase tracking-widest mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-4 py-2 bg-white/50 dark:bg-[#17100D]/60 border border-[#DDBFA5]/60 dark:border-[rgba(172,136,112,0.15)] text-[#0E0605] dark:text-[#FCF3E6] rounded-[20px] focus:outline-none focus:ring-2 focus:ring-[#AC8870]/50 transition-all motion-reduce:transition-none"
                  placeholder="Short description..."
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#500908] to-[#AC8870] text-white text-sm font-medium disabled:opacity-50 transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
              >
                {saving ? <Spinner size="sm" /> : <Check className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#DDBFA5]/60 dark:border-white/10 text-[#5C5B5A] dark:text-[#DDBFA5] text-sm font-medium hover:bg-[#500908]/5 dark:hover:bg-white/5 transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
              >
                <X className="w-4 h-4" /> Cancel
              </button>
            </div>
          </div>
        )}

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map(cat => (
            <div key={cat._id} className="glass-panel rounded-[24px] p-5 flex items-center justify-between group hover:border-[#AC8870]/30 transition-all border border-transparent motion-reduce:transition-none">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-[20px] bg-[#DDBFA5]/10 flex items-center justify-center">
                  <Folder className="w-5 h-5 text-[#500908]" />
                </div>
                <div>
                  <p className="font-semibold text-[#0E0605] dark:text-[#FCF3E6]">{cat.name}</p>
                  <p className="text-xs text-[#5C5B5A] dark:text-[#DDBFA5] mt-0.5">{cat.description || 'No description'}</p>
                </div>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity motion-reduce:transition-none">
                <button
                  onClick={() => openEdit(cat)}
                  className="p-2 rounded-2xl hover:bg-[#DDBFA5]/10 text-[#500908] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(cat._id)}
                  className="p-2 rounded-2xl hover:bg-red-500/10 text-red-400 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {categories.length === 0 && (
            <div className="col-span-3 glass-panel rounded-[24px] p-12 text-center text-[#5C5B5A]">
              No categories found. Create your first category.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageCategories;
