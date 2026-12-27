// NexORA V7 — Executive Admin Dashboard

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { adminService } from '@services/adminService';
import { Users, Package, ShoppingBag, TrendingUp, AlertCircle, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Removed forced dark mode
    
    adminService.getDashboardStats()
      .then(res => setStats(res.data.data))
      .catch(() => setError('Failed to load executive statistics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen pt-32 flex justify-center bg-[#FCF3E6] dark:bg-[#17100D] transition-colors duration-300 motion-reduce:transition-none"><div className="w-11 h-11 border-2 border-[#AC8870] border-t-transparent rounded-full animate-spin motion-reduce:animate-none"></div></div>;
  if (error) return <div className="min-h-screen pt-32 text-center text-red-500 bg-[#FCF3E6] dark:bg-[#17100D] transition-colors duration-300 motion-reduce:transition-none">{error}</div>;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/90 dark:bg-[#17100D]/90 backdrop-blur-md border border-[#DDBFA5]/60 dark:border-white/10 p-4 rounded-[20px] shadow-2xl transition-colors duration-300 motion-reduce:transition-none">
          <p className="text-[#5C5B5A] dark:text-[#DDBFA5] text-[10px] font-bold tracking-widest uppercase mb-2">{label}</p>
          <p className="text-[#0E0605] dark:text-white font-mono text-lg">${payload[0].value.toLocaleString()}</p>
        </div>
      );
    }
    return null;
  };

  const ExecutiveCard = ({ title, value, icon: Icon, delay }) => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.5 }} className="relative p-6 rounded-[24px] overflow-hidden group bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/5 transition-colors duration-300 motion-reduce:transition-none">
      <div className="absolute -right-6 -top-6 text-[#DDBFA5]/60 dark:text-white/5 transition-transform duration-700 group-hover:scale-110 motion-reduce:transition-none">
        <Icon size={120} />
      </div>
      <div className="relative z-10 flex justify-between items-start mb-8">
        <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#5C5B5A] dark:text-[#DDBFA5]">{title}</p>
        <div className="w-11 h-11 rounded-full flex items-center justify-center bg-[#FCF3E6] dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10">
          <Icon size={18} className="text-[#500908]" />
        </div>
      </div>
      <div className="relative z-10">
        <h3 className="text-3xl font-playfair tracking-tight text-[#0E0605] dark:text-white">{value}</h3>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen pt-28 pb-20 font-jakarta text-[#0E0605] dark:text-white bg-[#FCF3E6] dark:bg-[#17100D] transition-colors duration-300 motion-reduce:transition-none">
      <div className="container-app max-w-7xl">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[9px] font-bold tracking-[0.2em] uppercase mb-4" style={{ background: 'rgba(172,136,112,0.1)', color: '#500908', border: '1px solid rgba(172,136,112,0.2)' }}>
              <Sparkles size={12} /> Executive Control
            </div>
            <h1 className="text-4xl md:text-5xl font-playfair tracking-tight">Global Performance</h1>
          </div>
          <div className="flex gap-4">
            <Link to="/admin/reports" className="px-6 py-3 text-[11px] font-bold tracking-widest uppercase rounded-full text-[#0E0605] dark:text-white bg-[#DDBFA5]/35 hover:bg-[#DDBFA5]/50 dark:bg-white/5 dark:hover:bg-white/10 transition-colors border border-[#DDBFA5]/60 dark:border-white/10 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">Generate Report</Link>
          </div>
        </div>

        {/* Executive KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <ExecutiveCard title="Gross Revenue" value={`$${stats?.totalRevenue?.toLocaleString() || 0}`} icon={TrendingUp} delay={0.1} />
          <ExecutiveCard title="Total Orders" value={stats?.totalOrders || 0} icon={ShoppingBag} delay={0.2} />
          <ExecutiveCard title="Active Users" value={stats?.totalUsers || 0} icon={Users} delay={0.3} />
          <ExecutiveCard title="Active Listings" value={stats?.totalProducts || 0} icon={Package} delay={0.4} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Main Chart */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.5 }} className="lg:col-span-2 p-8 rounded-[24px] bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/5 transition-colors duration-300 motion-reduce:transition-none">
            <h2 className="text-[12px] font-bold tracking-[0.2em] uppercase text-[#5C5B5A] dark:text-[#DDBFA5] mb-8">Revenue Trajectory</h2>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.charts?.revenueByMonth || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="clayGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#AC8870" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#AC8870" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(172,136,112,0.25)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#5C5B5A' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#5C5B5A', fontFamily: 'monospace' }} tickFormatter={(val) => `$${val/1000}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" stroke="#500908" strokeWidth={2} fillOpacity={1} fill="url(#clayGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* User Growth */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }} className="p-8 rounded-[24px] bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/5 transition-colors duration-300 motion-reduce:transition-none">
            <h2 className="text-[12px] font-bold tracking-[0.2em] uppercase text-[#5C5B5A] dark:text-[#DDBFA5] mb-8">User Acquisition</h2>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.charts?.usersByMonth || []} margin={{ top: 10, right: 10, left: -30, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(172,136,112,0.25)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#5C5B5A' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#5C5B5A' }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(172,136,112,0.1)' }} />
                  <Bar dataKey="users" fill="#AC8870" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        {/* Critical Operations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.5 }} className="p-8 rounded-[24px] bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/5 transition-colors duration-300 motion-reduce:transition-none">
            <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
              <h2 className="text-[12px] font-bold tracking-[0.2em] uppercase text-[#5C5B5A] dark:text-[#DDBFA5]">Fulfillment Status</h2>
              <Link to="/admin/orders" className="text-[10px] font-bold uppercase tracking-widest text-[#500908] hover:underline flex items-center gap-1 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">View Queue <ChevronRight size={12} /></Link>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 rounded-[20px] border border-orange-500/20 bg-orange-500/5">
                <div className="flex items-center gap-3 mb-4">
                  <AlertCircle className="w-5 h-5 text-orange-400" />
                  <p className="text-[11px] font-bold tracking-widest uppercase text-orange-400">Pending</p>
                </div>
                <p className="text-3xl font-playfair text-[#0E0605] dark:text-white">{stats?.pendingOrders || 0}</p>
              </div>
              <div className="p-6 rounded-[20px] border border-green-500/20 bg-green-500/5">
                <div className="flex items-center gap-3 mb-4">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <p className="text-[11px] font-bold tracking-widest uppercase text-green-400">Dispatched</p>
                </div>
                <p className="text-3xl font-playfair text-[#0E0605] dark:text-white">{stats?.completedOrders || 0}</p>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.5 }} className="p-8 rounded-[24px] bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/5 transition-colors duration-300 motion-reduce:transition-none">
            <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
              <h2 className="text-[12px] font-bold tracking-[0.2em] uppercase text-[#5C5B5A] dark:text-[#DDBFA5]">Low Inventory Alerts</h2>
              <Link to="/admin/products" className="text-[10px] font-bold uppercase tracking-widest text-[#500908] hover:underline flex items-center gap-1 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">Manage <ChevronRight size={12} /></Link>
            </div>
            {stats?.lowStockProducts?.length > 0 ? (
              <div className="space-y-4">
                {stats.lowStockProducts.slice(0, 3).map(p => (
                  <div key={p._id} className="flex justify-between items-center p-4 rounded-[20px] bg-[#FCF3E6] dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/5 transition-colors duration-300 motion-reduce:transition-none">
                    <p className="text-[13px] font-medium truncate">{p.name}</p>
                    <span className="text-[11px] font-bold font-mono text-red-400">{p.stock} left</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-[13px] text-[#5C5B5A]">Inventory levels are stable. No alerts.</div>
            )}
          </motion.div>
        </div>

      </div>
    </div>
  );
}
