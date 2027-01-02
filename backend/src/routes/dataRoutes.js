import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import {
  Make,
  MakeGroup,
  ProductGroup,
  Product,
  ImageAsset,
  Customer,
  AdminUser,
  Quotation,
  Rfq,
  CompanyInfo
} from '../models/index.js';
import {
  requireAuth,
  requireAdmin,
  requireSuperAdmin,
  sanitizeCustomer,
  sanitizeAdmin,
  formatProduct
} from '../middleware/auth.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

function resolveBrandKey(make = '') {
  const lower = String(make || '').toLowerCase();
  if (lower.includes('lapp')) return 'lapp';
  if (lower.includes('eaton')) return 'eaton';
  if (lower.includes('partex')) return 'partex';
  if (lower.includes('mennekes')) return 'mennekes';
  if (lower.includes('allied')) return 'allied';
  return 'lapp';
}

// --- Image Upload (Admin) -> stored in MongoDB ImageAsset ---
router.post('/images/upload', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    let buffer = null;
    let mimeType = 'image/png';
    let filename = 'upload.png';

    if (req.file) {
      buffer = req.file.buffer;
      mimeType = req.file.mimetype;
      filename = req.file.originalname || filename;
    } else if (req.body?.dataUrl && String(req.body.dataUrl).startsWith('data:image/')) {
      const m = String(req.body.dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!m) return res.status(400).json({ error: 'Invalid image data URL.' });
      mimeType = m[1];
      buffer = Buffer.from(m[2], 'base64');
      filename = String(req.body.filename || filename);
    } else {
      return res.status(400).json({ error: 'Provide multipart file or image dataUrl.' });
    }

    const asset = await ImageAsset.create({
      filename,
      mimeType,
      size: buffer.length,
      data: buffer,
      uploadedBy: req.auth?.email || 'admin'
    });
    res.status(201).json({ id: asset._id.toString(), url: `/api/images/${asset._id}` });
  } catch (err) {
    next(err);
  }
});

// --- Products CRUD (Admin) ---
router.post('/products', requireAdmin, async (req, res, next) => {
  try {
    const p = req.body || {};
    const partNo = String(p.partNo || '').trim();
    if (!partNo) return res.status(400).json({ error: 'partNo is required.' });
    const make = String(p.make || 'Lapp').trim();
    const doc = await Product.findOneAndUpdate(
      { partNo },
      {
        $set: {
          partNo,
          brandKey: resolveBrandKey(make),
          make,
          makeGroup: String(p.makeGroup || '').trim(),
          productGroup: String(p.productGroup || p.makeGroup || '').trim(),
          title: String(p.title || partNo).trim(),
          subtitle: String(p.subtitle || ''),
          description: String(p.description || ''),
          core: String(p.core || ''),
          protective: String(p.protective || ''),
          crossSection: String(p.crossSection || ''),
          colour: String(p.colour || ''),
          listPrice: Number(p.listPrice || 0),
          priceOnRequest: Boolean(p.priceOnRequest),
          discount: Number(p.discount || 0),
          uom: String(p.uom || 'PC'),
          moq: Number(p.moq || 1),
          od: String(p.od || ''),
          copper: String(p.copper || ''),
          weight: String(p.weight || ''),
          stockStatus: String(p.stockStatus || 'Ex-Stock'),
          inStock: (p.stockStatus || 'Ex-Stock').toLowerCase() !== 'out of stock',
          image: String(p.image || '/assets/products/lapp_1.png'),
          images: Array.isArray(p.images) && p.images.length ? p.images : [p.image || '/assets/products/lapp_1.png'],
          features: Array.isArray(p.features) ? p.features : [],
          specs: p.specs || {}
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ product: formatProduct(doc) });
  } catch (err) {
    next(err);
  }
});

router.patch('/products/item', requireAdmin, async (req, res, next) => {
  try {
    const partNo = String(req.body?.partNo || '').trim();
    const changes = req.body?.changes || {};
    if (!partNo) return res.status(400).json({ error: 'partNo is required.' });
    const patch = {};
    if (changes.title !== undefined) patch.title = String(changes.title);
    if (changes.subtitle !== undefined) patch.subtitle = String(changes.subtitle);
    if (changes.description !== undefined) patch.description = String(changes.description);
    if (changes.listPrice !== undefined) patch.listPrice = Number(changes.listPrice || 0);
    if (changes.discount !== undefined) patch.discount = Number(changes.discount || 0);
    if (changes.priceOnRequest !== undefined) patch.priceOnRequest = Boolean(changes.priceOnRequest);
    if (changes.stockStatus !== undefined) {
      patch.stockStatus = String(changes.stockStatus);
      patch.inStock = String(changes.stockStatus).toLowerCase() !== 'out of stock';
    }
    if (changes.od !== undefined) patch.od = String(changes.od);
    if (changes.copper !== undefined) patch.copper = String(changes.copper);
    if (changes.weight !== undefined) patch.weight = String(changes.weight);
    if (changes.image !== undefined) {
      patch.image = String(changes.image);
      patch.images = Array.isArray(changes.images) && changes.images.length ? changes.images : [String(changes.image)];
    }
    const doc = await Product.findOneAndUpdate({ partNo }, { $set: patch }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product: formatProduct(doc) });
  } catch (err) {
    next(err);
  }
});

