import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  increment,
  type Unsubscribe
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { firestoreDb } from './firebase';
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_BANNERS,
  DEFAULT_BRANDS,
  DEFAULT_CATEGORIES,
  DEFAULT_SHOP_CONFIG,
  type AdminPrivateSettings,
  type AuthorizedEmailItem,
  type BannerItem,
  type BrandItem,
  type CategoryItem,
  type CustomerItem,
  type ExpenseItem,
  type FulfillmentType,
  type InvoiceItem,
  type InvoiceLineItem,
  type OrderLineItem,
  type ProductItem,
  type PublicShopConfig,
  type PurchaseItem,
  type RepairTicketItem,
  type RepairTrackingPublicItem,
  type ServiceRequestItem,
  type SupplierItem,
  type WhatsAppOrderItem,
  type WhatsAppOrderStatus
} from '../types/crs';
import {
  buildRepairTrackingId,
  generateCode,
  generateRefCode,
  slugify
} from '../utils/formatters';

function dbOrThrow() {
  if (!firestoreDb) {
    throw new Error('Firebase Web credentials are not configured in .env yet.');
  }
  return firestoreDb;
}

export async function verifyIsAuthorizedAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.email || !user.emailVerified) return false;
  const email = user.email.trim();
  if (email === 'harivishnu211@gmail.com') return true;
  if (!firestoreDb) return false;
  try {
    const [adminDoc, emailDoc] = await Promise.all([
      getDoc(doc(firestoreDb, 'admins', user.uid)),
      getDoc(doc(firestoreDb, 'authorized_emails', email))
    ]);
    return adminDoc.exists() || emailDoc.exists();
  } catch {
    return false;
  }
}

// --- Public Subscriptions ---

export function subscribePublicProducts(onData: (items: ProductItem[]) => void): Unsubscribe {
  if (!firestoreDb) {
    onData([]);
    return () => {};
  }
  return onSnapshot(collection(firestoreDb, 'products'), (snap) => {
    const items = snap.docs
      .map((d) => normalizeProduct(d.id, d.data()))
      .filter((p) => p.activeOnStore && !p.archived)
      .sort((a, b) => Number(b.featured) - Number(a.featured));
    onData(items);
  });
}

export function subscribePublicCategories(onData: (items: CategoryItem[]) => void): Unsubscribe {
  if (!firestoreDb) {
    onData(DEFAULT_CATEGORIES);
    return () => {};
  }
  return onSnapshot(collection(firestoreDb, 'categories'), (snap) => {
    if (snap.empty) {
      onData(DEFAULT_CATEGORIES);
      return;
    }
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryItem, 'id'>) }))
      .filter((c) => c.visible && !c.archived)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onData(items);
  });
}

export function subscribePublicBrands(onData: (items: BrandItem[]) => void): Unsubscribe {
  if (!firestoreDb) {
    onData(DEFAULT_BRANDS);
    return () => {};
  }
  return onSnapshot(collection(firestoreDb, 'brands'), (snap) => {
    if (snap.empty) {
      onData(DEFAULT_BRANDS);
      return;
    }
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BrandItem, 'id'>) }))
      .filter((b) => b.visible && !b.archived)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onData(items);
  });
}

export function subscribePublicBanners(onData: (items: BannerItem[]) => void): Unsubscribe {
  if (!firestoreDb) {
    onData(DEFAULT_BANNERS);
    return () => {};
  }
  return onSnapshot(collection(firestoreDb, 'banners'), (snap) => {
    if (snap.empty) {
      onData(DEFAULT_BANNERS);
      return;
    }
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BannerItem, 'id'>) }))
      .filter((b) => b.active)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onData(items.length > 0 ? items : DEFAULT_BANNERS);
  });
}

export function subscribePublicShopConfig(onData: (cfg: PublicShopConfig) => void): Unsubscribe {
  if (!firestoreDb) {
    onData(DEFAULT_SHOP_CONFIG);
    return () => {};
  }
  return onSnapshot(doc(firestoreDb, 'shop_config', 'public'), (snap) => {
    onData(snap.exists() ? { ...DEFAULT_SHOP_CONFIG, ...(snap.data() as PublicShopConfig) } : DEFAULT_SHOP_CONFIG);
  });
}

