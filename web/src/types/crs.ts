import type { Timestamp } from 'firebase/firestore';

export interface ProductSpecification {
  key: string;
  value: string;
}

export type ProductAvailabilityStatus =
  | 'In Stock'
  | 'Out of Stock'
  | 'Pre-Order'
  | 'Unavailable';

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  subcategories: string[];
  displayOrder: number;
  visible: boolean;
  archived: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
  displayOrder: number;
  visible: boolean;
  archived: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaLabel: string;
  ctaLink: string;
  imageUrl: string;
  displayOrder: number;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProductItem {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  subcategory: string;
  sku: string;
  imei: string;
  description: string;
  specifications: ProductSpecification[];
  warrantyInfo: string;
  costPrice: number;
  sellPrice: number;
  offerPrice: number;
  gstRate: number;
  stockQty: number;
  lowStockThreshold: number;
  availabilityStatus: ProductAvailabilityStatus;
  imageUri: string;
  images: string[];
  drawableKey: string;
  activeOnStore: boolean;
  featured: boolean;
  archived: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PublicShopConfig {
  shopName: string;
  tagline: string;
  logoUrl: string;
  whatsappNumber: string;
  phone: string;
  email: string;
  address: string;
  locationText: string;
  businessHours: string;
  promoBannerText: string;
  aboutSummary: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  currencySymbol: string;
  invoiceFooter: string;
  updatedAt?: Timestamp | null;
}

export interface AdminPrivateSettings {
  email: string;
  gstin: string;
  businessRegNumber: string;
  defaultGstRate: number;
  gstByDefault: boolean;
  whatsappApiEnabled: boolean;
  whatsappPhoneNumberId: string;
  whatsappBusinessAccountId: string;
  invoicePrefix: string;
  orderPrefix: string;
  servicePrefix: string;
  updatedAt?: Timestamp | null;
}

export type ServiceEnquiryType = 'Service' | 'ProductEnquiry';
export type ServiceRequestStatus = 'New' | 'Reviewed' | 'Converted' | 'Closed';

export interface ServiceRequestItem {
  id: string;
  customerName: string;
  customerPhone: string;
  enquiryType: ServiceEnquiryType;
  deviceBrand: string;
  deviceModel: string;
  productName: string;
  quantity: number;
  issueDescription: string;
  notes: string;
  photoBase64: string;
  status: ServiceRequestStatus;
  createdAt?: Timestamp | null;
}

export type WhatsAppOrderStatus =
  | 'New Order'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Collection'
  | 'Dispatched'
  | 'Completed'
  | 'Cancelled'
  | 'Enquiry';

export type FulfillmentType = 'Store Collection' | 'Local Delivery';

export interface OrderLineItem {
  productId: string;
  productName: string;
  brand: string;
  model: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface WhatsAppOrderItem {
  id: string;
  orderRef: string;
  customerName: string;
  customerPhone: string;
  productId: string;
  productName: string;
  brand: string;
  model: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  items?: OrderLineItem[];
  fulfillmentType?: FulfillmentType;
  deliveryAddress?: string;
  orderDate?: string;
  customerMessage: string;
  status: WhatsAppOrderStatus;
  notes: string;
  invoiceId?: string;
  invoiceNumber?: string;
  source?: 'Website' | 'Admin';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  gstin: string;
  notes: string;
  totalSpent: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SupplierItem {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  gstin: string;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InvoiceLineItem {
  productId: string;
  productName: string;
  brand: string;
  model: string;
  hsnSac: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  lineSubtotal: number;
  lineGst: number;
  lineTotal: number;
}

export type InvoicePaymentStatus = 'Paid' | 'Partial' | 'Pending';

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  orderId?: string;
  orderRef?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerGstin: string;
  gstEnabled: boolean;
  businessRegNumber?: string;
  subtotal: number;
  gstAmount: number;
  discount: number;
  grandTotal: number;
  amountReceived: number;
  outstandingBalance: number;
  paymentReceivedDate: string;
  paymentNotes: string;
  paymentStatus: InvoicePaymentStatus;
  warrantyDetails: string;
  notes: string;
  items: InvoiceLineItem[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type RepairStatus =
  | 'Received'
  | 'Under Inspection'
  | 'Waiting for Parts'
  | 'Repair in Progress'
  | 'Completed'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Diagnosing'
  | 'Waiting Parts'
  | 'Ready';

export const REPAIR_STATUS_LIST: RepairStatus[] = [
  'Received',
  'Under Inspection',
  'Waiting for Parts',
  'Repair in Progress',
  'Completed',
  'Ready for Delivery',
  'Delivered',
  'Cancelled'
];

export const ORDER_STATUS_LIST: WhatsAppOrderStatus[] = [
  'New Order',
  'Confirmed',
  'Processing',
  'Ready for Collection',
  'Dispatched',
  'Completed',
  'Cancelled'
];

export interface RepairTicketItem {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  imeiOrSerial: string;
  issueDescription: string;
  accessoriesIncluded: string;
  receivedDate: string;
  expectedDeliveryDate: string;
  estimatedCost: number;
  partsCost: number;
  finalCost: number;
  advancePaid: number;
  showEstimateToCustomer: boolean;
  photoBase64: string;
  photos: string[];
  status: RepairStatus;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RepairTrackingPublicItem {
  serviceId: string;
  brand: string;
  model: string;
  status: string;
  receivedDate: string;
  latestUpdate: string;
  estimatedCharges?: number;
  showEstimateToCustomer?: boolean;
  expectedDeliveryDate?: string;
  updatedAt?: Timestamp | null;
}

export type PurchasePaymentStatus = 'Paid' | 'Pending';

export interface PurchaseItem {
  id: string;
  supplierId: string;
  supplierName: string;
  referenceNo: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  paymentStatus: PurchasePaymentStatus;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: string;
  amount: number;
  paymentMethod: string;
  notes: string;
  incurredAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AuthorizedEmailItem {
  id: string;
  email: string;
  role: string;
  createdAt?: Timestamp | null;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export const DEFAULT_SHOP_CONFIG: PublicShopConfig = {
  shopName: 'CRS Shopping Centre',
  tagline: 'Mobiles, Accessories, Electronics, Furniture & Computer Setups',
  logoUrl: '/crs-logo.png',
  whatsappNumber: '919943293140',
  phone: '+91 99432 93140',
  email: 'crsshoppingcentre@gmail.com',
  address: 'CRS Shopping Centre, Gudalur, The Nilgiris, Tamil Nadu, India',
  locationText: 'Gudalur, The Nilgiris, Tamil Nadu, India',
  businessHours: 'Mon – Sat: 9:30 AM – 8:30 PM • Sun: 10:00 AM – 6:00 PM',
  promoBannerText: 'Genuine Smartphones, Home Electronics, Furniture, Computer Setups & Certified Mobile Repair in Gudalur',
  aboutSummary:
    'CRS Shopping Centre in Gudalur, The Nilgiris serves families, students, and businesses across the Nilgiris with genuine smartphones, mobile accessories, electronics, home & office furniture, custom computer setups, and trusted in-house mobile repair.',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  currencySymbol: '₹',
  invoiceFooter: 'Thank you for shopping with CRS Shopping Centre, Gudalur.'
};

export const DEFAULT_ADMIN_SETTINGS: AdminPrivateSettings = {
  email: '',
  gstin: '',
  businessRegNumber: '',
  defaultGstRate: 18,
  gstByDefault: false,
  whatsappApiEnabled: false,
  whatsappPhoneNumberId: '',
  whatsappBusinessAccountId: '',
  invoicePrefix: 'CRS-INV',
  orderPrefix: 'CRS-ORD',
  servicePrefix: 'CRS-SRV'
};

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'default-mobile-phones',
    name: 'Mobile Phones',
    slug: 'mobile-phones',
    description: 'Latest 5G smartphones, flagship devices, and reliable everyday phones.',
    imageUrl: '/images/cat-mobiles.jpg',
    subcategories: ['5G Smartphones', 'Flagship Phones', 'Budget Phones', 'Feature Phones'],
    displayOrder: 0,
    visible: true,
    archived: false
  },
  {
    id: 'default-mobile-accessories',
    name: 'Mobile Accessories',
    slug: 'mobile-accessories',
    description: 'Fast chargers, audio gear, cases, tempered glass, power banks, and cables.',
    imageUrl: '/images/cat-accessories.jpg',
    subcategories: ['Audio & Earbuds', 'Chargers & Cables', 'Smartwatches', 'Cases & Protection'],
    displayOrder: 1,
    visible: true,
    archived: false
  },
  {
    id: 'default-home-appliances',
    name: 'Home Appliances',
    slug: 'home-appliances',
    description: 'Smart home appliances, air care, kitchen essentials, and cooling solutions.',
    imageUrl: '/images/cat-electronics.jpg',
    subcategories: ['Smart Appliances', 'Air Care', 'Kitchen & Utility'],
    displayOrder: 2,
    visible: true,
    archived: false
  },
  {
    id: 'default-electronics',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Smart TVs, soundbars, speakers, networking gear, and home entertainment.',
    imageUrl: '/images/cat-electronics.jpg',
    subcategories: ['Smart TVs', 'Audio & Soundbars', 'Networking & Wi-Fi'],
    displayOrder: 3,
    visible: true,
    archived: false
  },
  {
    id: 'default-furniture',
    name: 'Furniture',
    slug: 'furniture',
    description: 'Ergonomic chairs, study tables, computer desks, and home living furniture.',
    imageUrl: '/images/cat-furniture.jpg',
    subcategories: ['Office Chairs', 'Computer & Study Desks', 'Home Furniture'],
    displayOrder: 4,
    visible: true,
    archived: false
  },
  {
    id: 'default-computer-setups',
    name: 'Computer Setups',
    slug: 'computer-setups',
    description: 'Complete desktop PCs, laptops, monitors, printers, UPS, and workstation kits.',
    imageUrl: '/images/cat-computers.jpg',
    subcategories: ['Desktop PCs', 'Laptops', 'Monitors', 'Peripherals & UPS'],
    displayOrder: 5,
    visible: true,
    archived: false
  }
];

export const DEFAULT_BRANDS: BrandItem[] = [
  'Apple',
  'Samsung',
  'Vivo',
  'Oppo',
  'Redmi',
  'Realme',
  'OnePlus',
  'Motorola',
  'Other Brands'
].map((name, idx) => ({
  id: `default-brand-${idx}`,
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  logoUrl: '',
  displayOrder: idx,
  visible: true,
  archived: false
}));

export const DEFAULT_BANNERS: BannerItem[] = [
  {
    id: 'default-banner-1',
    title: 'Mobiles, Electronics, Furniture & Complete Computer Setups',
    subtitle:
      'Shop genuine devices and home essentials from CRS Shopping Centre in Gudalur, The Nilgiris — direct WhatsApp ordering and certified mobile repair.',
    badge: 'Gudalur • The Nilgiris',
    ctaLabel: 'Explore Catalog',
    ctaLink: '/catalog',
    imageUrl: '/images/hero-showcase.jpg',
    displayOrder: 0,
    active: true
  }
];
