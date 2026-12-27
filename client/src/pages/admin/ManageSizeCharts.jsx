import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, Maximize, X } from 'lucide-react';
import Spinner from '@components/common/Spinner';
import api from '@services/api';
import { categoryService } from '@services/categoryService';

const MEASUREMENT_TYPES = ['clothing', 'bottoms', 'footwear', 'rings', 'belts', 'headwear', 'watches', 'jewelry'];

const emptyForm = {
  name: '',
  category: '',
  brand: '',
  measurementType: 'clothing',
  columnsText: 'Size, Chest, Length',
  rowsText: 'M: Chest=38, Length=29',
  isDefault: false,
};

// Rows are edited as one line per size: "M: Chest=38, Length=29"
const parseRows = (text) => text
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line) => {
    const [labelPart, ...rest] = line.split(':');
    const measurements = {};
    rest.join(':').split(',').forEach((pair) => {
      const [key, value] = pair.split('=').map((s) => s?.trim());
      if (key && value) measurements[key] = value;
    });
    return { label: labelPart.trim(), measurements };
  });

const formatRows = (rows = []) => rows
  .map((row) => {
    const measurements = row.measurements instanceof Map
      ? Object.fromEntries(row.measurements)
      : (row.measurements || {});
    const pairs = Object.entries(measurements).map(([k, v]) => `${k}=${v}`).join(', ');
    return pairs ? `${row.label}: ${pairs}` : row.label;
  })
  .join('\n');

