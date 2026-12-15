import React, { useMemo, useState } from 'react';
import { Download, Eye, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { ModalShell, PageHeadline, PrimaryButton, SecondaryButton, StatusBadge } from '../../components/UiPrimitives';
import { createDigitalInvoice, updateInvoicePayment } from '../../services/crsService';
import type {
  AdminPrivateSettings,
  CustomerItem,
  InvoiceItem,
  InvoiceLineItem,
  ProductItem,
  PublicShopConfig
} from '../../types/crs';
import { formatCurrencyExact, formatTimestamp, getEffectivePrice } from '../../utils/formatters';
import { downloadInvoicePdf, shareInvoiceThroughWhatsApp } from '../../utils/pdfInvoice';

export function AdminBilling({
  invoices,
  products,
  customers,
  shopConfig,
  adminSettings,
  onNotify
}: {
  invoices: InvoiceItem[];
  products: ProductItem[];
  customers: CustomerItem[];
  shopConfig: PublicShopConfig;
  adminSettings: AdminPrivateSettings;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceItem | null>(null);
  const [paymentEditInvoice, setPaymentEditInvoice] = useState<InvoiceItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'All' && inv.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        (inv.orderRef || '').toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, statusFilter]);

  const handleDownloadPdf = async (inv: InvoiceItem) => {
    try {
      await downloadInvoicePdf(inv, shopConfig, adminSettings);
      onNotify(`Downloaded ${inv.invoiceNumber}.pdf`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to generate PDF.');
    }
  };

  const handleShareWhatsApp = async (inv: InvoiceItem) => {
    try {
      const mode = await shareInvoiceThroughWhatsApp(inv, shopConfig, adminSettings);
      onNotify(
        mode === 'shared_file'
          ? `Shared ${inv.invoiceNumber}.pdf via device share sheet.`
          : `Downloaded ${inv.invoiceNumber}.pdf and opened WhatsApp to attach & send.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to share invoice.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Invoice Management"
        subtitle="Digital PDF invoices with CRS branding, configurable GST details, payment records, and WhatsApp sharing."
        action={
          <PrimaryButton type="button" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            New Digital Invoice
          </PrimaryButton>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by invoice no (CRS-INV-...), order ref, customer name, or mobile..."
          className="flex-1 rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm font-semibold"
        >
          <option value="All">All Payment Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#666666]">
          No digital invoices found. Confirm an order or create a new invoice to generate a PDF.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inv) => (
            <div key={inv.id} className="rounded-xl border border-[#E5E5E5] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-sm font-bold text-[#111111]">{inv.invoiceNumber}</p>
                    {inv.orderRef && (
                      <span className="rounded border border-[#E5E5E5] bg-[#F7F7F7] px-2 py-0.5 font-mono text-[11px] font-semibold">
                        {inv.orderRef}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-0.5 text-base font-bold text-[#111111]">{inv.customerName}</h3>
                  <p className="text-xs text-[#666666]">
                    {inv.customerPhone || 'No mobile'} • {formatTimestamp(inv.createdAt)} •{' '}
                    {inv.items.length} line item{inv.items.length === 1 ? '' : 's'}
                  </p>
                </div>
                <StatusBadge
                  label={inv.paymentStatus}
                  tone={
                    inv.paymentStatus === 'Paid'
                      ? 'success'
                      : inv.paymentStatus === 'Partial'
                        ? 'warning'
                        : 'danger'
                  }
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] pt-3 text-xs sm:text-sm">
                <div className="flex flex-wrap gap-4 font-mono">
                  <span>
                    Total: <strong>{formatCurrencyExact(inv.grandTotal, shopConfig.currencySymbol)}</strong>
                  </span>
                  <span>
                    Received:{' '}
                    <strong>{formatCurrencyExact(inv.amountReceived, shopConfig.currencySymbol)}</strong>
                  </span>
                  <span>
                    Balance:{' '}
                    <strong>{formatCurrencyExact(inv.outstandingBalance, shopConfig.currencySymbol)}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => setPreviewInvoice(inv)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => void handleDownloadPdf(inv)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </SecondaryButton>
                  <PrimaryButton
                    type="button"
                    onClick={() => void handleShareWhatsApp(inv)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </PrimaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => setPaymentEditInvoice(inv)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    Update Payment
                  </SecondaryButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateInvoiceModal
          products={products}
          customers={customers}
          invoiceCount={invoices.length}
          adminSettings={adminSettings}
          currencySymbol={shopConfig.currencySymbol}
          onClose={() => setShowCreate(false)}
          onCreated={(msg) => {
            setShowCreate(false);
            onNotify(msg);
          }}
        />
      )}

      {previewInvoice && (
        <ModalShell title={`Invoice ${previewInvoice.invoiceNumber}`} onClose={() => setPreviewInvoice(null)}>
          <div className="space-y-4 text-sm">
            <div className="border-b border-[#E5E5E5] pb-3 flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-[#111111]">{shopConfig.shopName}</h4>
                <p className="text-xs text-[#666666]">{shopConfig.address}</p>
                <p className="text-xs text-[#666666]">
                  Customer: <strong>{previewInvoice.customerName}</strong>{' '}
                  {previewInvoice.customerPhone ? `(${previewInvoice.customerPhone})` : ''}
                </p>
                {previewInvoice.customerGstin && (
                  <p className="text-xs text-[#666666]">Customer GSTIN: {previewInvoice.customerGstin}</p>
                )}
              </div>
              {shopConfig.logoUrl && (
                <img
                  src={shopConfig.logoUrl}
                  alt={shopConfig.shopName}
                  className="h-11 w-11 rounded border border-[#E5E5E5] object-contain p-0.5 shrink-0"
                />
              )}
            </div>
            <div className="divide-y divide-[#E5E5E5]">
              {previewInvoice.items.map((line, i) => (
                <div key={i} className="flex justify-between py-2">
                  <div>
                    <p className="font-bold text-[#111111]">{line.productName}</p>
                    <p className="text-xs text-[#666666]">
                      {line.brand} {line.model} × {line.quantity} @{' '}
                      {formatCurrencyExact(line.unitPrice, shopConfig.currencySymbol)}
                    </p>
                  </div>
                  <span className="font-mono font-bold">
                    {formatCurrencyExact(line.lineTotal, shopConfig.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
            <div className="space-y-1 border-t border-[#E5E5E5] pt-3 font-mono text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrencyExact(previewInvoice.subtotal, shopConfig.currencySymbol)}</span>
              </div>
              {previewInvoice.gstEnabled && previewInvoice.gstAmount > 0 && (
                <div className="flex justify-between">
                  <span>GST</span>
                  <span>{formatCurrencyExact(previewInvoice.gstAmount, shopConfig.currencySymbol)}</span>
                </div>
              )}
              {previewInvoice.discount > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatCurrencyExact(previewInvoice.discount, shopConfig.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Grand Total</span>
                <strong>{formatCurrencyExact(previewInvoice.grandTotal, shopConfig.currencySymbol)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Amount Received</span>
                <span>{formatCurrencyExact(previewInvoice.amountReceived, shopConfig.currencySymbol)}</span>
              </div>
              <div className="flex justify-between">
                <span>Outstanding Balance</span>
                <strong>
                  {formatCurrencyExact(previewInvoice.outstandingBalance, shopConfig.currencySymbol)}
                </strong>
              </div>
            </div>
            {previewInvoice.warrantyDetails && (
              <p className="text-xs text-[#666666]">Warranty: {previewInvoice.warrantyDetails}</p>
            )}
            <div className="flex gap-2">
              <SecondaryButton
                type="button"
                onClick={() => void handleDownloadPdf(previewInvoice)}
                className="flex-1"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </SecondaryButton>
              <PrimaryButton
                type="button"
                onClick={() => void handleShareWhatsApp(previewInvoice)}
                className="flex-1"
              >
                <MessageCircle className="h-4 w-4" />
                Share via WhatsApp
              </PrimaryButton>
            </div>
          </div>
        </ModalShell>
      )}

      {paymentEditInvoice && (
        <RecordPaymentModal
          invoice={paymentEditInvoice}
          currencySymbol={shopConfig.currencySymbol}
          onClose={() => setPaymentEditInvoice(null)}
          onSaved={(msg) => {
            setPaymentEditInvoice(null);
            onNotify(msg);
          }}
        />
      )}
    </div>
  );
}

interface DraftLine {
  productId: string;
  productName: string;
  brand: string;
  model: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
}

function CreateInvoiceModal({
  products,
  customers,
  invoiceCount,
  adminSettings,
  currencySymbol,
  onClose,
  onCreated
}: {
  products: ProductItem[];
  customers: CustomerItem[];
  invoiceCount: number;
  adminSettings: AdminPrivateSettings;
  currencySymbol: string;
  onClose: () => void;
  onCreated: (msg: string) => void;
}) {
  const firstProd = products[0];
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([
    {
      productId: firstProd?.id || '',
      productName: firstProd?.name || '',
      brand: firstProd?.brand || '',
      model: firstProd?.model || '',
      quantity: 1,
      unitPrice: firstProd ? getEffectivePrice(firstProd) : 0,
      gstRate: firstProd?.gstRate ?? adminSettings.defaultGstRate ?? 18
    }
  ]);
  const [gstEnabled, setGstEnabled] = useState(
    Boolean(adminSettings.gstByDefault && adminSettings.gstin)
  );
  const [discount, setDiscount] = useState(0);
  const [amountReceived, setAmountReceived] = useState(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentNotes, setPaymentNotes] = useState('');
  const [warrantyDetails, setWarrantyDetails] = useState(
    firstProd?.warrantyInfo || '1 Year Brand Warranty'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const gstAmt = gstEnabled
    ? lines.reduce((sum, l) => sum + (l.quantity * l.unitPrice * l.gstRate) / 100, 0)
    : 0;
  const grandTotal = Math.max(0, subtotal + gstAmt - discount);

  const handleCustomerPick = (id: string) => {
    setSelectedCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone);
      setCustomerGstin(c.gstin || '');
    }
  };

  const updateLine = (idx: number, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const handleLineProductPick = (idx: number, productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) {
      updateLine(idx, { productId: '' });
      return;
    }
    updateLine(idx, {
      productId: p.id,
      productName: p.name,
      brand: p.brand,
      model: p.model,
      unitPrice: getEffectivePrice(p),
      gstRate: p.gstRate ?? adminSettings.defaultGstRate ?? 18
    });
    if (idx === 0 && p.warrantyInfo) {
      setWarrantyDetails(p.warrantyInfo);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter((l) => l.productName.trim());
    if (!customerName.trim() || validLines.length === 0) {
      setError('Customer name and at least one item are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const mappedLines: InvoiceLineItem[] = validLines.map((l) => {
        const lineSubtotal = l.quantity * l.unitPrice;
        const lineGst = gstEnabled ? (lineSubtotal * l.gstRate) / 100 : 0;
        return {
          productId: l.productId,
          productName: l.productName.trim(),
          brand: l.brand.trim(),
          model: l.model.trim(),
          hsnSac: '8517',
          quantity: Math.max(1, l.quantity),
          unitPrice: l.unitPrice,
          gstRate: gstEnabled ? l.gstRate : 0,
          lineSubtotal,
          lineGst,
          lineTotal: lineSubtotal + lineGst
        };
      });

      await createDigitalInvoice({
        customerId: selectedCustomerId,
        customerName,
        customerPhone,
        customerGstin,
        gstEnabled,
        businessRegNumber: adminSettings.businessRegNumber,
        invoicePrefix: adminSettings.invoicePrefix,
        invoiceCount,
        discount,
        amountReceived,
        paymentReceivedDate: paymentDate,
        paymentNotes,
        warrantyDetails,
        notes: '',
        items: mappedLines
      });
      onCreated('Digital invoice saved permanently.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create invoice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Create Digital Invoice" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {customers.length > 0 && (
          <div>
            <label className="block text-xs font-semibold mb-1">Select Customer (Optional)</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleCustomerPick(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
            >
              <option value="">Walk-in / New Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Customer Name *</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Customer Mobile</label>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111111]">Invoice Line Items</span>
            <button
              type="button"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    productId: '',
                    productName: '',
                    brand: '',
                    model: '',
                    quantity: 1,
                    unitPrice: 0,
                    gstRate: adminSettings.defaultGstRate || 18
                  }
                ])
              }
              className="text-xs font-bold underline"
            >
              + Add Item
            </button>
          </div>

          {lines.map((line, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-[#E5E5E5] bg-white p-2.5">
              {products.length > 0 && (
                <select
                  value={line.productId}
                  onChange={(e) => handleLineProductPick(idx, e.target.value)}
                  className="w-full rounded border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Custom Item / Service Charge</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatCurrencyExact(getEffectivePrice(p), currencySymbol)}
                    </option>
                  ))}
                </select>
              )}
              <div className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Item Name *"
                  value={line.productName}
                  onChange={(e) => updateLine(idx, { productName: e.target.value })}
                  className="col-span-6 rounded border border-[#E5E5E5] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={line.quantity}
                  onChange={(e) => updateLine(idx, { quantity: Math.max(1, Number(e.target.value)) })}
                  className="col-span-2 rounded border border-[#E5E5E5] px-2 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Price"
                  value={line.unitPrice}
                  onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
                  className="col-span-3 rounded border border-[#E5E5E5] px-2 py-1.5 text-xs"
                />
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 text-red-600 flex justify-center"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Discount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Amount Received</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={amountReceived}
              onChange={(e) => setAmountReceived(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Payment Date</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Warranty Details</label>
            <input
              type="text"
              value={warrantyDetails}
              onChange={(e) => setWarrantyDetails(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Customer GSTIN (Optional)</label>
            <input
              type="text"
              value={customerGstin}
              onChange={(e) => setCustomerGstin(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Payment Notes (Manual Record)</label>
          <input
            type="text"
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
            placeholder="e.g. Paid at store counter / UPI"
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={gstEnabled}
            onChange={(e) => setGstEnabled(e.target.checked)}
          />
          Include Applicable GST ({adminSettings.defaultGstRate}%)
          {!adminSettings.gstin && (
            <span className="font-normal text-[#666666]">(configure GSTIN in Website Settings)</span>
          )}
        </label>

        <div className="flex items-center justify-between rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-sm font-bold">
          <span>Grand Total</span>
          <span className="font-mono">{formatCurrencyExact(grandTotal, currencySymbol)}</span>
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Generating Invoice...' : 'Save Confirmed Sale & Digital Invoice'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}

function RecordPaymentModal({
  invoice,
  currencySymbol,
  onClose,
  onSaved
}: {
  invoice: InvoiceItem;
  currencySymbol: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [received, setReceived] = useState(invoice.amountReceived);
  const [date, setDate] = useState(invoice.paymentReceivedDate || new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState(invoice.paymentNotes);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateInvoicePayment({
      invoiceId: invoice.id,
      grandTotal: invoice.grandTotal,
      amountReceived: received,
      paymentReceivedDate: date,
      paymentNotes: notes
    });
    setSaving(false);
    onSaved(`Updated payment record for ${invoice.invoiceNumber}`);
  };

  return (
    <ModalShell title={`Payment Record • ${invoice.invoiceNumber}`} onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-3">
        <p className="text-xs text-[#666666]">
          Invoice Total: <strong>{formatCurrencyExact(invoice.grandTotal, currencySymbol)}</strong>
        </p>
        <div>
          <label className="block text-xs font-semibold mb-1">Amount Received</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={received}
            onChange={(e) => setReceived(Number(e.target.value))}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Payment Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Payment Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Updating...' : 'Save Payment Record'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}