router.patch('/products/bulk', requireAdmin, async (req, res, next) => {
  try {
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const updatedProducts = [];
    const failures = [];
    for (const entry of entries) {
      try {
        const partNo = String(entry.partNo || '').trim();
        const changes = entry.changes || {};
        if (!partNo) throw new Error('Missing partNo.');
        const patch = {};
        if (changes.title !== undefined) patch.title = String(changes.title);
        if (changes.listPrice !== undefined) patch.listPrice = Number(changes.listPrice || 0);
        if (changes.discount !== undefined) patch.discount = Number(changes.discount || 0);
        if (changes.priceOnRequest !== undefined) patch.priceOnRequest = Boolean(changes.priceOnRequest);
        if (changes.stockStatus !== undefined) patch.stockStatus = String(changes.stockStatus);
        if (changes.image !== undefined) {
          patch.image = String(changes.image);
          patch.images = [String(changes.image)];
        }
        const doc = await Product.findOneAndUpdate({ partNo }, { $set: patch }, { new: true });
        if (!doc) throw new Error('Product not found in MongoDB.');
        updatedProducts.push(formatProduct(doc));
      } catch (err) {
        failures.push({ id: entry.id, partNo: entry.partNo, message: err.message });
      }
    }
    res.json({ updated: updatedProducts.length, failures, updatedProducts });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/item', requireAdmin, async (req, res, next) => {
  try {
    const partNo = String(req.query.partNo || '').trim();
    if (!partNo) return res.status(400).json({ error: 'partNo query parameter is required.' });
    const deleted = await Product.findOneAndDelete({ partNo });
    if (!deleted) return res.status(404).json({ error: 'Product not found.' });
    res.json({ ok: true, partNo });
  } catch (err) {
    next(err);
  }
});

// --- Categories CRUD (Admin) ---
router.post('/categories', requireAdmin, async (req, res, next) => {
  try {
    const c = req.body || {};
    const brandKey = String(c.brandKey || '').toLowerCase();
    const slug = String(c.id || c.slug || '').trim();
    if (!brandKey || !slug) return res.status(400).json({ error: 'brandKey and slug/id are required.' });
    const makeDoc = await Make.findOne({ brandKey }).lean();
    const doc = await MakeGroup.findOneAndUpdate(
      { brandKey, slug },
      {
        $set: {
          brandKey,
          makeId: makeDoc?._id || null,
          makeName: makeDoc?.companyName || brandKey,
          slug,
          groupName: String(c.name || c.groupName || slug).trim(),
          title: String(c.title || c.name || slug),
          description: String(c.description || ''),
          usedIn: String(c.usedIn || ''),
          icon: String(c.icon || 'Layers'),
          image: String(c.image || ''),
          images: Array.isArray(c.images) ? c.images : c.image ? [c.image] : []
        }
      },
      { upsert: true, new: true }
    );
    res.status(201).json({
      category: {
        id: doc.slug,
        name: doc.groupName,
        title: doc.title,
        description: doc.description,
        usedIn: doc.usedIn,
        icon: doc.icon,
        image: doc.image,
        images: doc.images,
        productsCount: doc.productsCount
      }
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:brandKey/:slug', requireAdmin, async (req, res, next) => {
  try {
    const brandKey = String(req.params.brandKey).toLowerCase();
    const slug = String(req.params.slug);
    const changes = req.body || {};
    const patch = {};
    if (changes.name !== undefined) patch.groupName = String(changes.name);
    if (changes.title !== undefined) patch.title = String(changes.title);
    if (changes.description !== undefined) patch.description = String(changes.description);
    if (changes.image !== undefined) {
      patch.image = String(changes.image);
      patch.images = Array.isArray(changes.images) ? changes.images : [String(changes.image)];
    }
    const doc = await MakeGroup.findOneAndUpdate({ brandKey, slug }, { $set: patch }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Category not found.' });
    res.json({
      category: {
        id: doc.slug,
        name: doc.groupName,
        title: doc.title,
        description: doc.description,
        image: doc.image,
        images: doc.images
      }
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:brandKey/:slug', requireAdmin, async (req, res, next) => {
  try {
    const brandKey = String(req.params.brandKey).toLowerCase();
    const slug = String(req.params.slug);
    await MakeGroup.findOneAndDelete({ brandKey, slug });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Customers CRUD (Admin) ---
router.get('/customers', requireAdmin, async (_req, res, next) => {
  try {
    const docs = await Customer.find({}).sort({ createdAt: -1 }).lean();
    res.json({ customers: docs.map(sanitizeCustomer) });
  } catch (err) {
    next(err);
  }
});

router.post('/customers', requireAdmin, async (req, res, next) => {
  try {
    const count = await Customer.countDocuments();
    const customerCode = req.body.id || `SKPL-CUST ${String(count + 1).padStart(4, '0')}`;
    const doc = await Customer.create({
      customerCode,
      companyName: String(req.body.companyName || '').trim(),
      address: String(req.body.address || '').trim(),
      city: String(req.body.city || '').trim(),
      state: String(req.body.state || '').trim(),
      pincode: String(req.body.pincode || '').trim(),
      gstNo: String(req.body.gstNo || '').trim().toUpperCase() || undefined,
      contactPerson: String(req.body.contactPerson || '').trim(),
      contactNumber: String(req.body.contactNumber || '').trim(),
      email: String(req.body.email || '').trim().toLowerCase(),
      hasPassword: false
    });
    res.status(201).json({ customer: sanitizeCustomer(doc) });
  } catch (err) {
    next(err);
  }
});

router.patch('/customers/:id', requireAdmin, async (req, res, next) => {
  try {
    const doc = await Customer.findOneAndUpdate(
      { customerCode: req.params.id },
      { $set: req.body || {} },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: 'Customer not found.' });
    res.json({ customer: sanitizeCustomer(doc) });
  } catch (err) {
    next(err);
  }
});

router.delete('/customers/:id', requireAdmin, async (req, res, next) => {
  try {
    await Customer.findOneAndDelete({ customerCode: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Quotations CRUD (Authenticated) ---
router.get('/quotations', requireAuth, async (req, res, next) => {
  try {
    const filter = req.auth.role === 'customer' ? { customerCode: req.auth.sub } : {};
    const quotations = await Quotation.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ quotations });
  } catch (err) {
    next(err);
  }
});

router.post('/quotations/submit', async (req, res, next) => {
  try {
    const q = req.body || {};
    const baseNo = String(q.quotationNo || `SKC/QTN/${Date.now()}`).trim();
    if (q.updateExisting && baseNo) {
      const updated = await Quotation.findOneAndUpdate(
        { quotationNo: baseNo },
        {
          $set: {
            sentVia: String(q.sentVia || ''),
            status: q.status || 'Enquiry Sent'
          }
        },
        { new: true }
      );
      if (updated) return res.status(200).json({ quotation: updated });
    }
    const exists = await Quotation.findOne({ quotationNo: baseNo }).lean();
    const quotationNo = exists ? `${baseNo}-${String(Date.now()).slice(-4)}` : baseNo;
    const doc = await Quotation.create({
      ...q,
      quotationNo,
      status: q.status || 'Enquiry Sent',
      sentVia: String(q.sentVia || ''),
      customerCode: String(q.customer?.code || q.customerCode || '')
    });
    res.status(201).json({ quotation: doc });
  } catch (err) {
    next(err);
  }
});

router.post('/quotations', requireAuth, async (req, res, next) => {
  try {
    const q = req.body || {};
    const quotationNo = String(q.quotationNo || `SKC/QTN/${Date.now()}`).trim();
    const doc = await Quotation.findOneAndUpdate(
      { quotationNo },
      {
        $set: {
          ...q,
          quotationNo,
          customerCode: req.auth.role === 'customer' ? req.auth.sub : String(q.customer?.code || q.customerCode || '')
        }
      },
      { upsert: true, new: true }
    );
    res.status(201).json({ quotation: doc });
  } catch (err) {
    next(err);
  }
});

router.patch('/quotations/item', requireAuth, async (req, res, next) => {
  try {
    const quotationNo = String(req.body?.quotationNo || '').trim();
    const changes = req.body?.changes || {};
    const filter = req.auth.role === 'customer' ? { quotationNo, customerCode: req.auth.sub } : { quotationNo };
    const doc = await Quotation.findOneAndUpdate(filter, { $set: changes }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Quotation not found.' });
    res.json({ quotation: doc });
  } catch (err) {
    next(err);
  }
});

router.delete('/quotations/item', requireAdmin, async (req, res, next) => {
  try {
    const quotationNo = String(req.query.quotationNo || '').trim();
    await Quotation.findOneAndDelete({ quotationNo });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- RFQs (Public submit, Admin read/update) ---
router.post('/rfqs', async (req, res, next) => {
  try {
    const rfqNo = String(req.body?.rfqNo || `SKC/RFQ/${Date.now()}`).trim();
    const doc = await Rfq.create({ ...req.body, rfqNo });
    res.status(201).json({ rfq: doc });
  } catch (err) {
    next(err);
  }
});

router.get('/rfqs', requireAdmin, async (_req, res, next) => {
  try {
    const rfqs = await Rfq.find({}).sort({ createdAt: -1 }).lean();
    res.json({ rfqs });
  } catch (err) {
    next(err);
  }
});

router.patch('/rfqs/item', requireAdmin, async (req, res, next) => {
  try {
    const rfqNo = String(req.body?.rfqNo || '').trim();
    const status = String(req.body?.status || '').trim();
    if (!rfqNo || !status) return res.status(400).json({ error: 'rfqNo and status are required.' });
    const doc = await Rfq.findOneAndUpdate({ rfqNo }, { $set: { status } }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Enquiry not found.' });
    res.json({ rfq: doc });
  } catch (err) {
    next(err);
  }
});

router.delete('/rfqs/item', requireAdmin, async (req, res, next) => {
  try {
    const rfqNo = String(req.query.rfqNo || '').trim();
    if (!rfqNo) return res.status(400).json({ error: 'rfqNo query parameter is required.' });
    await Rfq.findOneAndDelete({ rfqNo });
    res.json({ ok: true, rfqNo });
  } catch (err) {
    next(err);
  }
});

// --- Company Info (Admin) ---
router.patch('/company', requireAdmin, async (req, res, next) => {
  try {
    const doc = await CompanyInfo.findOneAndUpdate(
      { slug: 'default' },
      { $set: req.body || {} },
      { upsert: true, new: true }
    );
    res.json({ companyInfo: doc });
  } catch (err) {
    next(err);
  }
});

// --- Super Admin ---
router.get('/admins', requireSuperAdmin, async (_req, res, next) => {
  try {
    const docs = await AdminUser.find({}).sort({ createdAt: 1 }).lean();
    res.json({ admins: docs.map(sanitizeAdmin) });
  } catch (err) {
    next(err);
  }
});

router.post('/admins', requireSuperAdmin, async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || password.length < 8) {
      return res.status(400).json({ error: 'Valid email and password (min 8 characters) are required.' });
    }
    const count = await AdminUser.countDocuments();
    const adminId = String(req.body.id || `ADM-${String(count + 1).padStart(3, '0')}`);
    const doc = await AdminUser.create({
      adminId,
      name: String(req.body.name || '').trim(),
      email,
      role: req.body.role === 'super_admin' ? 'super_admin' : 'admin',
      department: String(req.body.department || ''),
      phone: String(req.body.phone || ''),
      passwordHash: await bcrypt.hash(password, 10)
    });
    res.status(201).json({ admin: sanitizeAdmin(doc) });
  } catch (err) {
    next(err);
  }
});

router.patch('/admins/:adminId', requireSuperAdmin, async (req, res, next) => {
  try {
    const patch = { ...(req.body || {}) };
    delete patch.passwordHash;
    if (patch.password !== undefined) {
      const nextPwd = String(patch.password || '');
      if (nextPwd.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      }
      patch.passwordHash = await bcrypt.hash(nextPwd, 10);
      delete patch.password;
    }
    const doc = await AdminUser.findOneAndUpdate({ adminId: req.params.adminId }, { $set: patch }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Admin user not found.' });
    res.json({ admin: sanitizeAdmin(doc) });
  } catch (err) {
    next(err);
  }
});

router.delete('/admins/:adminId', requireSuperAdmin, async (req, res, next) => {
  try {
    await AdminUser.findOneAndDelete({ adminId: req.params.adminId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/admins/stats', requireSuperAdmin, async (_req, res, next) => {
  try {
    const [makes, makeGroups, productGroups, products, customers, admins, quotations, rfqs, images] =
      await Promise.all([
        Make.countDocuments(),
        MakeGroup.countDocuments(),
        ProductGroup.countDocuments(),
        Product.countDocuments(),
        Customer.countDocuments(),
        AdminUser.countDocuments(),
        Quotation.countDocuments(),
        Rfq.countDocuments(),
        ImageAsset.countDocuments()
      ]);
    res.json({
      collections: { makes, make_groups: makeGroups, product_groups: productGroups, products, customers, admin_users: admins, quotations, rfqs, image_assets: images }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admins/backup', requireSuperAdmin, async (_req, res, next) => {
  try {
    const [makes, makeGroups, productGroups, products, customers, admins, quotations, rfqs, companyInfo] =
      await Promise.all([
        Make.find({}).lean(),
        MakeGroup.find({}).lean(),
        ProductGroup.find({}).lean(),
        Product.find({}).lean(),
        Customer.find({}).select('-passwordHash -resetTokenHash').lean(),
        AdminUser.find({}).select('-passwordHash').lean(),
        Quotation.find({}).lean(),
        Rfq.find({}).lean(),
        CompanyInfo.find({}).lean()
      ]);
    res.json({
      exportedAt: new Date().toISOString(),
      makes,
      make_groups: makeGroups,
      product_groups: productGroups,
      products,
      customers,
      admin_users: admins,
      quotations,
      rfqs,
      company_info: companyInfo
    });
  } catch (err) {
    next(err);
  }
});

export default router;
