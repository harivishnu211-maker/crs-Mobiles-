import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  MessageCircle,
  Plus,
  Trash2
} from 'lucide-react';
import {
  ModalShell,
  PageHeadline,
  PrimaryButton,
  SecondaryButton,
  StatusBadge
} from '../../components/UiPrimitives';
import {
  deleteWhatsAppOrderRecord,
  generateInvoiceFromOrder,
  saveWhatsAppOrderRecord,
  updateOrderStatus
} from '../../services/crsService';
import {
  ORDER_STATUS_LIST,
  type AdminPrivateSettings,
  type InvoiceItem,
  type PublicShopConfig,
  type WhatsAppOrderItem,
  type WhatsAppOrderStatus
} from '../../types/crs';
import { formatCurrencyExact, formatTimestamp, generateRefCode } from '../../utils/formatters';
import { downloadInvoicePdf, shareInvoiceThroughWhatsApp } from '../../utils/pdfInvoice';
import { buildOrderStatusUpdateMessage, openWhatsAppChat } from '../../utils/whatsapp';

export function AdminOrders({
  orders,
  invoices,
  shopConfig,
  adminSettings,
  onNotify
}: {
  orders: WhatsAppOrderItem[];
  invoices: InvoiceItem[];
  shopConfig: PublicShopConfig;
  adminSettings: AdminPrivateSettings;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailOrder, setDetailOrder] = useState<WhatsAppOrderItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const statusTone = (status: WhatsAppOrderStatus) => {
    if (status === 'Completed' || status === 'Confirmed' || status === 'Ready for Collection') return 'success';
    if (status === 'Cancelled') return 'danger';
    return 'warning';
  };

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Order Management"
        subtitle="Manage website & WhatsApp orders, update statuses, generate digital PDF invoices, and notify customers."
        action={
          <PrimaryButton type="button" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            Log Order
          </PrimaryButton>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Order Ref (CRS-ORD-...), customer name, mobile, or product..."
          className="flex-1 rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm font-semibold"
        >
          <option value="All">All Statuses</option>
          {ORDER_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#666666]">
          No orders matching your filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const linkedInvoice = invoices.find(
              (inv) => inv.id === order.invoiceId || inv.orderRef === order.orderRef
            );
            return (
              <div
                key={order.id}
                className="rounded-xl border border-[#E5E5E5] bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#111111]">
                        {order.orderRef}
                      </span>
                      <span className="text-xs text-[#666666]">
                        • {order.orderDate || formatTimestamp(order.createdAt)}
                      </span>
                      {order.fulfillmentType && (
                        <span className="rounded border border-[#E5E5E5] bg-[#F7F7F7] px-2 py-0.5 text-[11px] font-semibold">
                          {order.fulfillmentType}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-[#111111]">
                      {order.customerName} ({order.customerPhone})
                    </h3>
                    <p className="text-xs text-[#666666]">
                      {order.productName} • Qty {order.quantity} •{' '}
                      <strong className="font-mono text-[#111111]">
                        {formatCurrencyExact(order.totalAmount, shopConfig.currencySymbol)}
                      </strong>
                    </p>
                  </div>
                  <StatusBadge label={order.status} tone={statusTone(order.status)} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] pt-3">
                  <select
                    value={order.status}
                    onChange={async (e) => {
                      const next = e.target.value as WhatsAppOrderStatus;
                      await updateOrderStatus(order.id, next);
                      onNotify(`Order ${order.orderRef} marked as ${next}.`);
                    }}
                    className="rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {ORDER_STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap items-center gap-2">
                    <SecondaryButton
                      type="button"
                      onClick={() => setDetailOrder(order)}
                      className="px-2.5 py-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </SecondaryButton>

                    {linkedInvoice ? (
                      <>
                        <SecondaryButton
                          type="button"
                          onClick={async () => {
                            await downloadInvoicePdf(linkedInvoice, shopConfig, adminSettings);
                            onNotify(`Downloaded ${linkedInvoice.invoiceNumber}.pdf`);
                          }}
                          className="px-2.5 py-1.5 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {linkedInvoice.invoiceNumber}
                        </SecondaryButton>
                        <PrimaryButton
                          type="button"
                          onClick={async () => {
                            await shareInvoiceThroughWhatsApp(linkedInvoice, shopConfig, adminSettings);
                            onNotify('Invoice PDF ready & WhatsApp opened.');
                          }}
                          className="px-2.5 py-1.5 text-xs"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Resend Invoice
                        </PrimaryButton>
                      </>
                    ) : (
                      <PrimaryButton
                        type="button"
                        onClick={async () => {
                          const inv = await generateInvoiceFromOrder({
                            order,
                            adminSettings,
                            invoiceCount: invoices.length
                          });
                          await downloadInvoicePdf(inv, shopConfig, adminSettings);
                          onNotify(`Confirmed order & generated ${inv.invoiceNumber}.pdf`);
                        }}
                        className="px-2.5 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm & Generate Invoice
                      </PrimaryButton>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppChat(
                          order.customerPhone || shopConfig.whatsappNumber,
                          buildOrderStatusUpdateMessage(shopConfig, order)
                        )
                      }
                      className="rounded-lg border border-[#E5E5E5] p-1.5 text-[#111111] hover:bg-[#F7F7F7]"
                      title="Send WhatsApp status update"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await deleteWhatsAppOrderRecord(order.id);
                        onNotify(`Removed order ${order.orderRef}`);
                      }}
                      className="rounded-lg border border-[#E5E5E5] p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete order"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {detailOrder && (
        <ModalShell title={`Order ${detailOrder.orderRef}`} onClose={() => setDetailOrder(null)}>
          <div className="space-y-4 text-sm">
            <div className="rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3.5 space-y-1">
              <p className="font-bold text-[#111111]">{detailOrder.customerName}</p>
              <p className="text-xs text-[#666666]">Mobile: {detailOrder.customerPhone}</p>
              {detailOrder.fulfillmentType && (
                <p className="text-xs text-[#666666]">Preference: {detailOrder.fulfillmentType}</p>
              )}
              {detailOrder.deliveryAddress && (
                <p className="text-xs text-[#666666]">Address: {detailOrder.deliveryAddress}</p>
              )}
              {detailOrder.customerMessage && (
                <p className="text-xs text-[#111111] pt-1">
                  Instructions: {detailOrder.customerMessage}
                </p>
              )}
            </div>

            <div className="divide-y divide-[#E5E5E5] border-y border-[#E5E5E5]">
              {(detailOrder.items && detailOrder.items.length > 0
                ? detailOrder.items
                : [
                    {
                      productId: detailOrder.productId,
                      productName: detailOrder.productName,
                      brand: detailOrder.brand,
                      model: detailOrder.model,
                      quantity: detailOrder.quantity,
                      unitPrice: detailOrder.unitPrice,
                      lineTotal: detailOrder.totalAmount
                    }
                  ]
              ).map((line, i) => (
                <div key={i} className="flex justify-between py-2.5">
                  <div>
                    <p className="font-bold">{line.productName}</p>
                    <p className="text-xs text-[#666666]">
                      {line.brand} {line.model} × {line.quantity}
                    </p>
                  </div>
                  <span className="font-mono font-bold">
                    {formatCurrencyExact(line.lineTotal, shopConfig.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-between font-mono text-base font-bold">
              <span>Order Total</span>
              <span>{formatCurrencyExact(detailOrder.totalAmount, shopConfig.currencySymbol)}</span>
            </div>
          </div>
        </ModalShell>
      )}

      {showCreate && (
        <QuickOrderModal
          onClose={() => setShowCreate(false)}
          onSaved={(msg) => {
            setShowCreate(false);
            onNotify(msg);
          }}
        />
      )}
    </div>
  );
}

export function AdminWhatsAppIntegration({
  shopConfig,
  adminSettings,
  orders
}: {
  shopConfig: PublicShopConfig;
  adminSettings: AdminPrivateSettings;
  orders: WhatsAppOrderItem[];
}) {
  return (
    <div className="space-y-5">
      <PageHeadline
        title="WhatsApp Integration"
        subtitle="Direct WhatsApp ordering, invoice sharing, and service status update configuration."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Click-to-Chat Ordering</h3>
            <StatusBadge label="Active" tone="success" />
          </div>
          <p className="text-xs text-[#666666] leading-relaxed">
            Customers submit orders directly on the website (saved to Firestore with a{' '}
            <code className="font-mono">CRS-ORD-XXXX</code> reference) and open WhatsApp with a pre-filled message addressed to{' '}
            <strong>+{shopConfig.whatsappNumber}</strong>.
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">WhatsApp Business Cloud API</h3>
            <StatusBadge
              label={adminSettings.whatsappApiEnabled ? 'Configured' : 'Manual Fallback Mode'}
              tone={adminSettings.whatsappApiEnabled ? 'success' : 'warning'}
            />
          </div>
          <p className="text-xs text-[#666666] leading-relaxed">
            Automated server-side document and template delivery requires a Meta WhatsApp Business Cloud API token deployed on Firebase Cloud Functions / backend secrets. Until connected, all order, invoice PDF, and repair status updates safely use direct click-to-chat & device share.
          </p>
          {adminSettings.whatsappPhoneNumberId && (
            <p className="text-xs font-mono text-[#111111]">
              Phone Number ID: {adminSettings.whatsappPhoneNumberId}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
        <h3 className="text-base font-bold">Recent Website & WhatsApp Orders ({orders.length})</h3>
        {orders.slice(0, 6).map((o) => (
          <div key={o.id} className="flex items-center justify-between border-t border-[#E5E5E5] pt-2.5 text-xs sm:text-sm">
            <div>
              <span className="font-mono font-bold">{o.orderRef}</span> — {o.customerName} ({o.customerPhone})
            </div>
            <StatusBadge label={o.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickOrderModal({ onClose, onSaved }: { onClose: () => void; onSaved: (m: string) => void }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [totalAmount, setTotalAmount] = useState(0);
  const [status, setStatus] = useState<WhatsAppOrderStatus>('Confirmed');

  return (
    <ModalShell title="Log Order" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!customerName.trim() || !productName.trim()) return;
          await saveWhatsAppOrderRecord({
            id: '',
            orderRef: generateRefCode('CRS-ORD'),
            customerName,
            customerPhone,
            productId: '',
            productName,
            brand: '',
            model: '',
            quantity,
            unitPrice: quantity > 0 ? totalAmount / quantity : totalAmount,
            totalAmount,
            fulfillmentType: 'Store Collection',
            deliveryAddress: '',
            orderDate: new Date().toISOString().slice(0, 10),
            customerMessage: '',
            status,
            notes: '',
            source: 'Admin'
          });
          onSaved('Order saved.');
        }}
        className="space-y-3"
      >
        <input
          type="text"
          placeholder="Customer Name *"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="tel"
          placeholder="Customer Mobile *"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Product Name *"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            value={totalAmount}
            onChange={(e) => setTotalAmount(Number(e.target.value))}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as WhatsAppOrderStatus)}
          className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
        >
          {ORDER_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <PrimaryButton type="submit" className="w-full">
          Save Order
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}
