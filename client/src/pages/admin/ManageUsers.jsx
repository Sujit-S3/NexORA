import { useState, useEffect } from 'react';
import { userService } from '@services/userService';
import Spinner from '@components/common/Spinner';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await userService.getAllUsers({ limit: 500 });
      setUsers(res.data.data.users);
    } catch {
      alert('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    if (!window.confirm(`Change user role to ${newRole}?`)) return;
    try {
      await userService.updateUserRole(userId, newRole);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await userService.deleteUser(userId);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <div className="min-h-screen flex justify-center items-center bg-transparent"><Spinner size="lg" /></div>;

  return (
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app">
      <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
        <h1 className="text-3xl font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] mb-0 tracking-tight font-playfair">Manage Users</h1>
      </div>

      <div className="glass-panel rounded-[24px] p-6">
        <div className="mb-6">
          <input 
            type="text" 
            placeholder="Search users by name or email..." 
            className="w-full max-w-md px-4 py-2 bg-white/50 dark:bg-[#17100D]/60 backdrop-blur-md border border-[#DDBFA5]/60 dark:border-[rgba(172,136,112,0.15)] text-[#0E0605] dark:text-[#FCF3E6] placeholder-[#5C5B5A]/70 dark:placeholder-[#DDBFA5]/60 rounded-[20px] focus:outline-none focus:ring-2 focus:ring-[#AC8870]/50 transition-all motion-reduce:transition-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left text-sm text-[#5C5B5A] dark:text-[#DDBFA5] min-w-[680px]">
            <thead className="text-xs uppercase bg-[#DDBFA5]/10 dark:bg-white/5 text-[#500908] dark:text-[#FCF3E6]">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Joined</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(user => (
                <tr key={user._id} className="border-b border-[#DDBFA5]/60 dark:border-white/5 hover:bg-[#FCF3E6] dark:hover:bg-white/5 transition-colors motion-reduce:transition-none">
                  <td className="px-6 py-4 font-medium text-[#0E0605] dark:text-[#FCF3E6] flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-[#DDBFA5]/10 text-[#500908] flex items-center justify-center font-bold uppercase shrink-0">
                      {user.name.charAt(0)}
                    </div>
                    {user.name}
                  </td>
                  <td className="px-6 py-4">{user.email}</td>
                  <td className="px-6 py-4">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <select 
                      className="text-sm bg-transparent border-[#DDBFA5]/60 dark:border-white/10 rounded-full p-1 focus:ring-[#AC8870] focus:border-[#AC8870] text-[#0E0605] dark:text-[#FCF3E6] outline-none"
                      value={user.role}
                      onChange={(e) => handleRoleChange(user._id, e.target.value)}
                    >
                      <option value="user" className="text-[#5C5B5A] dark:text-[#DDBFA5] bg-white dark:bg-[#17100D]">User</option>
                      <option value="admin" className="text-[#500908] font-bold bg-white dark:bg-[#17100D]">Admin</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDelete(user._id)} 
                      disabled={user.role === 'admin'}
                      className={`inline-flex min-h-[44px] items-center font-medium hover:underline min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none ${user.role === 'admin' ? 'text-[#5C5B5A] cursor-not-allowed' : 'text-red-500'}`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr><td colSpan="5" className="px-6 py-8 text-center">No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </div>
  );
};

export default ManageUsers;
