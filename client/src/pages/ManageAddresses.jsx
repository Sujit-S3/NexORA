// NexORA — Saved Addresses
import { useState, useEffect } from 'react';
import { userService } from '@services/userService';
import FloatingInput from '@components/common/FloatingInput';
import { MapPin, Star, Trash2, Plus, X, Pencil } from 'lucide-react';

const EMPTY_FORM = { label: 'Home', street: '', city: '', state: '', zip: '', country: 'India' };

const ManageAddresses = () => {
  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const loadAddresses = async () => {
    try {
      const { data } = await userService.getAddresses();
      setAddresses(data.data || []);
    } catch {
      setError('Failed to load addresses.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadAddresses(); }, []);

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { data } = editingId
        ? await userService.updateAddress(editingId, form)
        : await userService.addAddress(form);
      setAddresses(data.data);
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (addr) => {
    setForm({
      label: addr.label || 'Home',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      zip: addr.zip || '',
      country: addr.country || 'India',
    });
    setEditingId(addr._id);
    setShowForm(true);
  };

  const handleSetDefault = async (id) => {
    setBusyId(id);
    try {
      const { data } = await userService.updateAddress(id, { isDefault: true });
      setAddresses(data.data);
    } catch {
      setError('Failed to update address.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    setBusyId(id);
    try {
      const { data } = await userService.deleteAddress(id);
      setAddresses(data.data);
    } catch {
      setError('Failed to delete address.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] md:pt-32 lg:pb-20">
      <div className="container-app max-w-3xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] lg:text-5xl">Saved Addresses</h1>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#0E0605] px-6 py-3 text-sm font-semibold text-[#FCF3E6] transition-colors hover:bg-[#500908]"
            >
              <Plus className="w-4 h-4" /> Add Address
            </button>
          )}
        </div>

        {error && <div role="alert" className="mb-6 rounded-[20px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>}

        {showForm && (
          <div className="relative mb-6 rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-8">
            <button onClick={() => { setShowForm(false); setForm(EMPTY_FORM); setEditingId(null); }} aria-label="Cancel" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-[#5C5B5A] transition-colors hover:bg-[#F7EAD8] hover:text-[#500908] dark:text-[#D8C7B4] dark:hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
            <form onSubmit={handleAdd}>
              <FloatingInput id="addr-label" label="Label (e.g. Home, Office)" value={form.label} onChange={handleChange('label')} />
              <FloatingInput id="addr-street" autoComplete="street-address" label="Street Address" value={form.street} onChange={handleChange('street')} required />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FloatingInput id="addr-city" autoComplete="address-level2" label="City" value={form.city} onChange={handleChange('city')} required />
                <FloatingInput id="addr-state" autoComplete="address-level1" label="State" value={form.state} onChange={handleChange('state')} required />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FloatingInput id="addr-zip" autoComplete="postal-code" label="Zip Code" value={form.zip} onChange={handleChange('zip')} required />
                <FloatingInput id="addr-country" autoComplete="country-name" label="Country" value={form.country} onChange={handleChange('country')} required />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[56px] w-full rounded-full bg-[#0E0605] py-4 text-[12px] font-bold uppercase tracking-widest text-[#FCF3E6] transition-colors hover:bg-[#500908] disabled:opacity-50"
              >
                {saving ? 'Saving…' : editingId ? 'Update Address' : 'Save Address'}
              </button>
            </form>
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Loading…</p>
        ) : addresses.length === 0 && !showForm ? (
          <div className="tile-cream rounded-[28px] border border-[#AC8870]/25 p-10 text-center dark:bg-[#211713]">
            <MapPin className="mx-auto mb-4 h-10 w-10 text-[#500908] dark:text-[#DDBFA5]" />
            <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">No saved addresses yet. Add one to speed up checkout.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {addresses.map((addr) => (
              <div key={addr._id} className="flex flex-col items-start justify-between gap-4 rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:flex-row">
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#0E0605] dark:text-[#FCF3E6]">{addr.label || 'Address'}</h3>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAD9C2] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]">
                        <Star className="w-3 h-3" /> Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">
                    {addr.street}, {addr.city}, {addr.state} {addr.zip}, {addr.country}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  {!addr.isDefault && (
                    <button
                      onClick={() => handleSetDefault(addr._id)}
                      disabled={busyId === addr._id}
                      className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-[#500908] underline-offset-4 hover:underline disabled:opacity-50 dark:text-[#DDBFA5]"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={() => handleEdit(addr)}
                    disabled={busyId === addr._id}
                    aria-label={`Edit ${addr.label || 'address'}`}
                    className="grid h-11 w-11 place-items-center rounded-full text-[#5C5B5A] transition-colors hover:bg-[#F7EAD8] hover:text-[#500908] disabled:opacity-50 dark:text-[#D8C7B4] dark:hover:bg-white/10 dark:hover:text-[#DDBFA5]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(addr._id)}
                    disabled={busyId === addr._id}
                    aria-label={`Delete ${addr.label || 'address'}`}
                    className="grid h-11 w-11 place-items-center rounded-full text-[#5C5B5A] transition-colors hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50 dark:text-[#D8C7B4]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageAddresses;
