import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useAdminData } from '../../hooks/useAdminData';
import { AdminLayout, type AdminTabKey } from '../../layouts/AdminLayout';
import { AdminBilling } from './AdminBilling';
import {
  AdminBanners,
  AdminBrands,
  AdminCatalogOverview,
  AdminCategories
} from './AdminCatalogTaxonomy';
import {
  AdminCustomers,
  AdminProfilePanel,
  AdminWebsiteSettings
} from './AdminCustomersAndSettings';
import { AdminInventory } from './AdminInventory';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminOrders, AdminWhatsAppIntegration } from './AdminOrders';
import { AdminOverview } from './AdminOverview';
import { AdminProducts } from './AdminProducts';
import { AdminRepairs } from './AdminRepairs';

export function AdminDashboardPage() {
  const { user, isCheckingAuth, isAuthorizedAdmin, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTabKey>('dashboard');
  const [toast, setToast] = useState<string | null>(null);

  const data = useAdminData(Boolean(user && isAuthorizedAdmin && !isCheckingAuth));

  if (isCheckingAuth || !user || !isAuthorizedAdmin) {
    return <AdminLoginPage />;
  }

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  return (
    <AdminLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      adminEmail={user.email || ''}
      shopName={data.shopConfig.shopName}
      onSignOut={logout}
    >
      {toast && (
        <div className="mb-4 rounded-xl border border-[#111111] bg-[#111111] px-4 py-3 text-sm font-medium text-white">
          {toast}
        </div>
      )}

      {activeTab === 'dashboard' && (
        <AdminOverview
          currencySymbol={data.shopConfig.currencySymbol}
          products={data.products}
          categories={data.categories}
          customers={data.customers}
          invoices={data.invoices}
          purchases={data.purchases}
          expenses={data.expenses}
          repairs={data.repairs}
          serviceRequests={data.serviceRequests}
          whatsAppOrders={data.whatsAppOrders}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'catalog' && (
        <AdminCatalogOverview
          products={data.products}
          categories={data.categories}
          brands={data.brands}
          onNavigate={setActiveTab}
          onNotify={notify}
        />
      )}

      {activeTab === 'products' && (
        <AdminProducts
          products={data.products}
          categories={data.categories}
          brands={data.brands}
          currencySymbol={data.shopConfig.currencySymbol}
          onNotify={notify}
        />
      )}

      {activeTab === 'categories' && (
        <AdminCategories categories={data.categories} onNotify={notify} />
      )}

      {activeTab === 'brands' && <AdminBrands brands={data.brands} onNotify={notify} />}

      {activeTab === 'inventory' && (
        <AdminInventory
          products={data.products}
          suppliers={data.suppliers}
          purchases={data.purchases}
          expenses={data.expenses}
          currencySymbol={data.shopConfig.currencySymbol}
          onNotify={notify}
        />
      )}

      {activeTab === 'orders' && (
        <AdminOrders
          orders={data.whatsAppOrders}
          invoices={data.invoices}
          shopConfig={data.shopConfig}
          adminSettings={data.adminSettings}
          onNotify={notify}
        />
      )}

      {activeTab === 'whatsapp' && (
        <AdminWhatsAppIntegration
          shopConfig={data.shopConfig}
          adminSettings={data.adminSettings}
          orders={data.whatsAppOrders}
        />
      )}

      {activeTab === 'invoices' && (
        <AdminBilling
          invoices={data.invoices}
          products={data.products}
          customers={data.customers}
          shopConfig={data.shopConfig}
          adminSettings={data.adminSettings}
          onNotify={notify}
        />
      )}

      {activeTab === 'repairs' && (
        <AdminRepairs
          serviceRequests={data.serviceRequests}
          repairs={data.repairs}
          shopConfig={data.shopConfig}
          adminSettings={data.adminSettings}
          onNotify={notify}
        />
      )}

      {activeTab === 'customers' && (
        <AdminCustomers
          customers={data.customers}
          orders={data.whatsAppOrders}
          invoices={data.invoices}
          repairs={data.repairs}
          shopConfig={data.shopConfig}
          adminSettings={data.adminSettings}
          onNotify={notify}
        />
      )}

      {activeTab === 'banners' && <AdminBanners banners={data.banners} onNotify={notify} />}

      {activeTab === 'settings' && (
        <AdminWebsiteSettings
          shopConfig={data.shopConfig}
          adminSettings={data.adminSettings}
          onNotify={notify}
        />
      )}

      {activeTab === 'profile' && (
        <AdminProfilePanel
          authorizedEmails={data.authorizedEmails}
          currentAdminEmail={user.email || ''}
          onNotify={notify}
        />
      )}
    </AdminLayout>
  );
}