export default function ManageSizeCharts() {
  const [loading, setLoading] = useState(true);
  const [charts, setCharts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchCharts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/size-charts');
      setCharts(data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load size charts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCharts();
    categoryService.getAll()
      .then((res) => setCategories(res.data.data || []))
      .catch(() => setCategories([]));
  }, [fetchCharts]);

  const openCreate = () => {
    setForm({ ...emptyForm, category: categories[0]?._id || '' });
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (chart) => {
    setForm({
      name: chart.name || '',
      category: chart.category?._id || chart.category || '',
      brand: chart.brand || '',
      measurementType: chart.measurementType || 'clothing',
      columnsText: (chart.columns || []).join(', '),
      rowsText: formatRows(chart.rows),
      isDefault: Boolean(chart.isDefault),
    });
    setEditingId(chart._id);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      category: form.category,
      brand: form.brand.trim(),
      measurementType: form.measurementType,
      columns: form.columnsText.split(',').map((c) => c.trim()).filter(Boolean),
      rows: parseRows(form.rowsText),
      isDefault: form.isDefault,
    };
    try {
      if (editingId) await api.put(`/size-charts/${editingId}`, payload);
      else await api.post('/size-charts', payload);
      setShowForm(false);
      await fetchCharts();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save size chart');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (chart) => {
    if (!window.confirm(`Delete size chart "${chart.name}"?`)) return;
    setError('');
    try {
      await api.delete(`/size-charts/${chart._id}`);
      await fetchCharts();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete size chart');
    }
  };

  const visible = charts.filter((chart) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [chart.name, chart.brand, chart.category?.name, chart.measurementType]
      .some((value) => String(value || '').toLowerCase().includes(q));
  });

  const inputCls = 'w-full px-3 py-2 bg-white dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10 rounded-2xl text-sm text-[#0E0605] dark:text-white focus:outline-none focus:ring-1 focus:ring-[#AC8870]';

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center"><Spinner size="lg" /></div>;
  }

  return (
    <div className="p-8 pb-32 animate-fade-in motion-reduce:animate-none">
      <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-playfair font-bold tracking-tight text-[#0E0605] dark:text-white flex items-center gap-3">
            <Maximize className="text-[#500908]" size={32} />
            Size Charts
          </h1>
          <p className="text-sm text-[#5C5B5A] mt-1">Manage global sizing rules and category templates</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold tracking-widest uppercase bg-gradient-to-r from-[#500908] to-[#AC8870] text-white hover:shadow-[0_4px_20px_rgba(172,136,112,0.4)] transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
          <Plus size={16} /> New Size Chart
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
          <button onClick={fetchCharts} className="ml-3 font-bold underline min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">Retry</button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="mb-8 rounded-[24px] border border-[#DDBFA5]/60 dark:border-white/10 bg-white dark:bg-[#17100D] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 flex items-center justify-between">
            <h2 className="font-bold text-[#0E0605] dark:text-white">{editingId ? 'Edit Size Chart' : 'New Size Chart'}</h2>
            <button type="button" aria-label="Close form" onClick={() => setShowForm(false)} className="text-[#5C5B5A] hover:text-[#0E0605] dark:hover:text-white min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]"><X size={18} /></button>
          </div>
          <label className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5]">Name
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Mens Shirts - Standard" />
          </label>
          <label className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5]">Category
            <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
              <option value="">Select category</option>
              {categories.map((cat) => <option key={cat._id} value={cat._id}>{cat.name}</option>)}
            </select>
          </label>
          <label className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5]">Brand (blank = global)
            <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className={inputCls} placeholder="Global" />
          </label>
          <label className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5]">Measurement type
            <select value={form.measurementType} onChange={(e) => setForm({ ...form, measurementType: e.target.value })} className={inputCls}>
              {MEASUREMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5] md:col-span-2">Columns (comma separated)
            <input value={form.columnsText} onChange={(e) => setForm({ ...form, columnsText: e.target.value })} className={inputCls} placeholder="Size, Chest, Length" />
          </label>
          <label className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5] md:col-span-2">Rows — one size per line, e.g. M: Chest=38, Length=29
            <textarea rows={5} value={form.rowsText} onChange={(e) => setForm({ ...form, rowsText: e.target.value })} className={inputCls} />
          </label>
          <label className="flex items-center gap-2 text-sm text-[#5C5B5A] dark:text-[#DDBFA5]">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
            Default chart for this category/brand
          </label>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-full text-sm font-bold tracking-widest uppercase bg-gradient-to-r from-[#500908] to-[#AC8870] text-white disabled:opacity-50 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">
              {saving ? 'Saving…' : 'Save Size Chart'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/5 rounded-[24px] overflow-hidden">
        <div className="p-4 border-b border-[#DDBFA5]/60 dark:border-white/5 flex items-center justify-between bg-[#FCF3E6] dark:bg-white/5">
          <div className="relative w-full max-w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5C5B5A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search size charts..."
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10 rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#AC8870] text-sm text-[#0E0605] dark:text-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left text-sm text-[#5C5B5A] dark:text-[#DDBFA5] min-w-[680px]">
            <thead className="bg-[#FCF3E6] dark:bg-black/20 text-[10px] font-bold uppercase tracking-wider text-[#5C5B5A]">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Category / Brand</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDBFA5]/60 dark:divide-white/5">
              {visible.map((chart) => (
                <tr key={chart._id} className="hover:bg-[#FCF3E6] dark:hover:bg-white/5 transition-colors group motion-reduce:transition-none">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-[#0E0605] dark:text-white">{chart.name}{chart.isDefault ? ' · Default' : ''}</p>
                    <p className="text-xs text-[#5C5B5A]">{chart.rows?.length || 0} sizes</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-[#0E0605] dark:text-white">{chart.category?.name || '—'}</p>
                    <p className="text-xs text-[#5C5B5A]">{chart.brand || 'Global'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-[#DDBFA5]/10 text-[#500908] border border-[#AC8870]/20">
                      {(chart.measurementType || 'clothing').replace('-', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button aria-label={`Edit ${chart.name}`} onClick={() => openEdit(chart)} className="p-2 text-[#5C5B5A] hover:text-[#500908] bg-white dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10 rounded-2xl transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
                        <Edit2 size={14} />
                      </button>
                      <button aria-label={`Delete ${chart.name}`} onClick={() => handleDelete(chart)} className="p-2 text-[#5C5B5A] hover:text-red-500 bg-white dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10 rounded-2xl transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-[#5C5B5A]">
                    No size charts found. Create a global template to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
