import jwt from 'jsonwebtoken';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev-only-change-in-production-siddhi-kabel-secret';
}

export function signAuthToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

export function parseBearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return '';
}

export function requireAuth(req, res, next) {
  try {
    const token = parseBearerToken(req);
    if (!token) return res.status(401).json({ error: 'Authentication required.' });
    req.auth = jwt.verify(token, getJwtSecret());
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireAdmin(req, res, next) {
  return requireAuth(req, res, () => {
    if (!['admin', 'super_admin'].includes(req.auth?.role)) {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    return next();
  });
}

export function requireSuperAdmin(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.auth?.role !== 'super_admin') {
      return res.status(403).json({ error: 'Super Admin access required.' });
    }
    return next();
  });
}

export function sanitizeCustomer(doc) {
  if (!doc) return null;
  const o = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: o.customerCode,
    code: o.customerCode,
    companyName: o.companyName,
    address: o.address,
    city: o.city,
    state: o.state,
    pincode: o.pincode,
    gstNo: o.gstNo || '',
    contactPerson: o.contactPerson,
    contactNumber: o.contactNumber,
    email: o.email,
    hasPassword: Boolean(o.hasPassword),
    isActive: o.isActive !== false,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt
  };
}

export function sanitizeAdmin(doc) {
  if (!doc) return null;
  const o = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: o.adminId,
    name: o.name,
    email: o.email,
    role: o.role,
    department: o.department || '',
    phone: o.phone || '',
    isActive: o.isActive !== false,
    createdAt: o.createdAt
  };
}

export function formatProduct(doc) {
  if (!doc) return null;
  const o = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: `mdb-${o.partNo}`,
    slNo: o.slNo,
    make: o.make,
    brandKey: o.brandKey,
    makeGroup: o.makeGroup,
    productGroup: o.productGroup,
    partNo: o.partNo,
    title: o.title,
    subtitle: o.subtitle || '',
    description: o.description || '',
    core: o.core || '',
    protective: o.protective || '',
    crossSection: o.crossSection || '',
    colour: o.colour || '',
    listPrice: Number(o.listPrice || 0),
    priceOnRequest: Boolean(o.priceOnRequest),
    discount: Number(o.discount || 0),
    uom: o.uom || 'M',
    moq: Number(o.moq || 1),
    od: o.od || '',
    copper: o.copper || '',
    weight: o.weight || '',
    stockStatus: o.stockStatus || 'Ex-Stock',
    inStock: o.inStock !== false,
    image: o.image || '/assets/products/lapp_1.png',
    images: Array.isArray(o.images) && o.images.length > 0 ? o.images : [o.image || '/assets/products/lapp_1.png'],
    features: Array.isArray(o.features) ? o.features : [],
    specs: o.specs || {},
    ...(o.manufacturerCategoryId ? { manufacturerCategoryId: o.manufacturerCategoryId } : {}),
    ...(o.manufacturerFamilyTitle ? { manufacturerFamilyTitle: o.manufacturerFamilyTitle } : {}),
    ...(o.manufacturerVariantGroup ? { manufacturerVariantGroup: o.manufacturerVariantGroup } : {}),
    ...(o.manufacturerVariantName ? { manufacturerVariantName: o.manufacturerVariantName } : {}),
    ...(o.manufacturerMarkerSeries ? { manufacturerMarkerSeries: o.manufacturerMarkerSeries } : {}),
    ...(o.manufacturerMarkerCharacter ? { manufacturerMarkerCharacter: o.manufacturerMarkerCharacter } : {}),
    ...(o.manufacturerMarkerPack ? { manufacturerMarkerPack: o.manufacturerMarkerPack } : {}),
    ...(o.manufacturerSourceUrl ? { manufacturerSourceUrl: o.manufacturerSourceUrl } : {}),
    updatedAt: o.updatedAt
  };
}
