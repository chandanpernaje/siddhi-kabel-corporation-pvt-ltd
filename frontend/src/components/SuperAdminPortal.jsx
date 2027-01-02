import React, { useState } from 'react';
import { ShieldAlert, ArrowLeft, LogOut, Users, Database, Download, UserPlus, CheckCircle, KeyRound, Eye, EyeOff } from 'lucide-react';
import {
  isApiConfigured,
  loginAdminAccount,
  fetchMasterBackup,
  setAuthToken,
  changeAdminPassword,
  updateAdminPassword
} from '../services/apiClient';
import SmartImage from './SmartImage';

export default function SuperAdminPortal({
  superAdminUser,
  onLoginAdmin,
  admins = [],
  onAddAdmin,
  customers,
  products,
  quotations,
  onClose,
  onLogout
}) {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPwd, setLoginPwd] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [activeTab, setActiveTab] = useState('staff');
  const [pwdChange, setPwdChange] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdChangeMsg, setPwdChangeMsg] = useState({ text: '', type: '' });
  const [pwdChangeSaving, setPwdChangeSaving] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPwd, setResetPwd] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    role: 'admin',
    phone: '',
    department: 'Sales & Inventory',
    password: ''
  });
  const [createdBanner, setCreatedBanner] = useState(false);

  if (!superAdminUser || superAdminUser.role !== 'super_admin') {
    const handleSuperGateLogin = async (e) => {
      e.preventDefault();
      setLoginErr('');
      const emailLower = loginEmail.trim().toLowerCase();

      if (!isApiConfigured) {
        setLoginErr('Authentication backend is not connected. Configure VITE_API_BASE_URL to sign in.');
        return;
      }

      setLoginLoading(true);
      try {
        const data = await loginAdminAccount({ email: emailLower, password: loginPwd });
        if (data?.admin?.role !== 'super_admin') {
          setAuthToken('');
          setLoginErr('Access denied: only Super Admin accounts can sign in here.');
          return;
        }
        onLoginAdmin?.(data.admin);
      } catch (err) {
        setLoginErr(err?.message || 'Invalid Super Admin credentials.');
      } finally {
        setLoginLoading(false);
      }
    };

    return (
      <div className="w-full bg-gradient-to-br from-[#fffdf4] via-[#ffffff] to-[#f4f8ff] min-h-screen py-12 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16)] border border-[#e2e8f0] overflow-hidden">
          <div className="h-[3px] w-full bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#d9232d]" />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center">
                <SmartImage
                  src="/assets/siddhi_logo.png"
                  alt="Siddhi Kabel Corporation Pvt Ltd"
                  className="h-10 w-auto object-contain"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fffbeb] border border-[#fde68a] text-[#b45309] text-[10.5px] font-bold mb-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Executive Console</span>
                </div>
                <h1 className="text-xl font-black text-[#0f172a] tracking-tight">Super Admin Login</h1>
                <p className="text-xs text-[#64748b] mt-1">
                  Separate executive authentication for staff governance and database controls.
                </p>
              </div>
            </div>

            {loginErr && (
              <div className="bg-[#fff1f2] border border-[#fecdd3] text-[#be123c] text-xs p-3 rounded-xl font-medium">
                {loginErr}
              </div>
            )}

            <form onSubmit={handleSuperGateLogin} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#334155] block mb-1">Super Admin Email</label>
                <input
                  type="email"
                  required
                  placeholder="name@siddhikabel.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#cbd5e1] rounded-xl font-semibold text-[#0f172a] focus:border-[#d97706] focus:ring-2 focus:ring-[#d97706]/15 focus:outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-[#334155] block mb-1">Security Key / Password</label>
                <div className="relative">
                  <input
                    type={showLoginPwd ? 'text' : 'password'}
                    required
                    placeholder="Enter password"
                    value={loginPwd}
                    onChange={(e) => setLoginPwd(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#cbd5e1] rounded-xl font-semibold text-[#0f172a] focus:border-[#d97706] focus:ring-2 focus:ring-[#d97706]/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#b45309] cursor-pointer"
                  >
                    {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="btn-shine w-full py-2.5 bg-gradient-to-r from-[#d97706] to-[#b45309] text-white rounded-xl font-bold text-sm shadow-sm cursor-pointer disabled:opacity-60"
              >
                {loginLoading ? 'Verifying with MongoDB...' : 'Sign In to Super Admin Console'}
              </button>
            </form>

            <div className="pt-3 border-t border-[#eef2f7] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={onClose}
                className="text-[#475569] hover:text-[#d9232d] font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Storefront</span>
              </button>
              <span className="text-[11px] text-[#94a3b8]">Restricted</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleChangeOwnPassword = async (e) => {
    e.preventDefault();
    setPwdChangeMsg({ text: '', type: '' });
    if (pwdChange.newPassword.length < 8) {
      setPwdChangeMsg({ text: 'New password must be at least 8 characters long.', type: 'error' });
      return;
    }
    if (pwdChange.newPassword !== pwdChange.confirmPassword) {
      setPwdChangeMsg({ text: 'New password and confirmation do not match.', type: 'error' });
      return;
    }
    setPwdChangeSaving(true);
    try {
      await changeAdminPassword({
        currentPassword: pwdChange.currentPassword,
        newPassword: pwdChange.newPassword
      });
      setPwdChange({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdChangeMsg({ text: 'Super Admin password updated securely in MongoDB.', type: 'success' });
    } catch (err) {
      setPwdChangeMsg({ text: err?.message || 'Could not update password.', type: 'error' });
    } finally {
      setPwdChangeSaving(false);
    }
  };

  const handleResetStaffPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetPwd.length < 8) {
      setResetMsg('Password must be at least 8 characters long.');
      return;
    }
    try {
      await updateAdminPassword(resetTarget.id, resetPwd);
      setResetMsg(`Password updated for ${resetTarget.email}.`);
      setResetPwd('');
      setTimeout(() => {
        setResetTarget(null);
        setResetMsg('');
      }, 1500);
    } catch (err) {
      setResetMsg(err?.message || 'Could not reset password.');
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!staffForm.name || !staffForm.email) {
      alert('Name and Email are required.');
      return;
    }
    const id = `ADM-${String(admins.length + 1).padStart(3, '0')}`;
    await onAddAdmin({ id, ...staffForm });
    setCreatedBanner(true);
    setStaffForm({ name: '', email: '', role: 'admin', phone: '', department: 'Sales & Inventory', password: '' });
    setTimeout(() => setCreatedBanner(false), 3000);
  };

  const handleDownloadBackup = async () => {
    let payload = {
      timestamp: new Date().toISOString(),
      exportBy: superAdminUser.email,
      customers,
      products,
      quotations
    };
    if (isApiConfigured) {
      try {
        payload = await fetchMasterBackup();
      } catch (err) {
        alert(err?.message || 'Could not fetch live MongoDB backup.');
        return;
      }
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `siddhi-kabel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full bg-gradient-to-br from-[#f1f5fb] via-[#f8fafc] to-[#fff5ee] min-h-screen py-3.5 sm:py-6 px-2.5 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-5">
        <div className="fx-mount-up ecom-section bg-white border-[#dce4f2] overflow-hidden shadow-[0_8px_28px_-14px_rgba(15,23,42,0.14)]">
          <div className="h-[3.5px] w-full spectrum-ribbon" />
          <div className="p-3.5 sm:p-5 bg-gradient-to-r from-[#ffffff] via-[#fffcf5] to-[#fff7f0] flex flex-col md:flex-row items-start md:items-center justify-between gap-3.5 sm:gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0 w-full md:w-auto">
              <SmartImage
                src="/assets/siddhi_logo.png"
                alt="Siddhi Kabel"
                className="h-8 sm:h-9 w-auto object-contain shrink-0 self-start sm:self-auto"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h1 className="text-[15px] sm:text-lg font-black tracking-tight text-[#0f172a] leading-snug">
                    Siddhi Kabel Executive Super Admin Console
                  </h1>
                  <span className="bg-[#fffbeb] text-[#b45309] border border-[#fde68a] text-[9.5px] sm:text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap">
                    SUPER ADMIN
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#64748b] mt-0.5 break-words">
                  Principal Administrator: <strong className="text-[#1e293b]">{superAdminUser.email}</strong> • Full Master Rights
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="justify-center px-3 sm:px-3.5 py-2 bg-white hover:bg-[#fff7f0] text-[11.5px] sm:text-xs font-bold rounded-xl border border-[#dce4f2] hover:border-[#fad2af] text-[#334155] hover:text-[#ea580c] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Back to Storefront</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="justify-center px-3 sm:px-3.5 py-2 bg-[#fff1f2] hover:bg-[#d9232d] text-[11.5px] sm:text-xs font-bold rounded-xl border border-[#fecdd3] hover:border-[#d9232d] text-[#be123c] hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>

        <div className="fx-mount-up flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap text-[11.5px] sm:text-xs font-bold bg-white p-1.5 rounded-2xl border border-[#dce4f2] shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]" style={{ '--fx-delay': '60ms' }}>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`py-2 px-3 sm:px-4 rounded-xl transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'staff'
                ? 'btn-shine bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white shadow-sm'
                : 'text-[#475569] hover:text-[#ea580c] hover:bg-[#fff4ec]'
            }`}
          >
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Staff &amp; Admin Role Delegation ({admins.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mongodb')}
            className={`py-2 px-3 sm:px-4 rounded-xl transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'mongodb'
                ? 'btn-shine bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white shadow-sm'
                : 'text-[#475569] hover:text-[#ea580c] hover:bg-[#fff4ec]'
            }`}
          >
            <Database className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>MongoDB Collections &amp; Schema</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`py-2 px-3 sm:px-4 rounded-xl transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'export'
                ? 'btn-shine bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white shadow-sm'
                : 'text-[#475569] hover:text-[#ea580c] hover:bg-[#fff4ec]'
            }`}
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Backup &amp; Data Export</span>
          </button>
        </div>

        {activeTab === 'staff' && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <UserPlus className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">Provision New Admin or Super Admin User</h3>
              </div>
              {createdBanner && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-lg flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>New Staff / Admin account provisioned successfully!</span>
                </div>
              )}
              <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-amber-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. ramesh@siddhikabel.com"
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-amber-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Security Role *</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-amber-600 focus:outline-hidden font-bold"
                  >
                    <option value="admin">Operations Admin</option>
                    <option value="super_admin">Executive Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Department</label>
                  <input
                    type="text"
                    placeholder="e.g. Cables & Lapp Division"
                    value={staffForm.department}
                    onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-amber-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="e.g. 9620000947"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-amber-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Initial Password *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:border-amber-600 focus:outline-hidden"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="btn-shine w-full py-2 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create Staff Access</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <KeyRound className="w-4 h-4 text-[#FF5900]" />
                <h3 className="text-sm font-bold text-slate-900">Change My Super Admin Password</h3>
              </div>
              {pwdChangeMsg.text && (
                <div
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
                    pwdChangeMsg.type === 'error'
                      ? 'bg-[#fff1f2] border-[#fecdd3] text-[#be123c]'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {pwdChangeMsg.text}
                </div>
              )}
              <form onSubmit={handleChangeOwnPassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Current Password *</label>
                  <input
                    type="password"
                    required
                    value={pwdChange.currentPassword}
                    onChange={(e) => setPwdChange({ ...pwdChange, currentPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#FF5900] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">New Password (min 8) *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={pwdChange.newPassword}
                    onChange={(e) => setPwdChange({ ...pwdChange, newPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#FF5900] focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Confirm New Password *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={pwdChange.confirmPassword}
                    onChange={(e) => setPwdChange({ ...pwdChange, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#FF5900] focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={pwdChangeSaving}
                    className="btn-shine w-full sm:w-auto justify-center px-5 py-2 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{pwdChangeSaving ? 'Updating...' : 'Update Super Admin Password'}</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Current Administrative Directory</h3>
              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-bold border-b border-gray-200">
                    <tr>
                      <th className="p-3">Staff ID</th>
                      <th className="p-3">Name</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Department</th>
                      <th className="p-3">Contact</th>
                      <th className="p-3 text-right">Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 font-sans">
                    {admins.map((adm) => (
                      <tr key={adm.id} className="hover:bg-gray-50">
                        <td className="p-3 font-mono font-bold text-slate-700">{adm.id}</td>
                        <td className="p-3 font-bold text-slate-900">{adm.name}</td>
                        <td className="p-3 font-mono">{adm.email}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              adm.role === 'super_admin'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-blue-100 text-blue-900 border border-blue-200'
                            }`}
                          >
                            {adm.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600">{adm.department}</td>
                        <td className="p-3 font-mono text-slate-600">{adm.phone || 'N/A'}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(adm);
                              setResetPwd('');
                              setResetMsg('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#fff1e6] hover:bg-[#FF5900] text-[#ea580c] hover:text-white border border-[#fad2af] text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Reset Password
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {resetTarget && (
                <form onSubmit={handleResetStaffPassword} className="mt-3 p-3.5 rounded-xl border border-[#fad2af] bg-[#fff8f3] flex flex-col sm:flex-row sm:items-end gap-2.5 text-xs">
                  <div className="flex-1 min-w-0">
                    <label className="font-bold text-[#0f172a] block mb-1">
                      New password for {resetTarget.email} (min 8 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetPwd}
                      onChange={(e) => setResetPwd(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#fad2af] rounded-lg focus:border-[#FF5900] focus:outline-hidden"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="submit" className="px-4 py-2 bg-[#FF5900] hover:bg-[#ea580c] text-white rounded-lg font-bold cursor-pointer">
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(null);
                        setResetPwd('');
                        setResetMsg('');
                      }}
                      className="px-3 py-2 bg-white border border-gray-300 text-slate-700 rounded-lg font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  {resetMsg && <p className="text-[11px] font-bold text-[#0f172a] sm:ml-2">{resetMsg}</p>}
                </form>
              )}
            </div>
          </div>
        )}

        {activeTab === 'mongodb' && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">MongoDB Production Database Architecture (MERN)</h3>
                <p className="text-xs text-slate-500">
                  Express + Mongoose collections for Lapp, Eaton, Partex, Mennekes &amp; Allied Products
                </p>
              </div>
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                Mongoose Schemas Ready
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                { name: 'Collection: makes', desc: 'brandKey (unique), companyName, title, tagline, about, logoUrl, primaryColor, activeInStorefront, displayOrder' },
                { name: 'Collection: make_groups', desc: 'brandKey + slug (unique), makeId, makeName, groupName, title, description, usedIn, icon, image, images[], productsCount' },
                { name: 'Collection: product_groups', desc: 'brandKey + makeGroup + slug (unique), makeName, makeGroup, name, productsCount' },
                { name: 'Collection: products', desc: 'partNo (unique), slNo, brandKey, make, makeGroup, productGroup, title, core, crossSection, colour, listPrice, priceOnRequest, discount, uom, moq, od, copper, weight, image, images[], features[], specs{}' },
                { name: 'Collection: image_assets', desc: 'filename, mimeType, size, data (Buffer), uploadedBy — served via GET /api/images/:id' },
                { name: 'Collection: customers', desc: 'customerCode (SKPL-CUST 0001), companyName, address, city, state, pincode, gstNo (sparse unique), email (unique), contactPerson, contactNumber, passwordHash, hasPassword' },
                { name: 'Collection: admin_users', desc: 'adminId (unique), name, email (unique), role (admin | super_admin), department, phone, passwordHash' },
                { name: 'Collection: quotations', desc: 'quotationNo (unique), revision, customerCode, customer snapshot, items[] (8-column), subtotal, gstAmount, roundOff, grandTotal, status' },
                { name: 'Collection: rfqs', desc: 'rfqNo (unique), customerCode, companyName, contactName, email, phone, brand, items[], notes, status' },
                { name: 'Collection: company_info', desc: 'slug (default singleton), name, shortName, tagline, address, phones[], emails[], gstNo, workingHours' }
              ].map((tbl) => (
                <div key={tbl.name} className="border border-gray-200 rounded-lg p-3 bg-gray-50 space-y-1.5">
                  <h4 className="font-bold text-slate-800 uppercase text-[11px] flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-emerald-600" />
                    {tbl.name}
                  </h4>
                  <p className="text-[11px] text-slate-600">{tbl.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Database Backup &amp; Export Center</h3>
            <p className="text-xs text-slate-500">
              Generate an immediate snapshot of all registered customer records, active quotations, and master product
              catalog.
            </p>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="btn-shine w-full sm:w-auto justify-center py-2.5 px-4 bg-gradient-to-r from-[#ff6a1a] via-[#FF5900] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Master JSON Database Export</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