export async function submitPublicServiceRequest(
  payload: Omit<ServiceRequestItem, 'id' | 'status' | 'createdAt'>
): Promise<string> {
  const db = dbOrThrow();
  const ref = doc(collection(db, 'service_requests'));
  await setDoc(ref, {
    customerName: payload.customerName.trim(),
    customerPhone: payload.customerPhone.trim(),
    enquiryType: payload.enquiryType,
    deviceBrand: payload.deviceBrand.trim(),
    deviceModel: payload.deviceModel.trim(),
    productName: payload.productName.trim(),
    quantity: Math.max(1, Math.round(payload.quantity || 1)),
    issueDescription: payload.issueDescription.trim(),
    notes: payload.notes.trim(),
    photoBase64: payload.photoBase64.trim(),
    status: 'New',
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function submitPublicOrder(params: {
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  customerMessage: string;
  items: OrderLineItem[];
}): Promise<{ id: string; orderRef: string }> {
  const db = dbOrThrow();
  const ref = doc(collection(db, 'whatsapp_orders'));
  const orderRef = generateRefCode('CRS-ORD');
  const totalQty = params.items.reduce((s, i) => s + Math.max(1, i.quantity), 0);
  const totalAmount = params.items.reduce((s, i) => s + i.lineTotal, 0);
  const firstItem = params.items[0];
  const summaryTitle =
    params.items.length > 1
      ? `${firstItem?.productName || 'Items'} (+${params.items.length - 1} more)`
      : firstItem?.productName || 'Order';

  await setDoc(ref, {
    orderRef,
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.trim(),
    productId: firstItem?.productId || '',
    productName: summaryTitle.slice(0, 190),
    brand: firstItem?.brand || '',
    model: firstItem?.model || '',
    quantity: Math.max(1, totalQty),
    unitPrice: firstItem?.unitPrice || totalAmount,
    totalAmount,
    items: params.items,
    fulfillmentType: params.fulfillmentType,
    deliveryAddress: params.deliveryAddress.trim(),
    orderDate: new Date().toISOString().slice(0, 10),
    customerMessage: params.customerMessage.trim(),
    status: 'New Order',
    notes: '',
    source: 'Website',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return { id: ref.id, orderRef };
}

export async function lookupPublicRepairTracking(
  serviceId: string,
  phone: string
): Promise<RepairTrackingPublicItem | null> {
  const db = dbOrThrow();
  const lookupId = buildRepairTrackingId(serviceId, phone);
  if (!lookupId || lookupId.startsWith('_') || lookupId.endsWith('_')) {
    return null;
  }
  const snap = await getDoc(doc(db, 'repair_tracking', lookupId));
  if (!snap.exists()) return null;
  return snap.data() as RepairTrackingPublicItem;
}

// --- Admin Live Streams ---

function normalizeProduct(id: string, raw: Record<string, unknown>): ProductItem {
  const imageUri = String(raw.imageUri || '');
  const rawImages = Array.isArray(raw.images) ? (raw.images as string[]) : [];
  const images = rawImages.length > 0 ? rawImages : imageUri ? [imageUri] : [];
  const stockQty = Number(raw.stockQty ?? 0);
  const defaultAvailability = stockQty > 0 ? 'In Stock' : 'Out of Stock';

  return {
    id,
    name: String(raw.name || ''),
    brand: String(raw.brand || ''),
    model: String(raw.model || ''),
    category: String(raw.category || ''),
    subcategory: String(raw.subcategory || ''),
    sku: String(raw.sku || ''),
    imei: String(raw.imei || ''),
    description: String(raw.description || ''),
    specifications: Array.isArray(raw.specifications) ? raw.specifications : [],
    warrantyInfo: String(raw.warrantyInfo || ''),
    costPrice: Number(raw.costPrice || 0),
    sellPrice: Number(raw.sellPrice || 0),
    offerPrice: Number(raw.offerPrice || 0),
    gstRate: Number(raw.gstRate ?? 18),
    stockQty,
    lowStockThreshold: Number(raw.lowStockThreshold ?? 2),
    availabilityStatus: (raw.availabilityStatus as ProductItem['availabilityStatus']) || defaultAvailability,
    imageUri,
    images,
    drawableKey: String(raw.drawableKey || 'phone'),
    activeOnStore: Boolean(raw.activeOnStore ?? true),
    featured: Boolean(raw.featured ?? false),
    archived: Boolean(raw.archived ?? false),
    createdAt: (raw.createdAt as ProductItem['createdAt']) || null,
    updatedAt: (raw.updatedAt as ProductItem['updatedAt']) || null
  };
}

export function subscribeAllProducts(onData: (items: ProductItem[]) => void): Unsubscribe {
  if (!firestoreDb) return () => {};
  return onSnapshot(collection(firestoreDb, 'products'), (snap) => {
    onData(snap.docs.map((d) => normalizeProduct(d.id, d.data())).filter((p) => !p.archived));
  });
}

export function subscribeAllCategories(onData: (items: CategoryItem[]) => void): Unsubscribe {
  if (!firestoreDb) return () => {};
  return onSnapshot(collection(firestoreDb, 'categories'), (snap) => {
    const list = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryItem, 'id'>) }))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onData(list);
  });
}

export function subscribeAllBrands(onData: (items: BrandItem[]) => void): Unsubscribe {
  if (!firestoreDb) return () => {};
  return onSnapshot(collection(firestoreDb, 'brands'), (snap) => {
    const list = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BrandItem, 'id'>) }))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onData(list);
  });
}

