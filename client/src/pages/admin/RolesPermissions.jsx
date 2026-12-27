import { useState, useEffect } from 'react';
import { Users, Crown, Trash2, UserCheck } from 'lucide-react';
import Spinner from '@components/common/Spinner';
import { userService } from '@services/userService';

const RolesPermissions = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetch = async () => {
    setIsLoading(true);
    try {
      const res = await userService.getAllUsers();
      const payload = res.data.data;
      setUsers(Array.isArray(payload) ? payload : payload?.users || []);
    } catch { alert('Failed to load users'); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleRoleChange = async (userId, newRole) => {
    if (!window.confirm(`Change this user's role to ${newRole}?`)) return;
    try {
      await userService.updateUserRole(userId, newRole);
      fetch();
    } catch (err) { alert(err.response?.data?.message || 'Failed to update role'); }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Permanently delete this user?')) return;
    try {
      await userService.deleteUser(userId);
      fetch();
    } catch (err) { alert(err.response?.data?.message || 'Failed to delete user'); }
  };

  const admins = users.filter(u => u.role === 'admin');
  const customers = users.filter(u => u.role === 'user');
  const filtered = filter === 'admin' ? admins : filter === 'user' ? customers : users;

  if (isLoading) return <div className="min-h-screen flex justify-center items-center"><Spinner size="lg" /></div>;

  return (
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] tracking-tight font-playfair">Roles & Permissions</h1>
            <p className="text-sm text-[#5C5B5A] mt-1">Manage user access levels</p>
          </div>
        </div>

        {/* Role Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="glass-panel rounded-[24px] p-5 border border-[#AC8870]/20 text-center">
            <Crown className="w-11 h-11 text-[#500908] mx-auto mb-2" />
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">{admins.length}</p>
            <p className="text-xs text-[#5C5B5A] mt-1">Admins</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5 border border-blue-500/20 text-center">
            <Users className="w-11 h-11 text-blue-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">{customers.length}</p>
            <p className="text-xs text-[#5C5B5A] mt-1">Customers</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5 text-center">
            <UserCheck className="w-11 h-11 text-[#5C5B5A] mx-auto mb-2" />
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">{users.length}</p>
            <p className="text-xs text-[#5C5B5A] mt-1">Total Users</p>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2 mb-6">
          {[['all', 'All Users'], ['admin', 'Admins Only'], ['user', 'Customers Only']].map(([val, lbl]) => (
            <button key={val} onClick={() => setFilter(val)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none ${filter === val ? 'bg-gradient-to-r from-[#500908] to-[#AC8870] text-white shadow' : 'glass-panel text-[#5C5B5A] hover:text-[#0E0605] dark:hover:text-white'}`}>
              {lbl}
            </button>
          ))}
        </div>

        {/* Users Table */}
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto max-w-full">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="text-xs uppercase bg-[#DDBFA5]/10 text-[#500908]">
                <tr>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Joined</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u._id} className="border-b border-[#DDBFA5]/60 dark:border-white/5 hover:bg-[#FCF3E6] dark:hover:bg-white/3 transition-colors motion-reduce:transition-none">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold uppercase text-sm shrink-0 ${u.role === 'admin' ? 'bg-[#DDBFA5]/10 text-[#500908]' : 'bg-blue-500/10 text-blue-500'}`}>
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{u.name}</p>
                          {u.role === 'admin' && <span className="text-[10px] font-bold text-[#500908] uppercase tracking-wider">Staff</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#5C5B5A] dark:text-[#DDBFA5]">{u.email}</td>
                    <td className="px-6 py-4 text-[#5C5B5A] dark:text-[#DDBFA5] text-xs">
                      {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${u.role === 'admin' ? 'text-[#500908] bg-[#DDBFA5]/10' : 'text-blue-500 bg-blue-500/10'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleRoleChange(u._id, u.role === 'admin' ? 'user' : 'admin')}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${u.role === 'admin' ? 'bg-[#DDBFA5]/35 dark:bg-white/5 text-[#5C5B5A] hover:bg-[#DDBFA5]/50 dark:hover:bg-white/10' : 'bg-[#DDBFA5]/10 text-[#500908] hover:bg-[#DDBFA5]/20'}`}>
                          {u.role === 'admin' ? '↓ Demote' : '↑ Make Admin'}
                        </button>
                        <button onClick={() => handleDelete(u._id)}
                          className="p-1.5 rounded-2xl hover:bg-red-500/10 text-red-400 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan="5" className="px-6 py-10 text-center text-[#5C5B5A]">No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RolesPermissions;
