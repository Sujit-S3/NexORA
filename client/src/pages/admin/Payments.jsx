import { useState, useEffect, useCallback } from 'react';
import { CreditCard, TrendingUp, CheckCircle, XCircle, Clock, RotateCcw, RefreshCw } from 'lucide-react';
import Spinner from '@components/common/Spinner';
import api from '@services/api';
import { paymentService } from '@services/paymentService';
import useModalA11y from '@hooks/useModalA11y';

const statusStyles = {
  success: { label: 'Paid', cls: 'text-green-600 bg-green-500/10', icon: CheckCircle },
  pending: { label: 'Pending', cls: 'text-[#500908] bg-[#DDBFA5]/10', icon: Clock },
  failed: { label: 'Failed', cls: 'text-red-500 bg-red-500/10', icon: XCircle },
  refunded: { label: 'Refunded', cls: 'text-purple-500 bg-purple-500/10', icon: RotateCcw },
};

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [refundingId, setRefundingId] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text }

  const closeRefundModal = useCallback(() => {
    if (refundingId) return;
    setRefundTarget(null);
    setRefundReason('');
  }, [refundingId]);
  const refundModalRef = useModalA11y(Boolean(refundTarget), closeRefundModal);

  const loadPayments = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoading(true);
    else setSyncing(true);
    try {
      const res = await api.get('/payments');
      setPayments(res.data.data || []);
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to load payments.' });
    } finally {
      setIsLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleConfirmRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    const target = refundTarget;
    setNotice(null);
    setRefundingId(target._id);
    try {
      const res = await paymentService.refund(target._id, refundReason.trim());
      const { status, refundedAt, refundId, gatewayResponse } = res.data.data;
      // Merge rather than replace — the refund response's `user` field is an
      // unpopulated ObjectId, and replacing wholesale would blank out the
      // customer name/email already shown in this row.
      setPayments((prev) => prev.map((p) => (
        p._id === target._id ? { ...p, status, refundedAt, refundId, gatewayResponse } : p
      )));
      const gwStatus = gatewayResponse?.refund?.status;
      setNotice({
        type: 'success',
        text: `Refund of ₹${target.amount?.toLocaleString('en-IN')} ${gwStatus === 'pending' ? 'initiated' : 'processed'} via Razorpay${refundId ? ` (Ref: ${refundId})` : ''}. Funds return automatically to the customer's payment method.`,
      });
      setRefundTarget(null);
      setRefundReason('');
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Refund failed at payment gateway.' });
    } finally {
      setRefundingId(null);
    }
  };

  const filtered = filter === 'all' ? payments : payments.filter(p => p.status === filter);

  const totalRevenue = payments.filter(p => p.status === 'success').reduce((a, p) => a + p.amount, 0);
  const totalPending = payments.filter(p => p.status === 'pending').reduce((a, p) => a + p.amount, 0);
  const totalRefunded = payments.filter(p => p.status === 'refunded').reduce((a, p) => a + p.amount, 0);
  const totalFailed = payments.filter(p => p.status === 'failed').length;

  if (isLoading) return <div className="min-h-screen flex justify-center items-center"><Spinner size="lg" /></div>;

  return (
    <div className="bg-transparent min-h-screen pt-32 pb-20">
      <div className="container-app">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] tracking-tight font-playfair">Payments</h1>
            <p className="text-sm text-[#5C5B5A] mt-1">{payments.length} transactions</p>
          </div>
          <button
            type="button"
            onClick={() => loadPayments({ silent: true })}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border border-[#DDBFA5]/60 dark:border-white/10 text-[#0E0605] dark:text-[#FCF3E6] hover:border-[#AC8870]/60 transition-colors disabled:opacity-50 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing…' : 'Sync with Razorpay'}
          </button>
        </div>

        {notice && (
          <div
            role="alert"
            className={`mb-6 px-4 py-3 rounded-[20px] text-sm flex items-center justify-between gap-4 border ${
              notice.type === 'success'
                ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-xs font-bold uppercase opacity-70 hover:opacity-100 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]">Dismiss</button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="glass-panel rounded-[24px] p-5 border border-green-500/20">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-[20px] bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <span className="text-xs font-semibold text-[#5C5B5A] uppercase tracking-wider">Paid Revenue</span>
            </div>
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">₹{totalRevenue.toLocaleString('en-IN')}</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5 border border-[#AC8870]/20">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-[20px] bg-[#DDBFA5]/10 flex items-center justify-center">
                <Clock className="w-4 h-4 text-[#500908]" />
              </div>
              <span className="text-xs font-semibold text-[#5C5B5A] uppercase tracking-wider">Pending</span>
            </div>
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">₹{totalPending.toLocaleString('en-IN')}</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5 border border-purple-500/20">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-[20px] bg-purple-500/10 flex items-center justify-center">
                <RotateCcw className="w-4 h-4 text-purple-500" />
              </div>
              <span className="text-xs font-semibold text-[#5C5B5A] uppercase tracking-wider">Refunded</span>
            </div>
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">₹{totalRefunded.toLocaleString('en-IN')}</p>
          </div>
          <div className="glass-panel rounded-[24px] p-5 border border-red-500/20">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-[20px] bg-red-500/10 flex items-center justify-center">
                <XCircle className="w-4 h-4 text-red-500" />
              </div>
              <span className="text-xs font-semibold text-[#5C5B5A] uppercase tracking-wider">Failed</span>
            </div>
            <p className="text-2xl font-bold text-[#0E0605] dark:text-[#FCF3E6]">{totalFailed}</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {['all', 'success', 'pending', 'failed', 'refunded'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all capitalize min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none ${filter === f ? 'bg-gradient-to-r from-[#500908] to-[#AC8870] text-white shadow' : 'glass-panel text-[#5C5B5A] hover:text-[#0E0605] dark:hover:text-white'}`}>
              {f === 'all' ? 'All' : f === 'success' ? 'Paid' : f}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto max-w-full">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="text-xs uppercase bg-[#DDBFA5]/10 dark:bg-white/5 text-[#500908]">
                <tr>
                  <th className="px-6 py-4">Transaction ID</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Method</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const s = statusStyles[p.status] || statusStyles.pending;
                  const Icon = s.icon;
                  return (
                    <tr key={p._id} className="border-b border-[#DDBFA5]/60 dark:border-white/5 hover:bg-[#FCF3E6] dark:hover:bg-white/3 transition-colors motion-reduce:transition-none">
                      <td className="px-6 py-4 font-mono text-xs text-[#5C5B5A] dark:text-[#DDBFA5]">
                        <div>{p.transactionId || p._id.slice(-12).toUpperCase()}</div>
                        {p.razorpayPaymentId && <div className="text-[11px] opacity-75">{p.razorpayPaymentId}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{p.user?.name || 'Unknown'}</p>
                          <p className="text-xs text-[#5C5B5A]">{p.user?.email}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#5C5B5A] dark:text-[#DDBFA5] capitalize">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-3.5 h-3.5" />
                          {p.gatewayResponse?.method || p.method || 'Online'}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-bold text-[#0E0605] dark:text-[#FCF3E6]">
                        ₹{p.amount?.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${s.cls}`}>
                          <Icon className="w-3 h-3" />
                          {p.status === 'refunded' && p.gatewayResponse?.refund?.status === 'pending' ? 'Refund Initiated' : s.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#5C5B5A] dark:text-[#DDBFA5] text-xs">
                        {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4">
                        {p.status === 'success' && p.method !== 'cod' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setNotice(null);
                              setRefundTarget(p);
                              setRefundReason('');
                            }}
                            disabled={refundingId === p._id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-red-500 bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6] motion-reduce:transition-none"
                          >
                            <RotateCcw className="w-3 h-3" />
                            {refundingId === p._id ? 'Refunding…' : 'Refund'}
                          </button>
                        ) : p.status === 'refunded' && p.refundId ? (
                          <span className="font-mono text-[11px] text-purple-500">
                            {p.refundId}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan="7" className="px-6 py-10 text-center text-[#5C5B5A]">No transactions found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Refund Confirmation Modal */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) closeRefundModal(); }}
        >
          <div
            ref={refundModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="refund-dialog-title"
            tabIndex={-1}
            className="w-full max-w-md rounded-[24px] bg-white dark:bg-[#17100D] border border-[#DDBFA5]/60 dark:border-white/10 p-6 shadow-2xl outline-none"
          >
            <h2 id="refund-dialog-title" className="text-lg font-display font-bold text-[#0E0605] dark:text-[#FCF3E6] mb-2">
              Issue Razorpay Refund
            </h2>
            <p className="text-sm text-[#5C5B5A] dark:text-[#DDBFA5] mb-4">
              Refund <strong className="text-[#0E0605] dark:text-white">₹{refundTarget.amount?.toLocaleString('en-IN')}</strong> back to{' '}
              <strong className="text-[#0E0605] dark:text-white">{refundTarget.user?.name || 'this customer'}</strong>? Razorpay will reverse the payment directly to the customer&apos;s bank/UPI/card.
            </p>
            <form onSubmit={handleConfirmRefund} className="space-y-4">
              <div>
                <label htmlFor="refund-reason-input" className="block text-xs font-semibold uppercase tracking-wider text-[#5C5B5A] mb-1.5">
                  Refund Reason (Optional)
                </label>
                <input
                  id="refund-reason-input"
                  type="text"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g., Customer requested cancellation"
                  className="w-full px-3.5 py-2.5 rounded-[20px] bg-[#FCF3E6] dark:bg-white/5 border border-[#DDBFA5]/60 dark:border-white/10 text-sm text-[#0E0605] dark:text-white outline-none focus:border-[#AC8870]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeRefundModal}
                  disabled={Boolean(refundingId)}
                  className="px-4 py-2 rounded-[20px] text-sm font-medium border border-[#DDBFA5]/60 dark:border-white/10 text-[#5C5B5A] dark:text-[#DDBFA5] hover:bg-[#DDBFA5]/35 dark:hover:bg-white/5 disabled:opacity-50 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(refundingId)}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-[20px] text-sm font-bold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#500908] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF3E6]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {refundingId ? 'Refunding…' : `Refund ₹${refundTarget.amount?.toLocaleString('en-IN')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
