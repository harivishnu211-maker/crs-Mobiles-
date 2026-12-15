import { useEffect, useState } from 'react';
import {
  subscribeAdminCollection,
  subscribeAdminSettings,
  subscribeAllBanners,
  subscribeAllBrands,
  subscribeAllCategories,
  subscribeAllProducts,
  subscribePublicShopConfig
} from '../services/crsService';
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_SHOP_CONFIG,
  type AdminPrivateSettings,
  type AuthorizedEmailItem,
  type BannerItem,
  type BrandItem,
  type CategoryItem,
  type CustomerItem,
  type ExpenseItem,
  type InvoiceItem,
  type ProductItem,
  type PublicShopConfig,
  type PurchaseItem,
  type RepairTicketItem,
  type ServiceRequestItem,
  type SupplierItem,
  type WhatsAppOrderItem
} from '../types/crs';

export function useAdminData(enabled: boolean) {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [shopConfig, setShopConfig] = useState<PublicShopConfig>(DEFAULT_SHOP_CONFIG);
  const [adminSettings, setAdminSettings] = useState<AdminPrivateSettings>(DEFAULT_ADMIN_SETTINGS);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequestItem[]>([]);
  const [whatsAppOrders, setWhatsAppOrders] = useState<WhatsAppOrderItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [repairs, setRepairs] = useState<RepairTicketItem[]>([]);
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [authorizedEmails, setAuthorizedEmails] = useState<AuthorizedEmailItem[]>([]);

  useEffect(() => {
    if (!enabled) return;
    const unsubs = [
      subscribeAllProducts(setProducts),
      subscribeAllCategories(setCategories),
      subscribeAllBrands(setBrands),
      subscribeAllBanners(setBanners),
      subscribePublicShopConfig(setShopConfig),
      subscribeAdminSettings(setAdminSettings),
      subscribeAdminCollection<Omit<ServiceRequestItem, 'id'>>('service_requests', setServiceRequests),
      subscribeAdminCollection<Omit<WhatsAppOrderItem, 'id'>>('whatsapp_orders', setWhatsAppOrders),
      subscribeAdminCollection<Omit<CustomerItem, 'id'>>('customers', setCustomers),
      subscribeAdminCollection<Omit<SupplierItem, 'id'>>('suppliers', setSuppliers),
      subscribeAdminCollection<Omit<InvoiceItem, 'id'>>('invoices', setInvoices),
      subscribeAdminCollection<Omit<RepairTicketItem, 'id'>>('repairs', setRepairs),
      subscribeAdminCollection<Omit<PurchaseItem, 'id'>>('purchases', setPurchases),
      subscribeAdminCollection<Omit<ExpenseItem, 'id'>>('expenses', setExpenses),
      subscribeAdminCollection<Omit<AuthorizedEmailItem, 'id'>>('authorized_emails', setAuthorizedEmails)
    ];
    return () => unsubs.forEach((u) => u());
  }, [enabled]);

  return {
    products,
    categories,
    brands,
    banners,
    shopConfig,
    adminSettings,
    serviceRequests,
    whatsAppOrders,
    customers,
    suppliers,
    invoices,
    repairs,
    purchases,
    expenses,
    authorizedEmails
  };
}
