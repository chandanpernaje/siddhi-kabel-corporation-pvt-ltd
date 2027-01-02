import { Router } from 'express';
import mongoose from 'mongoose';
import { Make, MakeGroup, ProductGroup, Product, CompanyInfo, ImageAsset } from '../models/index.js';
import { formatProduct } from '../middleware/auth.js';

const router = Router();

router.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  res.json({
    ok: true,
    service: 'siddhi-kabel-api',
    database: readyState === 1 ? 'connected' : readyState === 2 ? 'connecting' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

router.get('/makes', async (_req, res, next) => {
  try {
    const makes = await Make.find({}).sort({ displayOrder: 1, companyName: 1 }).lean();
    res.json({ makes });
  } catch (err) {
    next(err);
  }
});

router.get('/product-groups', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.brandKey) filter.brandKey = String(req.query.brandKey).toLowerCase();
    if (req.query.makeGroup) filter.makeGroup = String(req.query.makeGroup);
    const productGroups = await ProductGroup.find(filter).sort({ brandKey: 1, name: 1 }).lean();
    res.json({ productGroups });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const rows = await MakeGroup.find({}).sort({ brandKey: 1, displayOrder: 1, groupName: 1 }).lean();
    const brandCategories = {};
    for (const row of rows) {
      if (!brandCategories[row.brandKey]) brandCategories[row.brandKey] = [];
      brandCategories[row.brandKey].push({
        id: row.slug,
        name: row.groupName,
        title: row.title || row.groupName,
        description: row.description || '',
        usedIn: row.usedIn || '',
        icon: row.icon || 'Layers',
        productsCount: Number(row.productsCount || 0),
        ...(row.image ? { image: row.image } : {}),
        ...(Array.isArray(row.images) && row.images.length ? { images: row.images } : {})
      });
    }
    res.json({ brandCategories });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
    const limit = Math.min(2000, Math.max(1, parseInt(req.query.limit, 10) || 1500));
    const filter = {};

    if (req.query.brand) filter.brandKey = String(req.query.brand).toLowerCase();
    if (req.query.makeGroup) filter.makeGroup = String(req.query.makeGroup);
    if (req.query.productGroup) filter.productGroup = String(req.query.productGroup);
    if (req.query.since) {
      const dt = new Date(String(req.query.since));
      if (!Number.isNaN(dt.getTime())) filter.updatedAt = { $gte: dt };
    }
    if (req.query.q) {
      const q = String(req.query.q).trim();
      if (q) {
        const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ partNo: rx }, { title: rx }, { productGroup: rx }, { makeGroup: rx }, { make: rx }];
      }
    }

    const [total, docs] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter).sort({ slNo: 1, partNo: 1 }).skip(offset).limit(limit).lean()
    ]);

    res.json({
      total,
      offset,
      limit,
      items: docs.map(formatProduct)
    });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:partNo', async (req, res, next) => {
  try {
    const doc = await Product.findOne({ partNo: String(req.params.partNo).trim() }).lean();
    if (!doc) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product: formatProduct(doc) });
  } catch (err) {
    next(err);
  }
});

router.get('/company', async (_req, res, next) => {
  try {
    const doc = await CompanyInfo.findOne({ slug: 'default' }).lean();
    if (!doc) return res.json({ companyInfo: null });
    res.json({
      companyInfo: {
        name: doc.name,
        shortName: doc.shortName,
        tagline: doc.tagline,
        address: doc.address,
        city: doc.city,
        state: doc.state,
        phones: doc.phones,
        emails: doc.emails,
        gstNo: doc.gstNo,
        workingHours: doc.workingHours,
        ...(doc.extra || {})
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/images/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid image ID.' });
    }
    const asset = await ImageAsset.findById(id).lean();
    if (!asset) return res.status(404).json({ error: 'Image not found.' });
    res.set('Content-Type', asset.mimeType || 'image/png');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(asset.data.buffer ? Buffer.from(asset.data.buffer) : asset.data);
  } catch (err) {
    next(err);
  }
});

export default router;
