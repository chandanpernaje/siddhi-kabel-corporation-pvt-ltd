import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Customer, AdminUser } from '../models/index.js';
import { signAuthToken, requireAuth, requireAdmin, sanitizeCustomer, sanitizeAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    if (req.auth.role === 'customer') {
      const cust = await Customer.findOne({ customerCode: req.auth.sub }).lean();
      if (!cust) return res.status(401).json({ error: 'Account not found.' });
      return res.json({ role: 'customer', user: sanitizeCustomer(cust) });
    }
    const adm = await AdminUser.findOne({ adminId: req.auth.sub }).lean();
    if (!adm) return res.status(401).json({ error: 'Admin account not found.' });
    return res.json({ role: adm.role, admin: sanitizeAdmin(adm) });
  } catch (err) {
    next(err);
  }
});

router.post('/customer/register', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const companyName = String(req.body.companyName || '').trim();
    const address = String(req.body.address || '').trim();
    const contactPerson = String(req.body.contactPerson || '').trim();
    const contactNumber = String(req.body.contactNumber || '').trim();
    const gstNo = String(req.body.gstNo || req.body.gstNumber || '').trim().toUpperCase() || undefined;
    const password = req.body.password ? String(req.body.password) : '';

    if (!email || !companyName || !address || !contactPerson || !contactNumber) {
      return res.status(400).json({ error: 'Missing required registration fields.' });
    }
    if (await Customer.findOne({ email }).lean()) {
      return res.status(409).json({ error: `An account with email ${email} already exists.` });
    }
    if (gstNo && (await Customer.findOne({ gstNo }).lean())) {
      return res.status(409).json({ error: `GST Number ${gstNo} is already registered.` });
    }

    const count = await Customer.countDocuments();
    const customerCode = `SKPL-CUST ${String(count + 1).padStart(4, '0')}`;
    const hasPassword = password.length >= 6;
    const passwordHash = hasPassword ? await bcrypt.hash(password, 10) : '';

    const doc = await Customer.create({
      customerCode,
      companyName,
      address,
      city: String(req.body.city || 'Bengaluru').trim(),
      state: String(req.body.state || 'Karnataka').trim(),
      pincode: String(req.body.pincode || '').trim(),
      gstNo,
      contactPerson,
      contactNumber,
      email,
      passwordHash,
      hasPassword
    });

    const token = signAuthToken({ sub: doc.customerCode, role: 'customer', email: doc.email });
    res.status(201).json({ token, customer: sanitizeCustomer(doc) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Duplicate email or GST number.' });
    next(err);
  }
});

router.post('/customer/set-password', requireAuth, async (req, res, next) => {
  try {
    if (req.auth?.role !== 'customer') {
      return res.status(403).json({ error: 'Customer session required.' });
    }
    const password = String(req.body.password || '');
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
    const cust = await Customer.findOne({ customerCode: req.auth.sub });
    if (!cust) return res.status(404).json({ error: 'Customer account not found.' });
    if (cust.hasPassword) {
      return res.status(409).json({ error: 'Password already set. Use Change Password instead.' });
    }
    cust.passwordHash = await bcrypt.hash(password, 10);
    cust.hasPassword = true;
    await cust.save();

    const token = signAuthToken({ sub: cust.customerCode, role: 'customer', email: cust.email });
    res.json({ token, customer: sanitizeCustomer(cust) });
  } catch (err) {
    next(err);
  }
});

router.post('/customer/change-password', requireAuth, async (req, res, next) => {
  try {
    if (req.auth?.role !== 'customer') {
      return res.status(403).json({ error: 'Customer session required.' });
    }
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!currentPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Current password and new password (min 8 characters) are required.' });
    }
    const cust = await Customer.findOne({ customerCode: req.auth.sub });
    if (!cust || !cust.passwordHash) return res.status(404).json({ error: 'Customer account not found.' });
    const ok = await bcrypt.compare(currentPassword, cust.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect.' });
    cust.passwordHash = await bcrypt.hash(newPassword, 10);
    cust.hasPassword = true;
    await cust.save();
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/change-password', requireAdmin, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!currentPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Current password and new password (min 8 characters) are required.' });
    }
    const adm = await AdminUser.findOne({ adminId: req.auth.sub, isActive: { $ne: false } });
    if (!adm || !adm.passwordHash) return res.status(404).json({ error: 'Admin account not found.' });
    const ok = await bcrypt.compare(currentPassword, adm.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect.' });
    adm.passwordHash = await bcrypt.hash(newPassword, 10);
    await adm.save();
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/customer/login', async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || req.body.email || '').trim();
    const password = String(req.body.password || '');
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email / Customer ID and password are required.' });
    }
    const cust = await Customer.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { customerCode: identifier },
        { gstNo: identifier.toUpperCase() }
      ]
    });
    if (!cust || !cust.hasPassword || !cust.passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials or password not set yet.' });
    }
    const ok = await bcrypt.compare(password, cust.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials.' });

    const token = signAuthToken({ sub: cust.customerCode, role: 'customer', email: cust.email });
    res.json({ token, customer: sanitizeCustomer(cust) });
  } catch (err) {
    next(err);
  }
});

router.post('/customer/forgot-password', async (req, res, next) => {
  try {
    const companyName = String(req.body.companyName || '').trim();
    const gstNo = String(req.body.gstNo || req.body.gstNumber || '').trim().toUpperCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const query = email ? { email } : { gstNo, companyName: new RegExp(`^${companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
    const cust = await Customer.findOne(query);
    if (!cust) return res.status(404).json({ error: 'No matching customer account found.' });

    const rawToken = crypto.randomBytes(24).toString('hex');
    cust.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    cust.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await cust.save();

    res.json({
      ok: true,
      email: cust.email,
      message: 'Reset token issued (expires in 30 minutes).',
      ...(process.env.NODE_ENV !== 'production' ? { resetToken: rawToken } : {})
    });
  } catch (err) {
    next(err);
  }
});

router.post('/customer/reset-password', async (req, res, next) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');
    if (!token || password.length < 6) {
      return res.status(400).json({ error: 'Valid reset token and password (min 6 chars) required.' });
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const cust = await Customer.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() }
    });
    if (!cust) return res.status(400).json({ error: 'Reset token is invalid or expired.' });

    cust.passwordHash = await bcrypt.hash(password, 10);
    cust.hasPassword = true;
    cust.resetTokenHash = '';
    cust.resetTokenExpires = null;
    await cust.save();

    const jwtToken = signAuthToken({ sub: cust.customerCode, role: 'customer', email: cust.email });
    res.json({ token: jwtToken, customer: sanitizeCustomer(cust) });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || req.body.identifier || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const adm = await AdminUser.findOne({ email, isActive: { $ne: false } });
    if (!adm) return res.status(401).json({ error: 'Invalid admin credentials.' });
    const ok = await bcrypt.compare(password, adm.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid admin credentials.' });

    const token = signAuthToken({ sub: adm.adminId, role: adm.role, email: adm.email });
    res.json({ token, admin: sanitizeAdmin(adm) });
  } catch (err) {
    next(err);
  }
});

export default router;
