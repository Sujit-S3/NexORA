import { useState, useEffect, useRef, cloneElement } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft, UploadCloud, X, Check, Plus, Tag
} from 'lucide-react';
import { productService } from '@services/productService';
import { categoryService } from '@services/categoryService';
import Spinner from '@components/common/Spinner';
import { MAX_PRODUCT_IMAGES, validateProductImages } from '../../utils/productImages';
import { createEmptyVariant, normalizeProductStockAndVariants } from '../../utils/productVariants';

const Toggle = ({ value, onChange, label }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-[#0E0605] dark:text-[#DDBFA5]">{label}</span>
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`w-11 h-6 rounded-full relative transition-colors ${value ? 'bg-[#0E0605]' : 'bg-[#DDBFA5] dark:bg-[#5C5B5A]'}`}
    >
      <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </div>
);

const InputField = ({ label, required, htmlFor, children }) => {
  const fieldId = htmlFor || `product-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  return (
    <div>
      <label htmlFor={fieldId} className="block text-xs font-semibold text-[#5C5B5A] dark:text-[#DDBFA5] uppercase tracking-widest mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {htmlFor ? children : cloneElement(children, { id: fieldId })}
    </div>
  );
};

const AddProduct = () => {
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [previews, setPreviews] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [imageError, setImageError] = useState('');
  const previewUrlsRef = useRef(new Set());

  useEffect(() => () => {
    previewUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
  }, []);

  const [form, setForm] = useState({
    name: '', brand: '', category: '', description: '',
    price: '', discountPrice: '', stock: '',
    gender: 'Unisex', sizeChartHtml: '',
    isFeatured: false, isNewArrival: true, isBestSeller: false, isActive: true,
    tags: [], variants: [],
  });

  useEffect(() => {
    categoryService.getAll().then(r => {
      const cats = r.data.data || [];
      setCategories(cats);
      if (cats.length) setForm(f => ({ ...f, category: cats[0]._id }));
    });
  }, []);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !form.tags.includes(t)) setForm(f => ({ ...f, tags: [...f.tags, t] }));
    setTagInput('');
  };

  const removeTag = (t) => setForm(f => ({ ...f, tags: f.tags.filter(x => x !== t) }));

  const handleFiles = (files) => {
    const { accepted, error } = validateProductImages(files, MAX_PRODUCT_IMAGES - imageFiles.length);
    setImageError(error);
    if (accepted.length === 0) return;

    const urls = accepted.map(file => URL.createObjectURL(file));
    urls.forEach(url => previewUrlsRef.current.add(url));
    setImageFiles(prev => [...prev, ...accepted]);
    setPreviews(prev => [...prev, ...urls]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const removeImage = (i) => {
    const url = previews[i];
    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(url);
    }
    setImageFiles(prev => prev.filter((_, idx) => idx !== i));
    setPreviews(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim() || !form.description.trim() || form.price === '' || form.stock === '' || !form.category) {
      return setFormError('Product name, description, price, stock, and category are required.');
    }
    const numericPrice = Number(form.price);
    const numericStock = Number(form.stock);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return setFormError('Price must be 0 or greater.');
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      return setFormError('Stock quantity must be a whole number (0 or greater).');
    }
    if (form.discountPrice !== '' && form.discountPrice !== null) {
      const numericDiscount = Number(form.discountPrice);
      if (!Number.isFinite(numericDiscount) || numericDiscount < 0 || numericDiscount >= numericPrice) {
        return setFormError('Discount / Sale Price must be strictly less than Price (leave blank if no discount).');
      }
    }
    if (form.variants.some(v => !String(v.size || '').trim())) {
      return setFormError('Every added variation must have a Size.');
    }
    if (form.isActive && imageFiles.length === 0) {
      return setFormError('Add at least one real product image before publishing (or turn off Active to save as a draft).');
    }

    setSaving(true);
    let createdProductId = null;
    try {
      const normalized = normalizeProductStockAndVariants(form.variants, numericStock);
      const payload = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        price: numericPrice,
        stock: normalized.stock,
        variants: normalized.variants,
      };
      if (payload.discountPrice === '' || payload.discountPrice === null) {
        delete payload.discountPrice;
      } else {
        payload.discountPrice = Number(payload.discountPrice);
      }

      const shouldPublish = payload.isActive;
      payload.isActive = false;
      const res = await productService.create(payload);
      createdProductId = res.data.data._id;

      if (imageFiles.length > 0) {
        const fd = new FormData();
        imageFiles.forEach(f => fd.append('images', f));
        await productService.uploadImages(createdProductId, fd);
      }

      if (shouldPublish) {
        await productService.update(createdProductId, { ...payload, isActive: true });
      }

      navigate('/admin/products');
    } catch (err) {
      if (createdProductId) {
        await productService.delete(createdProductId).catch(() => {});
      }
      const details = err.response?.data?.errors;
      const msg = (Array.isArray(details) && details.length > 0 ? details.join(' ') : null)
        || err.response?.data?.message
        || 'Failed to create product';
      setFormError(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "w-full px-4 py-2.5 bg-white/60 dark:bg-[#17100D]/60 border border-[#DDBFA5]/60 dark:border-[rgba(172,136,112,0.15)] text-[#0E0605] dark:text-[#FCF3E6] rounded-[20px] focus:outline-none focus:ring-2 focus:ring-[#AC8870]/40 transition-all text-sm placeholder-[#5C5B5A]/70 min-h-[44px]";

  return (
    <div className="min-h-full flex flex-col font-sans">
      {/* Topbar */}
      <header className="flex items-center gap-4 px-8 py-5 border-b border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] bg-white/80 dark:bg-[#17100D]/80 sticky top-0 z-10 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="w-11 h-11 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10 hover:bg-white/10 transition-colors text-[#5C5B5A] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-[#0E0605] dark:text-white tracking-wide font-playfair">Add New Product</h1>
          <p className="text-xs text-[#5C5B5A] mt-0.5">Create and publish a new product to your store</p>
        </div>
      </header>

      <main className="flex-1 p-8 overflow-y-auto">
        {formError && (
          <div role="alert" className="max-w-7xl mx-auto mb-6 p-4 rounded-[20px] bg-red-500/10 border border-red-500/30 text-red-500 text-sm">
            {formError}
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Left Column ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* 1. Product Identity */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">1</div>
                <h2 className="text-base font-semibold text-[#0E0605] dark:text-white">Product Identity</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <InputField label="Product Name" required>
                    <input type="text" value={form.name} onChange={e => set('name', e.target.value)} className={inputCls} placeholder="e.g. Rolex Submariner Date" />
                  </InputField>
                </div>
                <InputField label="Brand">
                  <input type="text" value={form.brand} onChange={e => set('brand', e.target.value)} className={inputCls} placeholder="e.g. Rolex" />
                </InputField>
                <InputField label="Category" required>
                  <select value={form.category} onChange={e => set('category', e.target.value)} className={inputCls}>
                    {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </InputField>
                <InputField label="Gender / Audience" required>
                  <select value={form.gender} onChange={e => set('gender', e.target.value)} className={inputCls}>
                    <option value="Unisex">Unisex</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Kids">Kids</option>
                  </select>
                </InputField>
              </div>
            </section>

            {/* 2. Description */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">2</div>
                  <h2 className="text-base font-semibold text-[#0E0605] dark:text-white">Product Story</h2>
                </div>
              </div>
              <InputField label="Description" required>
                <textarea
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  rows={5}
                  className={inputCls + ' resize-none'}
                  placeholder="Describe the product — features, materials, use cases..."
                />
              </InputField>
            </section>

            {/* 3. Pricing & Inventory */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">3</div>
                <h2 className="text-base font-semibold text-[#0E0605] dark:text-white">Pricing & Inventory</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <InputField label="Price (₹)" htmlFor="product-field-price" required>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C5B5A] text-sm">₹</span>
                    <input id="product-field-price" type="number" min="0" value={form.price} onChange={e => set('price', e.target.value)} className={inputCls + ' pl-8'} placeholder="0" />
                  </div>
                </InputField>
                <InputField label="Discount / Sale Price (₹)" htmlFor="product-field-discount-price">
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C5B5A] text-sm">₹</span>
                    <input id="product-field-discount-price" type="number" min="0" value={form.discountPrice} onChange={e => set('discountPrice', e.target.value)} className={inputCls + ' pl-8'} placeholder="Optional (< Price)" />
                  </div>
                </InputField>
                <InputField label="Stock Quantity" required>
                  <input type="number" min="0" value={form.stock} onChange={e => set('stock', e.target.value)} className={inputCls} placeholder="0" />
                </InputField>
              </div>
            </section>

            {/* 4. Tags */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">4</div>
                <h2 className="text-base font-semibold text-[#0E0605] dark:text-white">Tags</h2>
              </div>
              <div className="flex gap-2 mb-3">
                <input
                  type="text" value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); }}}
                  className={inputCls + ' flex-1'}
                  placeholder="Type a tag and press Enter or +"
                />
                <button type="button" onClick={addTag} className="w-11 h-11 flex items-center justify-center rounded-[20px] bg-[#DDBFA5]/10 text-[#500908] hover:bg-[#DDBFA5]/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.tags.map(t => (
                    <span key={t} className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDBFA5]/10 text-[#500908] text-xs font-medium">
                      <Tag className="w-3 h-3" />{t}
                      <button type="button" onClick={() => removeTag(t)} className="hover:text-red-400 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* 5. Product Variations (Sizes) */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">5</div>
                  <h2 className="text-base font-semibold text-[#0E0605] dark:text-white">Sizes & Variations</h2>
                </div>
                <button type="button" onClick={() => setForm(f => ({ ...f, variants: [...f.variants, createEmptyVariant(f.stock, f.variants)] }))} className="text-xs font-bold uppercase tracking-widest text-[#500908] hover:text-[#500908] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">
                  + Add Variant
                </button>
              </div>
              
              {form.variants.length === 0 ? (
                <p className="text-sm text-[#5C5B5A]">No variations added. Using global stock.</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#5C5B5A] px-1">
                    <span className="flex-1">Size *</span>
                    <span className="flex-1">Color</span>
                    <span className="flex-1">SKU</span>
                    <span className="w-24">Variant Stock *</span>
                    <span className="w-10" />
                  </div>
                  {form.variants.map((v, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input type="text" value={v.size} onChange={e => {
                        const newVars = [...form.variants];
                        newVars[i].size = e.target.value;
                        set('variants', newVars);
                      }} placeholder="Size" className={inputCls} />
                      <input type="text" value={v.color || ''} onChange={e => {
                        const newVars = [...form.variants];
                        newVars[i].color = e.target.value;
                        set('variants', newVars);
                      }} placeholder="Color" className={inputCls} />
                      <input type="text" value={v.sku || ''} onChange={e => {
                        const newVars = [...form.variants];
                        newVars[i].sku = e.target.value;
                        set('variants', newVars);
                      }} placeholder="SKU" className={inputCls} />
                      <input type="number" min="0" value={v.stock} onChange={e => {
                        const newVars = [...form.variants];
                        newVars[i].stock = e.target.value;
                        set('variants', newVars);
                      }} placeholder="Stock" className={inputCls + ' w-24'} />
                      <button type="button" onClick={() => {
                        const newVars = [...form.variants];
                        newVars.splice(i, 1);
                        set('variants', newVars);
                      }} className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-[20px] bg-red-500/10 text-red-500 hover:bg-red-500/20 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 6. Size Chart HTML */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">6</div>
                <h2 className="text-base font-semibold text-[#0E0605] dark:text-white">Size Chart (HTML/Table)</h2>
              </div>
              <InputField label="Size Guide Rich Text / HTML">
                <textarea
                  value={form.sizeChartHtml}
                  onChange={e => set('sizeChartHtml', e.target.value)}
                  rows={4}
                  className={inputCls + ' resize-none font-mono text-xs'}
                  placeholder="<table><tr><th>Size</th><th>Chest</th></tr>...</table>"
                />
              </InputField>
            </section>

            {/* Action Footer */}
            <div className="flex items-center justify-between pt-2">
              <button type="button" onClick={() => navigate('/admin/products')}
                className="px-6 py-2.5 rounded-[20px] border border-[#DDBFA5]/60 dark:border-white/10 text-[#5C5B5A] text-sm font-medium hover:bg-[#500908]/5 dark:hover:bg-white/5 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
                Cancel
              </button>
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 px-8 py-2.5 rounded-[20px] bg-gradient-to-r from-[#500908] to-[#AC8870] text-[#17100D] text-sm font-bold shadow-[0_4px_15px_rgba(172,136,112,0.3)] hover:shadow-[0_4px_20px_rgba(172,136,112,0.5)] transition-all disabled:opacity-50 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
                {saving ? <Spinner size="sm" /> : <Check className="w-4 h-4" />}
                {saving ? 'Publishing...' : 'Publish Product'}
              </button>
            </div>
          </div>

          {/* ── Right Column ── */}
          <div className="space-y-6">

            {/* Media Studio */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-6 h-6 rounded-full bg-[#0E0605] flex items-center justify-center text-[#FCF3E6] text-xs font-bold">7</div>
                <h2 className="text-sm font-semibold text-[#0E0605] dark:text-white">Media Studio</h2>
              </div>

              {/* Drop Zone */}
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload product images"
                onClick={() => fileRef.current?.click()}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                onDrop={e => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
                onDragOver={e => e.preventDefault()}
                className="border-2 border-dashed border-[rgba(172,136,112,0.3)] rounded-[20px] p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-[#DDBFA5]/5 transition-colors mb-4 motion-reduce:transition-none"
              >
                <UploadCloud className="w-7 h-7 text-[#500908]/60 mb-2" />
                <p className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5] font-medium">Drag & drop or click to upload</p>
                <p className="text-xs text-[#5C5B5A] mt-1">PNG, JPG, WEBP — Max 10 images</p>
                <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]" onChange={e => handleFiles(e.target.files)} aria-hidden="true" tabIndex={-1} />
              </div>

              {imageError && <p role="alert" className="mb-3 text-xs text-red-500">{imageError}</p>}

              {/* Previews */}
              {previews.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {previews.map((url, i) => (
                    <div key={i} className={`relative aspect-square rounded-2xl border-2 overflow-hidden ${i === 0 ? 'border-[#AC8870]' : 'border-[#DDBFA5]/60 dark:border-white/10'}`}>
                      <img loading="lazy" decoding="async" src={url} alt={`Selected product preview ${i + 1}`} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removeImage(i)}
                        className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/60 rounded-sm flex items-center justify-center text-white min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">
                        <X className="w-3 h-3" />
                      </button>
                      {i === 0 && <div className="absolute bottom-0.5 left-0 right-0 text-center text-[9px] text-[#500908] font-bold">MAIN</div>}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Product Options */}
            <section className="bg-white/60 dark:bg-[#0E0605]/80 border border-[#DDBFA5]/60 dark:border-[rgba(255,255,255,0.05)] rounded-[24px] p-6">
              <h2 className="text-sm font-semibold text-[#0E0605] dark:text-white mb-4">Product Flags</h2>
              <div className="space-y-4">
                <Toggle value={form.isActive} onChange={v => set('isActive', v)} label="Active (visible in store)" />
                <Toggle value={form.isFeatured} onChange={v => set('isFeatured', v)} label="Featured Product" />
                <Toggle value={form.isNewArrival} onChange={v => set('isNewArrival', v)} label="New Arrival" />
                <Toggle value={form.isBestSeller} onChange={v => set('isBestSeller', v)} label="Best Seller" />
              </div>
            </section>

            {/* Status Card */}
            <div className="bg-green-500/10 border border-green-500/20 rounded-[24px] p-5 flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-green-700 dark:text-green-400">Ready to Publish</p>
                <p className="text-xs text-green-600 dark:text-green-500 mt-1">Your product will go live immediately.</p>
              </div>
              <div className="w-6 h-6 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                <Check className="w-3 h-3 text-green-500" />
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default AddProduct;
