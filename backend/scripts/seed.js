import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import {
  Make,
  MakeGroup,
  ProductGroup,
  Product,
  Customer,
  AdminUser,
  Quotation,
  CompanyInfo
} from '../src/models/index.js';
import { companyInfo as defaultCompanyInfo, initialBrandCategories } from '../../frontend/src/data/brandCategories.js';
import { curatedExtraProducts, defaultAdmins, defaultCustomers, defaultQuotation, excludedPartNos } from '../../frontend/src/data/defaults.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

function resolveBrandKey(make = '') {
  const lower = String(make || '').toLowerCase();
  if (lower.includes('lapp')) return 'lapp';
  if (lower.includes('eaton')) return 'eaton';
  if (lower.includes('partex')) return 'partex';
  if (lower.includes('mennekes')) return 'mennekes';
  if (lower.includes('allied')) return 'allied';
  return 'lapp';
}

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'general';
}

function buildMasterCatalog() {
  const qpCatalog = readJson('frontend/src/data/qpCatalog.json');
  const eatonCatalog = readJson('frontend/src/data/eatonCatalog.json');
  const lappCableSpecs = readJson('frontend/src/data/lappCableSpecs.json');
  const mennekesDetails = readJson('frontend/src/data/mennekesDetails.json');
  const partexFamilies = readJson('frontend/src/data/partexFamilies.json');
  const partexProductMap = readJson('frontend/src/data/partexProductMap.json');

  const isExcluded = (p) => excludedPartNos.has(String(p?.partNo || ''));
  const filteredQp = qpCatalog.filter((item) => !isExcluded(item));
  const qpPartSet = new Set(filteredQp.map((i) => i.partNo));
  const eatonPartSet = new Set(eatonCatalog.map((i) => i.partNo));
  const enrichedBrands = new Set(['lapp', 'partex', 'mennekes']);

  const enrichedQp = filteredQp.map((item) => {
    const makeLower = String(item.make || '').toLowerCase();
    if (makeLower === 'lapp') {
      const spec = lappCableSpecs[String(item.partNo || '').trim()];
      if (spec) {
        return {
          ...item,
          od: spec.od || item.od,
          copper: spec.copper || item.copper,
          weight: spec.weight || item.weight
        };
      }
      return item;
    }
    if (makeLower === 'partex') {
      const mapEntry = partexProductMap[item.partNo];
      const family = mapEntry ? partexFamilies[mapEntry.categoryId] : null;
      if (!family) return item;
      const isRibbon = mapEntry.categoryId === '0aw';
      const variantSpecs = mapEntry.variantName ? family.variants?.[mapEntry.variantName] : null;
      return {
        ...item,
        ...(isRibbon ? { makeGroup: 'Marking Machines' } : {}),
        productGroup: isRibbon ? 'Ribbons' : family.title || item.productGroup,
        description: family.description || item.description,
        features: family.features?.length ? family.features : item.features || [],
        image: family.image || item.image,
        images: family.image ? [family.image] : item.images,
        manufacturerCategoryId: mapEntry.categoryId,
        manufacturerFamilyTitle: family.title,
        manufacturerVariantName: mapEntry.variantName || '',
        manufacturerSourceUrl: family.sourceUrl || '',
        specs: { ...item.specs, ...family.specs, ...(variantSpecs || {}) }
      };
    }
    if (makeLower === 'mennekes') {
      const detail = mennekesDetails[item.partNo];
      if (!detail) return item;
      return {
        ...item,
        ...detail,
        image: detail.image || item.image,
        images: detail.image ? [detail.image] : item.images,
        specs: { ...item.specs, ...detail.specs }
      };
    }
    return item;
  });

  return [
    ...enrichedQp,
    ...eatonCatalog.filter((item) => !qpPartSet.has(item.partNo)),
    ...curatedExtraProducts.filter(
      (item) =>
        !qpPartSet.has(item.partNo) &&
        !eatonPartSet.has(item.partNo) &&
        !enrichedBrands.has(String(item.make || '').toLowerCase())
    )
  ].filter((item) => !isExcluded(item));
}

