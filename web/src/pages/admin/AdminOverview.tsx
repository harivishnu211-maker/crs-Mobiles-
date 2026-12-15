import { PageHeadline, SecondaryButton, StatusBadge } from '../../components/UiPrimitives';
import type { AdminTabKey } from '../../layouts/AdminLayout';
import type {
  CategoryItem,
  CustomerItem,
  ExpenseItem,
  InvoiceItem,
  ProductItem,
  PurchaseItem,
  RepairTicketItem,
  ServiceRequestItem,
  WhatsAppOrderItem
} from '../../types/crs';
import { formatCurrencyExact, formatTimestamp } from '../../utils/formatters';

export function AdminOverview({
  currencySymbol,
  products,
  categories,
  customers,
  invoices,
  purchases,
  expenses,
  repairs,
  serviceRequests,
  whatsAppOrders,
  onNavigate
}: {
  currencySymbol: string;
  products: ProductItem[];
  categories: CategoryItem[];
  customers: CustomerItem[];
  invoices: InvoiceItem[];
  purchases: PurchaseItem[];
  expenses: ExpenseItem[];
  repairs: RepairTicketItem[];
  serviceRequests: ServiceRequestItem[];
  whatsAppOrders: WhatsAppOrderItem[];
  onNavigate: (tab: AdminTabKey) => void;
}) {
  const activeCategories = categories.filter((c) => !c.archived);
  const newOrders = whatsAppOrders.filter(
    (o) => o.status === 'New Order' || o.status === 'Enquiry'
  ).length;
  const completedOrders = whatsAppOrders.filter((o) => o.status === 'Completed').length;
  const pendingRepairs = repairs.filter(
    (r) => r.status !== 'Delivered' && r.status !== 'Cancelled'
  ).length;
  const completedRepairs = repairs.filter(
    (r) => r.status === 'Completed' || r.status === 'Ready for Delivery' || r.status === 'Delivered'
  ).length;

  const totalSales = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.amountReceived, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalPurchases = purchases.reduce((s, p) => s + p.totalCost, 0);
  const lowStock = products.filter((p) => p.stockQty <= p.lowStockThreshold);

  const kpis = [
    { label: 'Total Products', value: String(products.length), tab: 'products' as AdminTabKey },
    { label: 'Total Categories', value: String(activeCategories.length), tab: 'categories' as AdminTabKey },
    { label: 'Total Orders', value: String(whatsAppOrders.length), tab: 'orders' as AdminTabKey },
    { label: 'New Orders', value: String(newOrders), tab: 'orders' as AdminTabKey },
    { label: 'Completed Orders', value: String(completedOrders), tab: 'orders' as AdminTabKey },
    { label: 'Pending Repairs', value: String(pendingRepairs), tab: 'repairs' as AdminTabKey },
    { label: 'Completed Repairs', value: String(completedRepairs), tab: 'repairs' as AdminTabKey },
    { label: 'Total Customers', value: String(customers.length), tab: 'customers' as AdminTabKey }
  ];

  const recentActivities = [
    ...whatsAppOrders.slice(0, 4).map((o) => ({
      id: `ord-${o.id}`,
      title: `Order ${o.orderRef} • ${o.customerName}`,
      meta: `${o.productName} • ${o.status}`,
      date: formatTimestamp(o.createdAt),
      tab: 'orders' as AdminTabKey
    })),
    ...repairs.slice(0, 4).map((r) => ({
      id: `rep-${r.id}`,
      title: `Repair ${r.ticketNumber} • ${r.deviceBrand} ${r.deviceModel}`,
      meta: `${r.customerName} • ${r.status}`,
      date: formatTimestamp(r.updatedAt || r.createdAt),
      tab: 'repairs' as AdminTabKey
    })),
    ...serviceRequests.slice(0, 3).map((sr) => ({
      id: `sr-${sr.id}`,
      title: `Service Request • ${sr.customerName}`,
      meta: `${sr.deviceBrand} ${sr.deviceModel} • ${sr.status}`,
      date: formatTimestamp(sr.createdAt),
      tab: 'repairs' as AdminTabKey
    }))
  ].slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeadline
        title="Shop Dashboard"
        subtitle="Live summary of products, categories, customer orders, repairs, and finances."
      />

      {/* Primary 8 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.tab)}
            className="rounded-xl border border-[#E5E5E5] bg-white p-4 text-left transition hover:border-[#111111]"
          >
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#666666]">
              {kpi.label}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#111111]">{kpi.value}</p>
          </button>
        ))}
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
          <p className="text-xs font-semibold text-[#666666]">Total Billed Sales</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#111111]">
            {formatCurrencyExact(totalSales, currencySymbol)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
          <p className="text-xs font-semibold text-[#666666]">Payments Collected</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#111111]">
            {formatCurrencyExact(totalCollected, currencySymbol)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
          <p className="text-xs font-semibold text-[#666666]">Purchases & Expenses</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#111111]">
            {formatCurrencyExact(totalPurchases + totalExpenses, currencySymbol)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Activities */}
        <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111111]">Recent Activities</h3>
            <SecondaryButton type="button" onClick={() => onNavigate('orders')} className="px-2.5 py-1 text-xs">
              View Orders
            </SecondaryButton>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-[#666666]">No recent orders or repair tickets yet.</p>
          ) : (
            <div className="divide-y divide-[#E5E5E5]">
              {recentActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onNavigate(act.tab)}
                  className="flex w-full items-center justify-between py-2.5 text-left hover:bg-[#F7F7F7] px-2 rounded"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-bold text-[#111111]">{act.title}</p>
                    <p className="truncate text-xs text-[#666666]">{act.meta}</p>
                  </div>
                  <span className="shrink-0 text-[11px] font-mono text-[#666666]">{act.date}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Low Stock Alerts */}
        <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111111]">Low Stock Alerts</h3>
            <StatusBadge
              label={`${lowStock.length} items`}
              tone={lowStock.length > 0 ? 'warning' : 'success'}
            />
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-[#666666]">All catalog products are above threshold.</p>
          ) : (
            <div className="divide-y divide-[#E5E5E5]">
              {lowStock.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-bold text-[#111111]">{item.name}</p>
                    <p className="truncate text-xs text-[#666666]">
                      {item.brand} {item.model} • SKU {item.sku}
                    </p>
                  </div>
                  <StatusBadge label={`Stock: ${item.stockQty}`} tone="danger" />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