export function subscribeAllBanners(onData: (items: BannerItem[]) => void): Unsubscribe {
  if (!firestoreDb) return () => {};
  return onSnapshot(collection(firestoreDb, 'banners'), (snap) => {
    const list = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BannerItem, 'id'>) }))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onData(list);
  });
}

export function subscribeAdminSettings(onData: (cfg: AdminPrivateSettings) => void): Unsubscribe {
  if (!firestoreDb) return () => {};
  return onSnapshot(doc(firestoreDb, 'admin_settings', 'default'), (snap) => {
    onData(
      snap.exists()
        ? { ...DEFAULT_ADMIN_SETTINGS, ...(snap.data() as AdminPrivateSettings) }
        : DEFAULT_ADMIN_SETTINGS
    );
  });
}

export function subscribeAdminCollection<T>(
  collectionName: string,
  onData: (items: (T & { id: string })[]) => void
): Unsubscribe {
  if (!firestoreDb) return () => {};
  return onSnapshot(collection(firestoreDb, collectionName), (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
    onData(items);
  });
}

// --- Seed Default Categories, Brands, Banners ---

export async function seedDefaultTaxonomy(): Promise<void> {
  const db = dbOrThrow();
  const [catSnap, brandSnap, bannerSnap] = await Promise.all([
    getDocs(collection(db, 'categories')),
    getDocs(collection(db, 'brands')),
    getDocs(collection(db, 'banners'))
  ]);

  const batch = writeBatch(db);
  let hasWrites = false;

  if (catSnap.empty) {
    DEFAULT_CATEGORIES.forEach((cat) => {
      batch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        subcategories: cat.subcategories,
        displayOrder: cat.displayOrder,
        visible: cat.visible,
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
    hasWrites = true;
  }

  if (brandSnap.empty) {
    DEFAULT_BRANDS.forEach((b) => {
      batch.set(doc(db, 'brands', b.id), {
        name: b.name,
        slug: b.slug,
        logoUrl: b.logoUrl,
        displayOrder: b.displayOrder,
        visible: b.visible,
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
    hasWrites = true;
  }

  if (bannerSnap.empty) {
    DEFAULT_BANNERS.forEach((bn) => {
      batch.set(doc(db, 'banners', bn.id), {
        title: bn.title,
        subtitle: bn.subtitle,
        badge: bn.badge,
        ctaLabel: bn.ctaLabel,
        ctaLink: bn.ctaLink,
        imageUrl: bn.imageUrl,
        displayOrder: bn.displayOrder,
        active: bn.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
    hasWrites = true;
  }

  if (hasWrites) {
    await batch.commit();
  }
}

// --- Category, Brand, Banner Mutations ---

export async function saveCategoryRecord(category: CategoryItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !category.id;
  const ref = isCreate ? doc(collection(db, 'categories')) : doc(db, 'categories', category.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    name: category.name.trim(),
    slug: slugify(category.slug || category.name),
    description: category.description.trim(),
    imageUrl: category.imageUrl.trim(),
    subcategories: category.subcategories.map((s) => s.trim()).filter(Boolean),
    displayOrder: Math.max(0, Math.round(category.displayOrder)),
    visible: Boolean(category.visible),
    archived: Boolean(category.archived),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function archiveCategoryRecord(categoryId: string, archived = true): Promise<void> {
  await updateDoc(doc(dbOrThrow(), 'categories', categoryId), {
    archived,
    visible: !archived,
    updatedAt: serverTimestamp()
  });
}

export async function reorderCategoryOrder(categories: CategoryItem[]): Promise<void> {
  const db = dbOrThrow();
  const batch = writeBatch(db);
  categories.forEach((cat, idx) => {
    batch.update(doc(db, 'categories', cat.id), {
      displayOrder: idx,
      updatedAt: serverTimestamp()
    });
  });
  await batch.commit();
}

export async function saveBrandRecord(brand: BrandItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !brand.id;
  const ref = isCreate ? doc(collection(db, 'brands')) : doc(db, 'brands', brand.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    name: brand.name.trim(),
    slug: slugify(brand.slug || brand.name),
    logoUrl: brand.logoUrl.trim(),
    displayOrder: Math.max(0, Math.round(brand.displayOrder)),
    visible: Boolean(brand.visible),
    archived: Boolean(brand.archived),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function archiveBrandRecord(brandId: string, archived = true): Promise<void> {
  await updateDoc(doc(dbOrThrow(), 'brands', brandId), {
    archived,
    visible: !archived,
    updatedAt: serverTimestamp()
  });
}

export async function saveBannerRecord(banner: BannerItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !banner.id;
  const ref = isCreate ? doc(collection(db, 'banners')) : doc(db, 'banners', banner.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    title: banner.title.trim(),
    subtitle: banner.subtitle.trim(),
    badge: banner.badge.trim(),
    ctaLabel: banner.ctaLabel.trim(),
    ctaLink: banner.ctaLink.trim() || '/catalog',
    imageUrl: banner.imageUrl.trim(),
    displayOrder: Math.max(0, Math.round(banner.displayOrder)),
    active: Boolean(banner.active),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function deleteBannerRecord(bannerId: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'banners', bannerId));
}

// --- Product Mutations ---

export async function saveProductRecord(product: ProductItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !product.id;
  const ref = isCreate ? doc(collection(db, 'products')) : doc(db, 'products', product.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  const cleanImages = (product.images || []).map((u) => u.trim()).filter(Boolean).slice(0, 8);
  const primaryImage = product.imageUri.trim() || cleanImages[0] || '';
  if (primaryImage && !cleanImages.includes(primaryImage)) {
    cleanImages.unshift(primaryImage);
  }

  await setDoc(ref, {
    name: product.name.trim(),
    brand: product.brand.trim(),
    model: product.model.trim(),
    category: product.category.trim(),
    subcategory: product.subcategory.trim(),
    sku: product.sku.trim(),
    imei: product.imei.trim(),
    description: product.description.trim(),
    specifications: (product.specifications || []).filter((s) => s.key.trim() && s.value.trim()),
    warrantyInfo: product.warrantyInfo.trim(),
    costPrice: Number(product.costPrice) || 0,
    sellPrice: Number(product.sellPrice) || 0,
    offerPrice: Math.max(0, Number(product.offerPrice) || 0),
    gstRate: Number(product.gstRate) || 0,
    stockQty: Math.max(0, Math.round(product.stockQty)),
    lowStockThreshold: Math.max(0, Math.round(product.lowStockThreshold)),
    availabilityStatus: product.availabilityStatus || (product.stockQty > 0 ? 'In Stock' : 'Out of Stock'),
    imageUri: primaryImage,
    images: cleanImages,
    drawableKey: product.drawableKey || 'phone',
    activeOnStore: Boolean(product.activeOnStore),
    featured: Boolean(product.featured),
    archived: Boolean(product.archived),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function archiveProductRecord(productId: string): Promise<void> {
  await updateDoc(doc(dbOrThrow(), 'products', productId), {
    archived: true,
    activeOnStore: false,
    updatedAt: serverTimestamp()
  });
}

export async function deleteProductRecord(productId: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'products', productId));
}

// --- Settings ---

export async function saveShopAndAdminConfig(
  publicConfig: PublicShopConfig,
  adminSettings: AdminPrivateSettings
): Promise<void> {
  const db = dbOrThrow();
  const batch = writeBatch(db);
  batch.set(doc(db, 'shop_config', 'public'), {
    shopName: publicConfig.shopName.trim() || 'CRS Shopping Centre',
    tagline: publicConfig.tagline.trim(),
    logoUrl: publicConfig.logoUrl.trim() || '/crs-logo.png',
    whatsappNumber: publicConfig.whatsappNumber.trim() || '919943293140',
    phone: publicConfig.phone.trim() || '+91 99432 93140',
    email: publicConfig.email.trim(),
    address: publicConfig.address.trim(),
    locationText: publicConfig.locationText.trim(),
    businessHours: publicConfig.businessHours.trim(),
    promoBannerText: publicConfig.promoBannerText.trim(),
    aboutSummary: publicConfig.aboutSummary.trim(),
    facebookUrl: publicConfig.facebookUrl.trim(),
    instagramUrl: publicConfig.instagramUrl.trim(),
    youtubeUrl: publicConfig.youtubeUrl.trim(),
    currencySymbol: publicConfig.currencySymbol.trim() || '₹',
    invoiceFooter: publicConfig.invoiceFooter.trim(),
    updatedAt: serverTimestamp()
  });
  batch.set(doc(db, 'admin_settings', 'default'), {
    email: adminSettings.email.trim(),
    gstin: adminSettings.gstin.trim(),
    businessRegNumber: adminSettings.businessRegNumber.trim(),
    defaultGstRate: Number(adminSettings.defaultGstRate) || 0,
    gstByDefault: Boolean(adminSettings.gstByDefault),
    whatsappApiEnabled: Boolean(adminSettings.whatsappApiEnabled),
    whatsappPhoneNumberId: adminSettings.whatsappPhoneNumberId.trim(),
    whatsappBusinessAccountId: adminSettings.whatsappBusinessAccountId.trim(),
    invoicePrefix: adminSettings.invoicePrefix.trim() || 'CRS-INV',
    orderPrefix: adminSettings.orderPrefix.trim() || 'CRS-ORD',
    servicePrefix: adminSettings.servicePrefix.trim() || 'CRS-SRV',
    updatedAt: serverTimestamp()
  });
  await batch.commit();
}

// --- Service Requests & Orders ---

export async function updateServiceRequestStatus(id: string, status: ServiceRequestItem['status']): Promise<void> {
  await updateDoc(doc(dbOrThrow(), 'service_requests', id), { status });
}

export async function deleteServiceRequestRecord(id: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'service_requests', id));
}

export async function saveWhatsAppOrderRecord(order: WhatsAppOrderItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !order.id;
  const ref = isCreate ? doc(collection(db, 'whatsapp_orders')) : doc(db, 'whatsapp_orders', order.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    orderRef: order.orderRef.trim() || generateRefCode('CRS-ORD'),
    customerName: order.customerName.trim(),
    customerPhone: order.customerPhone.trim(),
    productId: order.productId.trim(),
    productName: order.productName.trim(),
    brand: order.brand.trim(),
    model: order.model.trim(),
    quantity: Math.max(1, Math.round(order.quantity)),
    unitPrice: Number(order.unitPrice) || 0,
    totalAmount: Number(order.totalAmount) || 0,
    items: order.items || [],
    fulfillmentType: order.fulfillmentType || 'Store Collection',
    deliveryAddress: (order.deliveryAddress || '').trim(),
    orderDate: order.orderDate || new Date().toISOString().slice(0, 10),
    customerMessage: order.customerMessage.trim(),
    status: order.status,
    notes: order.notes.trim(),
    invoiceId: order.invoiceId || '',
    invoiceNumber: order.invoiceNumber || '',
    source: order.source || 'Admin',
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateOrderStatus(
  orderId: string,
  status: WhatsAppOrderStatus,
  notes?: string
): Promise<void> {
  const patch: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
  if (typeof notes === 'string') patch.notes = notes.trim();
  await updateDoc(doc(dbOrThrow(), 'whatsapp_orders', orderId), patch);
}

export async function deleteWhatsAppOrderRecord(id: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'whatsapp_orders', id));
}

export async function generateInvoiceFromOrder(params: {
  order: WhatsAppOrderItem;
  adminSettings: AdminPrivateSettings;
  invoiceCount: number;
}): Promise<InvoiceItem> {
  const db = dbOrThrow();
  const { order, adminSettings } = params;
  const rawLines: OrderLineItem[] =
    order.items && order.items.length > 0
      ? order.items
      : [
          {
            productId: order.productId || '',
            productName: order.productName,
            brand: order.brand || '',
            model: order.model || '',
            quantity: Math.max(1, order.quantity),
            unitPrice: order.unitPrice || order.totalAmount,
            lineTotal: order.totalAmount
          }
        ];

  const gstEnabled = Boolean(adminSettings.gstByDefault && adminSettings.gstin);
  const gstRate = gstEnabled ? Number(adminSettings.defaultGstRate || 18) : 0;

  const invoiceLines: InvoiceLineItem[] = rawLines.map((line) => {
    const lineSub = line.unitPrice * line.quantity;
    const lineGst = gstEnabled ? (lineSub * gstRate) / 100 : 0;
    return {
      productId: line.productId || '',
      productName: line.productName,
      brand: line.brand || '',
      model: line.model || '',
      hsnSac: '8517',
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      gstRate,
      lineSubtotal: lineSub,
      lineGst,
      lineTotal: lineSub + lineGst
    };
  });

  const subtotal = invoiceLines.reduce((s, l) => s + l.lineSubtotal, 0);
  const gstAmount = gstEnabled ? invoiceLines.reduce((s, l) => s + l.lineGst, 0) : 0;
  const grandTotal = Math.max(0, subtotal + gstAmount);
  const invoiceNumber = generateRefCode(adminSettings.invoicePrefix || 'CRS-INV', params.invoiceCount);

  const invRef = doc(collection(db, 'invoices'));
  const batch = writeBatch(db);
  const payload = {
    invoiceNumber,
    orderId: order.id,
    orderRef: order.orderRef,
    customerId: '',
    customerName: order.customerName.trim(),
    customerPhone: order.customerPhone.trim(),
    customerGstin: '',
    gstEnabled,
    businessRegNumber: adminSettings.businessRegNumber || '',
    subtotal,
    gstAmount,
    discount: 0,
    grandTotal,
    amountReceived: 0,
    outstandingBalance: grandTotal,
    paymentReceivedDate: '',
    paymentNotes: `Generated from order ${order.orderRef}`,
    paymentStatus: 'Pending' as const,
    warrantyDetails: 'Standard brand / shop warranty',
    notes: order.customerMessage || '',
    items: invoiceLines,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  batch.set(invRef, payload);
  batch.update(doc(db, 'whatsapp_orders', order.id), {
    status: order.status === 'New Order' ? 'Confirmed' : order.status,
    invoiceId: invRef.id,
    invoiceNumber,
    updatedAt: serverTimestamp()
  });

  for (const line of invoiceLines) {
    if (line.productId) {
      const pSnap = await getDoc(doc(db, 'products', line.productId));
      if (pSnap.exists()) {
        const curQty = Number(pSnap.data().stockQty || 0);
        batch.update(doc(db, 'products', line.productId), {
          stockQty: Math.max(0, curQty - line.quantity),
          updatedAt: serverTimestamp()
        });
      }
    }
  }

  await batch.commit();
  return { id: invRef.id, ...payload, createdAt: null, updatedAt: null };
}

// --- Customers & Suppliers ---

export async function saveCustomerRecord(customer: CustomerItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !customer.id;
  const ref = isCreate ? doc(collection(db, 'customers')) : doc(db, 'customers', customer.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    name: customer.name.trim(),
    phone: customer.phone.trim(),
    email: customer.email.trim(),
    address: customer.address.trim(),
    gstin: customer.gstin.trim(),
    notes: customer.notes.trim(),
    totalSpent: Number(customer.totalSpent) || 0,
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function deleteCustomerRecord(id: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'customers', id));
}

export async function saveSupplierRecord(supplier: SupplierItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !supplier.id;
  const ref = isCreate ? doc(collection(db, 'suppliers')) : doc(db, 'suppliers', supplier.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    name: supplier.name.trim(),
    contactPerson: supplier.contactPerson.trim(),
    phone: supplier.phone.trim(),
    email: supplier.email.trim(),
    address: supplier.address.trim(),
    gstin: supplier.gstin.trim(),
    notes: supplier.notes.trim(),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function deleteSupplierRecord(id: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'suppliers', id));
}

// --- Invoices ---

export async function createDigitalInvoice(params: {
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerGstin: string;
  gstEnabled: boolean;
  businessRegNumber?: string;
  invoicePrefix?: string;
  invoiceCount?: number;
  discount: number;
  amountReceived: number;
  paymentReceivedDate: string;
  paymentNotes: string;
  warrantyDetails: string;
  notes: string;
  items: InvoiceLineItem[];
}): Promise<string> {
  const db = dbOrThrow();
  const subtotal = params.items.reduce((s, l) => s + l.lineSubtotal, 0);
  const gstAmount = params.gstEnabled ? params.items.reduce((s, l) => s + l.lineGst, 0) : 0;
  const discount = Math.max(0, params.discount);
  const grandTotal = Math.max(0, subtotal + gstAmount - discount);
  const amountReceived = Math.max(0, Math.min(grandTotal, params.amountReceived));
  const outstandingBalance = Math.max(0, grandTotal - amountReceived);
  const paymentStatus =
    outstandingBalance <= 0.01 ? 'Paid' : amountReceived > 0 ? 'Partial' : 'Pending';

  const invRef = doc(collection(db, 'invoices'));
  const invoiceNumber = generateRefCode(
    params.invoicePrefix || 'CRS-INV',
    params.invoiceCount || 0
  );
  const batch = writeBatch(db);

  batch.set(invRef, {
    invoiceNumber,
    customerId: params.customerId,
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.trim(),
    customerGstin: params.customerGstin.trim(),
    gstEnabled: params.gstEnabled,
    businessRegNumber: (params.businessRegNumber || '').trim(),
    subtotal,
    gstAmount,
    discount,
    grandTotal,
    amountReceived,
    outstandingBalance,
    paymentReceivedDate: params.paymentReceivedDate.trim(),
    paymentNotes: params.paymentNotes.trim(),
    paymentStatus,
    warrantyDetails: params.warrantyDetails.trim(),
    notes: params.notes.trim(),
    items: params.items,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  for (const line of params.items) {
    if (line.productId) {
      const pRef = doc(db, 'products', line.productId);
      const pSnap = await getDoc(pRef);
      if (pSnap.exists()) {
        const curQty = Number(pSnap.data().stockQty || 0);
        batch.update(pRef, {
          stockQty: Math.max(0, curQty - line.quantity),
          updatedAt: serverTimestamp()
        });
      }
    }
  }

  if (params.customerId) {
    batch.update(doc(db, 'customers', params.customerId), {
      totalSpent: increment(grandTotal),
      updatedAt: serverTimestamp()
    });
  }

  await batch.commit();
  return invRef.id;
}

export async function updateInvoicePayment(params: {
  invoiceId: string;
  grandTotal: number;
  amountReceived: number;
  paymentReceivedDate: string;
  paymentNotes: string;
}): Promise<void> {
  const db = dbOrThrow();
  const safeReceived = Math.max(0, Math.min(params.grandTotal, params.amountReceived));
  const balance = Math.max(0, params.grandTotal - safeReceived);
  const status = balance <= 0.01 ? 'Paid' : safeReceived > 0 ? 'Partial' : 'Pending';
  await updateDoc(doc(db, 'invoices', params.invoiceId), {
    amountReceived: safeReceived,
    outstandingBalance: balance,
    paymentReceivedDate: params.paymentReceivedDate.trim(),
    paymentNotes: params.paymentNotes.trim(),
    paymentStatus: status,
    updatedAt: serverTimestamp()
  });
}

// --- Repairs & Public Tracking Sync ---

export async function saveRepairTicketRecord(repair: RepairTicketItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !repair.id;
  const ref = isCreate ? doc(collection(db, 'repairs')) : doc(db, 'repairs', repair.id);
  const existingSnap = isCreate ? null : await getDoc(ref);

  const ticketNumber = repair.ticketNumber.trim().toUpperCase() || generateRefCode('CRS-SRV');
  const receivedDate = repair.receivedDate || new Date().toISOString().slice(0, 10);
  const photos = (repair.photos || []).filter(Boolean).slice(0, 6);
  const primaryPhoto = repair.photoBase64.trim() || photos[0] || '';
  if (primaryPhoto && !photos.includes(primaryPhoto)) {
    photos.unshift(primaryPhoto);
  }

  const batch = writeBatch(db);
  batch.set(ref, {
    ticketNumber,
    customerId: repair.customerId.trim(),
    customerName: repair.customerName.trim(),
    customerPhone: repair.customerPhone.trim(),
    deviceBrand: repair.deviceBrand.trim(),
    deviceModel: repair.deviceModel.trim(),
    imeiOrSerial: repair.imeiOrSerial.trim(),
    issueDescription: repair.issueDescription.trim(),
    accessoriesIncluded: repair.accessoriesIncluded.trim(),
    receivedDate,
    expectedDeliveryDate: (repair.expectedDeliveryDate || '').trim(),
    estimatedCost: Number(repair.estimatedCost) || 0,
    partsCost: Number(repair.partsCost) || 0,
    finalCost: Number(repair.finalCost) || 0,
    advancePaid: Number(repair.advancePaid) || 0,
    showEstimateToCustomer: Boolean(repair.showEstimateToCustomer),
    photoBase64: primaryPhoto,
    photos: photos.slice(0, 6),
    status: repair.status,
    notes: repair.notes.trim(),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // Sync sanitized zero-PII public lookup document
  const trackingId = buildRepairTrackingId(ticketNumber, repair.customerPhone);
  if (trackingId && !trackingId.startsWith('_') && !trackingId.endsWith('_')) {
    const trackingRef = doc(db, 'repair_tracking', trackingId);
    const trackingData: Record<string, unknown> = {
      serviceId: ticketNumber,
      brand: repair.deviceBrand.trim(),
      model: repair.deviceModel.trim(),
      status: repair.status,
      receivedDate,
      latestUpdate: `Status updated to ${repair.status}.`,
      showEstimateToCustomer: Boolean(repair.showEstimateToCustomer),
      expectedDeliveryDate: (repair.expectedDeliveryDate || '').trim(),
      updatedAt: serverTimestamp()
    };
    if (repair.showEstimateToCustomer) {
      trackingData.estimatedCharges = Number(repair.finalCost || repair.estimatedCost) || 0;
    }
    batch.set(trackingRef, trackingData);
  }

  await batch.commit();
  return ref.id;
}

// --- Purchases & Expenses ---

export async function recordOrUpdatePurchase(purchase: PurchaseItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !purchase.id;
  const ref = isCreate ? doc(collection(db, 'purchases')) : doc(db, 'purchases', purchase.id);
  const qty = Math.max(1, Math.round(purchase.quantity));
  const unitCost = Math.max(0, Number(purchase.unitCost) || 0);
  const totalCost = qty * unitCost;
  const batch = writeBatch(db);

  if (isCreate) {
    batch.set(ref, {
      supplierId: purchase.supplierId.trim(),
      supplierName: purchase.supplierName.trim(),
      referenceNo: purchase.referenceNo.trim(),
      productId: purchase.productId.trim(),
      productName: purchase.productName.trim(),
      quantity: qty,
      unitCost,
      totalCost,
      paymentStatus: purchase.paymentStatus,
      notes: purchase.notes.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    if (purchase.productId.trim()) {
      batch.update(doc(db, 'products', purchase.productId.trim()), {
        stockQty: increment(qty),
        updatedAt: serverTimestamp()
      });
    }
  } else {
    const oldSnap = await getDoc(ref);
    const oldData = oldSnap.data();
    const oldProductId = String(oldData?.productId || '');
    const oldQty = Number(oldData?.quantity || 0);
    batch.set(ref, {
      supplierId: purchase.supplierId.trim(),
      supplierName: purchase.supplierName.trim(),
      referenceNo: purchase.referenceNo.trim(),
      productId: purchase.productId.trim(),
      productName: purchase.productName.trim(),
      quantity: qty,
      unitCost,
      totalCost,
      paymentStatus: purchase.paymentStatus,
      notes: purchase.notes.trim(),
      createdAt: oldData?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    if (oldProductId && oldProductId === purchase.productId.trim()) {
      const delta = qty - oldQty;
      if (delta !== 0) {
        const pSnap = await getDoc(doc(db, 'products', oldProductId));
        if (pSnap.exists()) {
          const curQty = Number(pSnap.data().stockQty || 0);
          batch.update(doc(db, 'products', oldProductId), {
            stockQty: Math.max(0, curQty + delta),
            updatedAt: serverTimestamp()
          });
        }
      }
    } else {
      if (oldProductId && oldQty > 0) {
        const oldProdSnap = await getDoc(doc(db, 'products', oldProductId));
        if (oldProdSnap.exists()) {
          const cur = Number(oldProdSnap.data().stockQty || 0);
          batch.update(doc(db, 'products', oldProductId), {
            stockQty: Math.max(0, cur - oldQty),
            updatedAt: serverTimestamp()
          });
        }
      }
      if (purchase.productId.trim()) {
        batch.update(doc(db, 'products', purchase.productId.trim()), {
          stockQty: increment(qty),
          updatedAt: serverTimestamp()
        });
      }
    }
  }

  await batch.commit();
  return ref.id;
}

export async function deletePurchaseRecord(id: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'purchases', id));
}

export async function saveExpenseRecord(expense: ExpenseItem): Promise<string> {
  const db = dbOrThrow();
  const isCreate = !expense.id;
  const ref = isCreate ? doc(collection(db, 'expenses')) : doc(db, 'expenses', expense.id);
  const existingSnap = isCreate ? null : await getDoc(ref);
  await setDoc(ref, {
    title: expense.title.trim(),
    category: expense.category.trim(),
    amount: Math.max(0, Number(expense.amount) || 0),
    paymentMethod: expense.paymentMethod.trim(),
    notes: expense.notes.trim(),
    incurredAt: existingSnap?.data()?.incurredAt || serverTimestamp(),
    createdAt: isCreate ? serverTimestamp() : existingSnap?.data()?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function deleteExpenseRecord(id: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'expenses', id));
}

export async function addAuthorizedEmailRecord(email: string): Promise<void> {
  const clean = email.trim();
  await setDoc(doc(dbOrThrow(), 'authorized_emails', clean), {
    email: clean,
    role: 'admin',
    createdAt: serverTimestamp()
  });
}

export async function removeAuthorizedEmailRecord(email: string): Promise<void> {
  await deleteDoc(doc(dbOrThrow(), 'authorized_emails', email));
}

export { generateCode };
export type { AuthorizedEmailItem };