async function seed() {
  await connectDB();

  // 1. Makes
  const makeDefs = [
    { brandKey: 'lapp', companyName: 'Lapp', title: 'LAPP INDIA', logoUrl: '/assets/logos/lapp_original.png', primaryColor: '#FF5900', activeInStorefront: true, displayOrder: 1 },
    { brandKey: 'eaton', companyName: 'Eaton', title: 'EATON CORPORATION', logoUrl: '/assets/logos/eaton_clean.png', primaryColor: '#0065B3', activeInStorefront: true, displayOrder: 2 },
    { brandKey: 'partex', companyName: 'Partex', title: 'PARTEX MARKING SYSTEMS', logoUrl: '/assets/logos/partex_clean.png', primaryColor: '#334155', activeInStorefront: true, displayOrder: 3 },
    { brandKey: 'mennekes', companyName: 'Mennekes', title: 'MENNEKES', logoUrl: '/assets/logos/mennekes_clean.png', primaryColor: '#D71920', activeInStorefront: true, displayOrder: 4 },
    { brandKey: 'allied', companyName: 'Allied Products', title: 'SIDDHI ALLIED PRODUCTS & SERVICES', logoUrl: '/assets/logos/allied_clean.png', primaryColor: '#7E22CE', activeInStorefront: false, displayOrder: 5 }
  ];
  const makeIdByKey = {};
  for (const m of makeDefs) {
    const doc = await Make.findOneAndUpdate({ brandKey: m.brandKey }, { $set: m }, { upsert: true, new: true });
    makeIdByKey[m.brandKey] = doc._id;
  }
  console.log(`[Seed] makes: ${makeDefs.length}`);

  // 2. Make Groups (Categories)
  let mgCount = 0;
  for (const [brandKey, list] of Object.entries(initialBrandCategories)) {
    const makeDef = makeDefs.find((x) => x.brandKey === brandKey);
    for (let i = 0; i < list.length; i++) {
      const cat = list[i];
      await MakeGroup.findOneAndUpdate(
        { brandKey, slug: cat.id },
        {
          $set: {
            brandKey,
            makeId: makeIdByKey[brandKey] || null,
            makeName: makeDef?.companyName || brandKey,
            slug: cat.id,
            groupName: cat.name,
            title: cat.title || cat.name,
            description: cat.description || '',
            usedIn: cat.usedIn || '',
            icon: cat.icon || 'Layers',
            productsCount: Number(cat.productsCount || 0),
            displayOrder: i + 1
          }
        },
        { upsert: true }
      );
      mgCount++;
    }
  }
  console.log(`[Seed] make_groups: ${mgCount}`);

  // 3. Products + Product Groups
  const catalog = buildMasterCatalog();
  const productOps = catalog.map((item, idx) => {
    const partNo = String(item.partNo || '').trim();
    const make = String(item.make || 'Lapp').trim();
    return {
      updateOne: {
        filter: { partNo },
        update: {
          $set: {
            slNo: Number(item.slNo || idx + 1),
            partNo,
            brandKey: resolveBrandKey(make),
            make,
            makeGroup: String(item.makeGroup || '').trim(),
            productGroup: String(item.productGroup || item.makeGroup || '').trim(),
            title: String(item.title || partNo),
            subtitle: String(item.subtitle || ''),
            description: String(item.description || ''),
            core: String(item.core || ''),
            protective: String(item.protective || ''),
            crossSection: String(item.crossSection || ''),
            colour: String(item.colour || ''),
            listPrice: Number(item.listPrice || 0),
            priceOnRequest: Boolean(item.priceOnRequest),
            discount: Number(item.discount || 0),
            uom: String(item.uom || 'M'),
            moq: Number(item.moq || 1),
            od: String(item.od || ''),
            copper: String(item.copper || ''),
            weight: String(item.weight || ''),
            stockStatus: String(item.stockStatus || 'Ex-Stock'),
            inStock: item.inStock !== false,
            image: String(item.image || '/assets/products/lapp_1.png'),
            images: Array.isArray(item.images) && item.images.length ? item.images : [item.image || '/assets/products/lapp_1.png'],
            features: Array.isArray(item.features) ? item.features : [],
            specs: item.specs || {},
            manufacturerCategoryId: String(item.manufacturerCategoryId || ''),
            manufacturerFamilyTitle: String(item.manufacturerFamilyTitle || ''),
            manufacturerVariantGroup: String(item.manufacturerVariantGroup || ''),
            manufacturerVariantName: String(item.manufacturerVariantName || ''),
            manufacturerMarkerSeries: String(item.manufacturerMarkerSeries || ''),
            manufacturerMarkerCharacter: String(item.manufacturerMarkerCharacter || ''),
            manufacturerMarkerPack: String(item.manufacturerMarkerPack || ''),
            manufacturerSourceUrl: String(item.manufacturerSourceUrl || '')
          }
        },
        upsert: true
      }
    };
  });

  const BATCH = 500;
  for (let i = 0; i < productOps.length; i += BATCH) {
    await Product.bulkWrite(productOps.slice(i, i + BATCH), { ordered: false });
  }
  console.log(`[Seed] products: ${productOps.length}`);

  const pgAgg = new Map();
  for (const item of catalog) {
    const brandKey = resolveBrandKey(item.make);
    const makeGroup = String(item.makeGroup || '').trim();
    const pgName = String(item.productGroup || makeGroup).trim();
    if (!pgName) continue;
    const key = `${brandKey}||${makeGroup}||${slugify(pgName)}`;
    const prev = pgAgg.get(key) || { brandKey, makeName: item.make, makeGroup, name: pgName, slug: slugify(pgName), productsCount: 0 };
    prev.productsCount += 1;
    pgAgg.set(key, prev);
  }
  const pgOps = [...pgAgg.values()].map((pg) => ({
    updateOne: {
      filter: { brandKey: pg.brandKey, makeGroup: pg.makeGroup, slug: pg.slug },
      update: { $set: pg },
      upsert: true
    }
  }));
  await ProductGroup.bulkWrite(pgOps, { ordered: false });
  console.log(`[Seed] product_groups: ${pgOps.length}`);

  // 4. Admins (hashed passwords via bcryptjs; never use weak defaults)
  const defaultAdminPwd = process.env.SEED_ADMIN_PASSWORD;
  if (!defaultAdminPwd || defaultAdminPwd.length < 8) {
    throw new Error('Set SEED_ADMIN_PASSWORD (min 8 chars) in backend/.env before running seed.');
  }
  for (const adm of defaultAdmins) {
    const passwordHash = await bcrypt.hash(String(defaultAdminPwd), 10);
    await AdminUser.findOneAndUpdate(
      { adminId: adm.id },
      {
        $set: {
          adminId: adm.id,
          name: adm.name,
          email: adm.email.toLowerCase(),
          role: adm.role,
          department: adm.department || '',
          phone: adm.phone || '',
          passwordHash,
          isActive: true
        }
      },
      { upsert: true }
    );
  }
  console.log(`[Seed] admin_users: ${defaultAdmins.length}`);

  // 5. Customers (hashed passwords; never use weak defaults)
  const defaultCustPwd = process.env.SEED_CUSTOMER_PASSWORD;
  if (!defaultCustPwd || defaultCustPwd.length < 8) {
    throw new Error('Set SEED_CUSTOMER_PASSWORD (min 8 chars) in backend/.env before running seed.');
  }
  for (const cust of defaultCustomers) {
    const passwordHash = cust.hasPassword ? await bcrypt.hash(defaultCustPwd, 10) : '';
    await Customer.findOneAndUpdate(
      { customerCode: cust.id },
      {
        $set: {
          customerCode: cust.id,
          companyName: cust.companyName,
          address: cust.address || '',
          city: cust.city || '',
          state: cust.state || '',
          pincode: cust.pincode || '',
          gstNo: cust.gstNo ? String(cust.gstNo).toUpperCase() : undefined,
          contactPerson: cust.contactPerson || '',
          contactNumber: cust.contactNumber || '',
          email: cust.email.toLowerCase(),
          passwordHash,
          hasPassword: Boolean(cust.hasPassword)
        }
      },
      { upsert: true }
    );
  }
  console.log(`[Seed] customers: ${defaultCustomers.length}`);

  // 6. Default Quotation
  const qItems = (defaultQuotation.items || []).map((it) => {
    const qty = Number(it.req || it.qty || 1);
    const price = Number(it.price || 0);
    return {
      slNo: it.slNo,
      partNo: it.partNo,
      image: it.image || '',
      description: it.description || '',
      qty,
      req: qty,
      moq: Number(it.moq || 1),
      uom: it.uom || 'M',
      price,
      discountPct: Number(it.discountPct || 0),
      amount: Math.round(qty * price * 100) / 100,
      details: it.details || '',
      stockStatus: it.stockStatus || ''
    };
  });
  const subtotal = Math.round(qItems.reduce((acc, x) => acc + x.amount, 0) * 100) / 100;
  const gstAmount = Math.round(subtotal * 0.18 * 100) / 100;
  const exactTotal = subtotal + gstAmount;
  const grandTotal = Math.round(exactTotal);
  const roundOff = Math.round((grandTotal - exactTotal) * 100) / 100;

  await Quotation.findOneAndUpdate(
    { quotationNo: defaultQuotation.quotationNo },
    {
      $set: {
        quotationNo: defaultQuotation.quotationNo,
        revision: defaultQuotation.revision || 1,
        quotationDate: defaultQuotation.quotationDate || '',
        enquiryDate: defaultQuotation.enquiryDate || '',
        customerCode: defaultQuotation.customer?.code || '',
        customer: defaultQuotation.customer || {},
        productsBrand: defaultQuotation.productsBrand || '',
        otherTerms: defaultQuotation.otherTerms || '',
        payment: defaultQuotation.payment || '',
        status: defaultQuotation.status || 'Open',
        subtotal,
        gstAmount,
        roundOff,
        grandTotal,
        items: qItems
      }
    },
    { upsert: true }
  );
  console.log('[Seed] quotations: 1');

  // 7. Company Info
  await CompanyInfo.findOneAndUpdate(
    { slug: 'default' },
    {
      $set: {
        slug: 'default',
        name: defaultCompanyInfo.name || 'Siddhi Kabel Corporation Pvt Ltd',
        shortName: defaultCompanyInfo.shortName || 'Siddhi Kabel',
        tagline: defaultCompanyInfo.tagline || '',
        address: defaultCompanyInfo.address || '',
        city: defaultCompanyInfo.city || 'Bengaluru',
        state: defaultCompanyInfo.state || 'Karnataka',
        phones: defaultCompanyInfo.phones || [],
        emails: defaultCompanyInfo.emails || [],
        gstNo: defaultCompanyInfo.gstNo || defaultCompanyInfo.gst || '',
        workingHours: defaultCompanyInfo.workingHours || '',
        extra: defaultCompanyInfo
      }
    },
    { upsert: true }
  );
  console.log('[Seed] company_info: 1');

  await disconnectDB();
  console.log('[Seed] Complete!');
}

seed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
