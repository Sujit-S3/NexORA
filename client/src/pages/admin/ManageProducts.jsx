import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, Star, TrendingUp, Sparkles, Package } from 'lucide-react';
import { productService } from '@services/productService';
import Spinner from '@components/common/Spinner';

const ManageProducts = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterFlag, setFilterFlag] = useState('all');
  const [error, setError] = useState(null);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await productService.getAll({ limit: 200, isActive: 'all' });
      setProducts(res.data.data.products || []);
    } catch {
      setError('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this product?')) return;
    try {
      await productService.delete(id);
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const filtered = products.filter(p => {
    const matchSearch = !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand?.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.name?.toLowerCase().includes(search.toLowerCase());
    const matchFlag =
      filterFlag === 'all' ? true :
      filterFlag === 'featured' ? p.isFeatured :
      filterFlag === 'newArrival' ? p.isNewArrival :
      filterFlag === 'bestSeller' ? p.isBestSeller :
      filterFlag === 'lowStock' ? p.stock < 10 : true;
    return matchSearch && matchFlag;
  });

  const stats = {
    total: products.length,
    featured: products.filter(p => p.isFeatured).length,
    bestSellers: products.filter(p => p.isBestSeller).length,
    lowStock: products.filter(p => p.stock < 10).length,
  };

  if (isLoading) return <div className="min-h-screen flex justify-center items-center bg-transparent"><Spinner size="lg" /></div>;

  return (
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app">

        {/* Header */}
        <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] tracking-tight font-playfair">Products</h1>
            <p className="text-sm text-[#5C5B5A] mt-1">{products.length} products in your catalog</p>
          </div>
          <button
            onClick={() => navigate('/admin/products/new')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#500908] to-[#AC8870] text-white text-sm font-medium shadow-lg hover:shadow-[0_4px_20px_rgba(172,136,112,0.4)] transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total', value: stats.total, icon: Package, flag: 'all', color: 'text-[#5C5B5A]' },
            { label: 'Featured', value: stats.featured, icon: Sparkles, flag: 'featured', color: 'text-[#500908]' },
            { label: 'Best Sellers', value: stats.bestSellers, icon: TrendingUp, flag: 'bestSeller', color: 'text-green-500' },
            { label: 'Low Stock', value: stats.lowStock, icon: Star, flag: 'lowStock', color: 'text-red-500' },
          ].map(s => {
            const Icon = s.icon;
            return (
              <button key={s.flag} onClick={() => setFilterFlag(s.flag)}
                className={`glass-panel rounded-[24px] p-4 text-left transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none hover:border-[#AC8870]/30 ${filterFlag === s.flag ? 'border border-[#AC8870]/40' : 'border border-transparent'}`}>
                <div className="flex items-center justify-between mb-2">
                  <Icon className={`w-4 h-4 ${s.color}`} />
                  <span className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">{s.value}</span>
                </div>
                <p className="text-xs text-[#5C5B5A]">{s.label}</p>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="glass-panel rounded-[24px] p-4 mb-5 flex items-center gap-3">
          <Search className="w-4 h-4 text-[#5C5B5A] shrink-0" />
          <input
            type="text"
            placeholder="Search by name, brand or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-[#0E0605] dark:text-[#FCF3E6] placeholder-[#5C5B5A]/70 focus:outline-none text-sm"
          />
          {search && (
            <span className="text-xs text-[#5C5B5A]">{filtered.length} results</span>
          )}
        </div>

        {error && <div className="p-4 mb-4 bg-red-50 text-red-600 rounded-2xl text-sm">{error}</div>}

        {/* Table */}
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto max-w-full">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="text-xs uppercase bg-[#DDBFA5]/10 dark:bg-white/5 text-[#500908]">
                <tr>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4">Flags</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(prod => (
                  <tr key={prod._id} className="border-b border-[#DDBFA5]/60 dark:border-white/5 hover:bg-[#FCF3E6] dark:hover:bg-white/3 transition-colors group motion-reduce:transition-none">
                    {/* Product */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-[20px] overflow-hidden bg-[#DDBFA5]/35 dark:bg-white/5 shrink-0">
                          {prod.primaryImage?.url || prod.images?.[0]?.url
                            ? <img loading="lazy" decoding="async" src={prod.primaryImage?.url || prod.images[0].url} alt={prod.name} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-[#5C5B5A] text-xs">No img</div>
                          }
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0E0605] dark:text-[#FCF3E6] truncate max-w-[200px]">{prod.name}</p>
                          <p className="text-xs text-[#5C5B5A]">{prod.brand || '—'}</p>
                        </div>
                      </div>
                    </td>
                    {/* Category */}
                    <td className="px-6 py-4 text-[#5C5B5A] dark:text-[#DDBFA5] text-xs">
                      {prod.category?.name || '—'}
                    </td>
                    {/* Price */}
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-bold text-[#0E0605] dark:text-[#FCF3E6]">₹{prod.discountPrice?.toLocaleString('en-IN') || prod.price?.toLocaleString('en-IN')}</p>
                        {prod.discountPrice && <p className="text-xs text-[#5C5B5A] line-through">₹{prod.price?.toLocaleString('en-IN')}</p>}
                      </div>
                    </td>
                    {/* Stock */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${prod.stock < 5 ? 'text-red-500 bg-red-500/10' : prod.stock < 15 ? 'text-[#500908] bg-[#DDBFA5]/10' : 'text-green-600 bg-green-500/10'}`}>
                        {prod.stock} units
                      </span>
                    </td>
                    {/* Flags */}
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {prod.isFeatured && <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#DDBFA5]/10 text-[#500908]">★ Featured</span>}
                        {prod.isNewArrival && <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-500/10 text-blue-500">New</span>}
                        {prod.isBestSeller && <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-green-500/10 text-green-500">🔥 Best</span>}
                        {!prod.isActive && <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#DDBFA5]/30 text-[#5C5B5A]">Draft</span>}
                      </div>
                    </td>
                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity motion-reduce:transition-none">
                        <button
                          onClick={() => navigate(`/admin/products/edit/${prod._id}`)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#DDBFA5]/10 text-[#500908] text-xs font-medium hover:bg-[#DDBFA5]/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(prod._id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-red-500/10 text-red-400 text-xs font-medium hover:bg-red-500/20 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-16 text-center">
                      <Package className="w-11 h-11 mx-auto mb-3 text-[#DDBFA5] dark:text-[#5C5B5A]" />
                      <p className="text-[#5C5B5A]">No products found. <button onClick={() => navigate('/admin/products/new')} className="text-[#500908] hover:underline min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">Add your first product</button></p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ManageProducts;
