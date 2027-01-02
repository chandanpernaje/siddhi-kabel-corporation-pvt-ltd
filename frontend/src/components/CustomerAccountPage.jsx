import React, { memo, useState } from 'react';
import { User, FileText, Heart, ClipboardList, ArrowRight, Building2, Mail, Phone, MapPin, KeyRound } from 'lucide-react';
import { formatINR } from '../utils/formatters';
import { isApiConfigured, changeCustomerPassword } from '../services/apiClient';

function CustomerAccountPage({
  currentUser,
  quotations = [],
  rfqs = [],
  wishlistCount = 0,
  onOpenAuth,
  onOpenQuotation,
  onSelectQuotation,
  onOpenWishlist,
  onOpenRfq
}) {
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdMsg, setPwdMsg] = useState({ text: '', type: '' });
  const [pwdSaving, setPwdSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg({ text: '', type: '' });
    if (pwdForm.newPassword.length < 8) {
      setPwdMsg({ text: 'New password must be at least 8 characters long.', type: 'error' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg({ text: 'New password and confirmation do not match.', type: 'error' });
      return;
    }
    if (!isApiConfigured) {
      setPwdMsg({ text: 'Authentication backend is not connected.', type: 'error' });
      return;
    }
    setPwdSaving(true);
    try {
      await changeCustomerPassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdMsg({ text: 'Password updated successfully.', type: 'success' });
    } catch (err) {
      setPwdMsg({ text: err?.message || 'Could not update password.', type: 'error' });
    } finally {
      setPwdSaving(false);
    }
  };

  if (!currentUser) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="fx-mount-tilt ecom-section relative overflow-hidden p-8 text-center space-y-4">
          <div className="absolute top-0 left-0 right-0 h-[3px] spectrum-ribbon fx-mount-stripe" style={{ '--fx-delay': '0ms' }} />
          <div className="fx-mount-icon w-14 h-14 rounded-full bg-[#fae0e1]/60 text-[#d9232d] mx-auto flex items-center justify-center" style={{ '--fx-delay': '120ms' }}>
            <User className="w-7 h-7" />
          </div>
          <h1 className="text-[18px] font-bold text-[#3c3c3c]">Sign in to Your B2B Account</h1>
          <p className="text-[12.5px] text-[#6f6f6f] max-w-md mx-auto">
            Register or log in with your company credentials to view quotation history, saved items, and bulk enquiries.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth?.('login')}
            className="px-6 py-2.5 bg-[#d9232d] hover:bg-[#be1d26] text-white text-[12px] font-bold uppercase rounded-[4px] cursor-pointer"
          >
            Login / Register Company
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1320px] mx-auto px-3 sm:px-6 md:px-8 py-5 space-y-5">
      <div className="fx-mount-up bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ '--fx-delay': '0ms' }}>
        <div className="absolute top-0 left-0 right-0 h-[3px] spectrum-ribbon fx-mount-stripe" style={{ '--fx-delay': '0ms' }} />
        <div className="flex items-start gap-3.5">
          <div className="fx-mount-icon w-12 h-12 rounded-xl bg-red-50 text-[#C9252C] font-black text-lg flex items-center justify-center border border-red-200 shrink-0" style={{ '--fx-delay': '100ms' }}>
            {currentUser.companyName?.charAt(0) || 'C'}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black text-slate-950">{currentUser.companyName}</h1>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                {currentUser.id}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                {currentUser.contactPerson}
              </span>
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {currentUser.contactNumber}
              </span>
              <span className="flex items-center gap-1 min-w-0 break-all">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {currentUser.email}
              </span>
              {currentUser.gstNo && (
                <span className="flex items-center gap-1 font-mono">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  GSTIN: {currentUser.gstNo}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                {currentUser.address}, {currentUser.city}, {currentUser.state} - {currentUser.pincode}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenQuotation?.()}
            className="px-4 py-2 rounded-[4px] bg-[#d9232d] hover:bg-[#be1d26] text-white text-[12px] font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Open Active Quotation</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenWishlist?.()}
            className="px-4 py-2 rounded-[4px] border border-[#e3e3e3] bg-[#f9f9fb] hover:bg-white hover:border-[#d9232d] text-[#3c3c3c] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-[#d9232d]" />
            <span>Wishlist ({wishlistCount})</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="fx-mount-left lg:col-span-8 bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5" style={{ '--fx-delay': '100ms' }}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#C9252C]" />
              <span>Quotations &amp; Revisions ({quotations.length})</span>
            </h2>
          </div>

          <div className="space-y-2.5">
            {quotations.map((q, idx) => {
              const total =
                (q.items || []).reduce(
                  (acc, it) => acc + Number(it.price || 0) * Math.max(0, Number(it.req ?? 1)),
                  0
                ) * 1.18;
              return (
                <div
                  key={q.quotationNo}
                  style={{ '--fx-delay': `${140 + Math.min(idx, 8) * 60}ms` }}
                  className="fx-mount-up p-4 border border-slate-200 rounded-xl bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 hover:bg-white transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs bg-white px-2.5 py-0.5 rounded border border-slate-200 text-slate-900">
                        {q.quotationNo}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                        Rev {q.revision || 1}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {q.status || 'Open'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Date: {q.quotationDate} · Brand: <strong>{q.productsBrand}</strong> · {q.items?.length || 0} line
                      items
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">Incl. GST</span>
                      <span className="text-sm font-black text-slate-950 font-mono">{formatINR(Math.round(total))}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectQuotation?.(q)}
                      className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="fx-mount-right lg:col-span-4 bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5" style={{ '--fx-delay': '150ms' }}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#C9252C]" />
              <span>Bulk RFQs ({rfqs.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => onOpenRfq?.()}
              className="text-xs font-bold text-[#C9252C] hover:underline cursor-pointer"
            >
              + New RFQ
            </button>
          </div>

          {rfqs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No bulk enquiries submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {rfqs.map((r, idx) => (
                <div
                  key={r.id}
                  style={{ '--fx-delay': `${180 + Math.min(idx, 6) * 55}ms` }}
                  className="fx-mount-up p-3 border border-slate-200 rounded-xl bg-slate-50/70 text-xs space-y-1 hover:bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="font-bold text-slate-900">{r.productType}</div>
                  <div className="text-[11px] text-slate-600">
                    {r.id} · Qty {r.quantity} · {r.brand}
                  </div>
                  <div className="text-[10px] text-slate-400">{r.createdAt}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="fx-mount-up bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5" style={{ '--fx-delay': '180ms' }}>
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <KeyRound className="w-4 h-4 text-[#FF5900]" />
          <h2 className="text-sm font-black text-slate-900">Account Security — Change Password</h2>
        </div>
        {pwdMsg.text && (
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs font-bold border ${
              pwdMsg.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {pwdMsg.text}
          </div>
        )}
        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Current Password *</label>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-[#FF5900] focus:outline-hidden"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">New Password (min 8) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-[#FF5900] focus:outline-hidden"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Confirm New Password *</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-[#FF5900] focus:outline-hidden"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={pwdSaving}
              className="btn-shine w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{pwdSaving ? 'Updating...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default memo(CustomerAccountPage);
