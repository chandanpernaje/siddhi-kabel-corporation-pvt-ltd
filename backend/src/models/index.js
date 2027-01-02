import mongoose from 'mongoose';

const { Schema } = mongoose;

const MakeSchema = new Schema(
  {
    brandKey: { type: String, required: true, unique: true, lowercase: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    title: { type: String, default: '' },
    tagline: { type: String, default: '' },
    about: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    primaryColor: { type: String, default: '#FF5900' },
    activeInStorefront: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 }
  },
  { timestamps: true, collection: 'makes' }
);

const MakeGroupSchema = new Schema(
  {
    brandKey: { type: String, required: true, lowercase: true, trim: true, index: true },
    makeId: { type: Schema.Types.ObjectId, ref: 'Make', default: null },
    makeName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    groupName: { type: String, required: true, trim: true },
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    usedIn: { type: String, default: '' },
    icon: { type: String, default: 'Layers' },
    image: { type: String, default: '' },
    images: { type: [String], default: [] },
    productsCount: { type: Number, default: 0 },
    displayOrder: { type: Number, default: 0 }
  },
  { timestamps: true, collection: 'make_groups' }
);
MakeGroupSchema.index({ brandKey: 1, slug: 1 }, { unique: true });

const ProductGroupSchema = new Schema(
  {
    brandKey: { type: String, required: true, lowercase: true, trim: true, index: true },
    makeName: { type: String, required: true, trim: true },
    makeGroup: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    productsCount: { type: Number, default: 0 }
  },
  { timestamps: true, collection: 'product_groups' }
);
ProductGroupSchema.index({ brandKey: 1, makeGroup: 1, slug: 1 }, { unique: true });

const ProductSchema = new Schema(
  {
    slNo: { type: Number, index: true },
    partNo: { type: String, required: true, unique: true, trim: true },
    brandKey: { type: String, required: true, lowercase: true, trim: true, index: true },
    make: { type: String, required: true, trim: true, index: true },
    makeGroup: { type: String, required: true, trim: true, index: true },
    productGroup: { type: String, default: '', trim: true, index: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '' },
    description: { type: String, default: '' },
    core: { type: String, default: '' },
    protective: { type: String, default: '' },
    crossSection: { type: String, default: '' },
    colour: { type: String, default: '' },
    listPrice: { type: Number, default: 0 },
    priceOnRequest: { type: Boolean, default: false },
    discount: { type: Number, default: 0 },
    uom: { type: String, default: 'M' },
    moq: { type: Number, default: 1 },
    od: { type: String, default: '' },
    copper: { type: String, default: '' },
    weight: { type: String, default: '' },
    stockStatus: { type: String, default: 'Ex-Stock' },
    inStock: { type: Boolean, default: true },
    image: { type: String, default: '/assets/products/lapp_1.png' },
    images: { type: [String], default: [] },
    features: { type: [String], default: [] },
    specs: { type: Schema.Types.Mixed, default: {} },
    manufacturerCategoryId: { type: String, default: '' },
    manufacturerFamilyTitle: { type: String, default: '' },
    manufacturerVariantGroup: { type: String, default: '' },
    manufacturerVariantName: { type: String, default: '' },
    manufacturerMarkerSeries: { type: String, default: '' },
    manufacturerMarkerCharacter: { type: String, default: '' },
    manufacturerMarkerPack: { type: String, default: '' },
    manufacturerSourceUrl: { type: String, default: '' }
  },
  { timestamps: true, collection: 'products' }
);
ProductSchema.index({ title: 'text', partNo: 'text', productGroup: 'text', makeGroup: 'text', make: 'text' });

const ImageAssetSchema = new Schema(
  {
    filename: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
    uploadedBy: { type: String, default: 'admin' }
  },
  { timestamps: true, collection: 'image_assets' }
);

const CustomerSchema = new Schema(
  {
    customerCode: { type: String, required: true, unique: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    gstNo: { type: String, trim: true, uppercase: true, default: undefined },
    contactPerson: { type: String, default: '' },
    contactNumber: { type: String, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    hasPassword: { type: Boolean, default: false },
    resetTokenHash: { type: String, default: '' },
    resetTokenExpires: { type: Date, default: null },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'customers' }
);
CustomerSchema.index({ gstNo: 1 }, { unique: true, sparse: true });

const AdminUserSchema = new Schema(
  {
    adminId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ['admin', 'super_admin'], default: 'admin', required: true },
    department: { type: String, default: '' },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'admin_users' }
);

const QuotationItemSchema = new Schema(
  {
    slNo: { type: Number, required: true },
    partNo: { type: String, required: true, trim: true },
    image: { type: String, default: '' },
    description: { type: String, default: '' },
    qty: { type: Number, default: 1 },
    req: { type: Number, default: 1 },
    moq: { type: Number, default: 1 },
    uom: { type: String, default: 'M' },
    price: { type: Number, default: 0 },
    discountPct: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    details: { type: String, default: '' },
    stockStatus: { type: String, default: '' }
  },
  { _id: false }
);

const QuotationSchema = new Schema(
  {
    quotationNo: { type: String, required: true, unique: true, trim: true },
    revision: { type: Number, default: 1 },
    quotationDate: { type: String, default: '' },
    enquiryDate: { type: String, default: '' },
    customerCode: { type: String, default: '', index: true },
    customer: { type: Schema.Types.Mixed, default: {} },
    productsBrand: { type: String, default: '' },
    otherTerms: { type: String, default: '' },
    payment: { type: String, default: '' },
    status: { type: String, default: 'Open', index: true },
    sentVia: { type: String, default: '' },
    subtotal: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    items: { type: [QuotationItemSchema], default: [] }
  },
  { timestamps: true, collection: 'quotations' }
);

const RfqSchema = new Schema(
  {
    rfqNo: { type: String, required: true, unique: true, trim: true },
    source: { type: String, default: 'Bulk RFQ' },
    customerCode: { type: String, default: '', index: true },
    companyName: { type: String, default: '' },
    contactName: { type: String, default: '' },
    contact: { type: String, default: '' },
    email: { type: String, default: '', lowercase: true, trim: true },
    phone: { type: String, default: '' },
    brand: { type: String, default: '' },
    quotationNo: { type: String, default: '' },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    items: { type: [Schema.Types.Mixed], default: [] },
    status: { type: String, default: 'New', index: true }
  },
  { timestamps: true, collection: 'rfqs' }
);

const CompanyInfoSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, default: 'default' },
    name: { type: String, default: 'Siddhi Kabel Corporation Pvt Ltd' },
    shortName: { type: String, default: 'Siddhi Kabel' },
    tagline: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: 'Bengaluru' },
    state: { type: String, default: 'Karnataka' },
    phones: { type: [String], default: [] },
    emails: { type: [String], default: [] },
    gstNo: { type: String, default: '' },
    workingHours: { type: String, default: '' },
    extra: { type: Schema.Types.Mixed, default: {} }
  },
  { timestamps: true, collection: 'company_info' }
);

export const Make = mongoose.models.Make || mongoose.model('Make', MakeSchema);
export const MakeGroup = mongoose.models.MakeGroup || mongoose.model('MakeGroup', MakeGroupSchema);
export const ProductGroup = mongoose.models.ProductGroup || mongoose.model('ProductGroup', ProductGroupSchema);
export const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);
export const ImageAsset = mongoose.models.ImageAsset || mongoose.model('ImageAsset', ImageAssetSchema);
export const Customer = mongoose.models.Customer || mongoose.model('Customer', CustomerSchema);
export const AdminUser = mongoose.models.AdminUser || mongoose.model('AdminUser', AdminUserSchema);
export const Quotation = mongoose.models.Quotation || mongoose.model('Quotation', QuotationSchema);
export const Rfq = mongoose.models.Rfq || mongoose.model('Rfq', RfqSchema);
export const CompanyInfo = mongoose.models.CompanyInfo || mongoose.model('CompanyInfo', CompanyInfoSchema);
