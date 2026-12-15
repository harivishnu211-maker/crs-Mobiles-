import React, { useMemo, useState } from 'react';
import { Camera, Download, KeyRound, Plus, Trash2 } from 'lucide-react';
import {
  ModalShell,
  PageHeadline,
  PrimaryButton,
  SecondaryButton,
  StatusBadge
} from '../../components/UiPrimitives';
import { useAuth } from '../../contexts/AuthContext';
import {
  addAuthorizedEmailRecord,
  deleteCustomerRecord,
  removeAuthorizedEmailRecord,
  saveCustomerRecord,
  saveShopAndAdminConfig
} from '../../services/crsService';
import type {
  AdminPrivateSettings,
  AuthorizedEmailItem,
  CustomerItem,
  InvoiceItem,
  PublicShopConfig,
  RepairTicketItem,
  WhatsAppOrderItem
} from '../../types/crs';
import { formatCurrencyExact, formatTimestamp, normalizePhoneLast10 } from '../../utils/formatters';
import { compressImageFileToBase64 } from '../../utils/imageCompress';
import { downloadInvoicePdf } from '../../utils/pdfInvoice';

export function AdminCustomers({
  customers,
  orders,
  invoices,
  repairs,
  shopConfig,
  adminSettings,
  onNotify
}: {
  customers: CustomerItem[];
  orders: WhatsAppOrderItem[];
  invoices: InvoiceItem[];
  repairs: RepairTicketItem[];
  shopConfig: PublicShopConfig;
  adminSettings: AdminPrivateSettings;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<CustomerItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const digits = normalizePhoneLast10(search);
    return customers.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (digits.length >= 4 && normalizePhoneLast10(c.phone).includes(digits))
      );
    });
  }, [customers, search]);

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Customer Management"
        subtitle="Search customers by mobile number and inspect order, invoice, and mobile repair history."
        action={
          <PrimaryButton
            type="button"
            onClick={() =>
              setEditingCustomer({
                id: '',
                name: '',
                phone: '',
                email: '',
                address: '',
                gstin: '',
                notes: '',
                totalSpent: 0
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </PrimaryButton>
        }
      />

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search customer by name or mobile number..."
        className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#666666]">
          No customer records found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((c) => {
            const custPhone = normalizePhoneLast10(c.phone);
            const orderCount = orders.filter(
              (o) => normalizePhoneLast10(o.customerPhone) === custPhone && custPhone
            ).length;
            const repairCount = repairs.filter(
              (r) => normalizePhoneLast10(r.customerPhone) === custPhone && custPhone
            ).length;

            return (
              <div
                key={c.id}
                className="rounded-xl border border-[#E5E5E5] bg-white p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h3 className="font-bold text-[#111111] truncate">{c.name}</h3>
                  <p className="text-xs text-[#666666]">{c.phone}</p>
                  <p className="mt-1 text-xs text-[#666666]">
                    Orders: {orderCount} • Repairs: {repairCount} • Spent:{' '}
                    <strong className="font-mono text-[#111111]">
                      {formatCurrencyExact(c.totalSpent, shopConfig.currencySymbol)}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <SecondaryButton
                    type="button"
                    onClick={() => setHistoryCustomer(c)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    History
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => setEditingCustomer(c)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    Edit
                  </SecondaryButton>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCustomerRecord(c.id);
                      onNotify(`Deleted customer ${c.name}.`);
                    }}
                    className="rounded-lg border border-[#E5E5E5] p-1.5 text-red-600 hover:bg-red-50"
                    aria-label="Delete customer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingCustomer && (
        <CustomerFormModal
          initial={editingCustomer}
          onClose={() => setEditingCustomer(null)}
          onSaved={(msg) => {
            setEditingCustomer(null);
            onNotify(msg);
          }}
        />
      )}

      {historyCustomer && (
        <ModalShell title={`${historyCustomer.name} • Customer History`} onClose={() => setHistoryCustomer(null)}>
          <div className="space-y-4 text-sm">
            <div className="rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3 text-xs space-y-0.5">
              <p>
                Mobile: <strong>{historyCustomer.phone}</strong>
              </p>
              {historyCustomer.email && <p>Email: {historyCustomer.email}</p>}
              {historyCustomer.address && <p>Address: {historyCustomer.address}</p>}
            </div>

            <div>
              <h4 className="font-bold text-[#111111] mb-1.5">Orders</h4>
              {orders.filter(
                (o) =>
                  normalizePhoneLast10(o.customerPhone) === normalizePhoneLast10(historyCustomer.phone)
              ).length === 0 ? (
                <p className="text-xs text-[#666666]">No orders matched this mobile number.</p>
              ) : (
                orders
                  .filter(
                    (o) =>
                      normalizePhoneLast10(o.customerPhone) ===
                      normalizePhoneLast10(historyCustomer.phone)
                  )
                  .map((o) => (
                    <div key={o.id} className="flex justify-between py-1.5 border-b border-[#E5E5E5] text-xs">
                      <span>
                        <strong className="font-mono">{o.orderRef}</strong> • {o.productName}
                      </span>
                      <StatusBadge label={o.status} />
                    </div>
                  ))
              )}
            </div>

            <div>
              <h4 className="font-bold text-[#111111] mb-1.5">Invoices</h4>
              {invoices.filter(
                (i) =>
                  i.customerId === historyCustomer.id ||
                  normalizePhoneLast10(i.customerPhone) === normalizePhoneLast10(historyCustomer.phone)
              ).length === 0 ? (
                <p className="text-xs text-[#666666]">No invoices matched this customer.</p>
              ) : (
                invoices
                  .filter(
                    (i) =>
                      i.customerId === historyCustomer.id ||
                      normalizePhoneLast10(i.customerPhone) ===
                        normalizePhoneLast10(historyCustomer.phone)
                  )
                  .map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between py-1.5 border-b border-[#E5E5E5] text-xs"
                    >
                      <span>
                        <strong className="font-mono">{inv.invoiceNumber}</strong> •{' '}
                        {formatTimestamp(inv.createdAt)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold">
                          {formatCurrencyExact(inv.grandTotal, shopConfig.currencySymbol)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void downloadInvoicePdf(inv, shopConfig, adminSettings)}
                          className="rounded border border-[#E5E5E5] p-1 hover:bg-[#F7F7F7]"
                          title="Download Invoice PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>

            <div>
              <h4 className="font-bold text-[#111111] mb-1.5">Mobile Service History</h4>
              {repairs.filter(
                (r) =>
                  normalizePhoneLast10(r.customerPhone) === normalizePhoneLast10(historyCustomer.phone)
              ).length === 0 ? (
                <p className="text-xs text-[#666666]">No repair records matched this mobile number.</p>
              ) : (
                repairs
                  .filter(
                    (r) =>
                      normalizePhoneLast10(r.customerPhone) ===
                      normalizePhoneLast10(historyCustomer.phone)
                  )
                  .map((r) => (
                    <div key={r.id} className="flex justify-between py-1.5 border-b border-[#E5E5E5] text-xs">
                      <span>
                        <strong className="font-mono">{r.ticketNumber}</strong> • {r.deviceBrand}{' '}
                        {r.deviceModel}
                      </span>
                      <StatusBadge label={r.status} />
                    </div>
                  ))
              )}
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

function CustomerFormModal({
  initial,
  onClose,
  onSaved
}: {
  initial: CustomerItem;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [form, setForm] = useState<CustomerItem>(initial);
  const [saving, setSaving] = useState(false);

  return (
    <ModalShell title={form.id ? 'Edit Customer' : 'Add Customer'} onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.name.trim() || form.phone.trim().length < 5) return;
          setSaving(true);
          await saveCustomerRecord(form);
          setSaving(false);
          onSaved(`Saved customer ${form.name}.`);
        }}
        className="space-y-3"
      >
        <input
          type="text"
          placeholder="Customer Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="tel"
          placeholder="Mobile Number *"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="email"
          placeholder="Email (optional)"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Address (optional)"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Saving...' : 'Save Customer'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}

export function AdminWebsiteSettings({
  shopConfig,
  adminSettings,
  onNotify
}: {
  shopConfig: PublicShopConfig;
  adminSettings: AdminPrivateSettings;
  onNotify: (msg: string) => void;
}) {
  const [pub, setPub] = useState<PublicShopConfig>(shopConfig);
  const [priv, setPriv] = useState<AdminPrivateSettings>(adminSettings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveShopAndAdminConfig(pub, priv);
      onNotify('Website, invoice, GST, and WhatsApp settings saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeadline
        title="Website Settings"
        subtitle="Configure CRS Shopping Centre branding, logo, Gudalur address, WhatsApp number, social links, GST, and invoice formatting."
      />

      <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-[#111111]">Business Identity & Storefront Details</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Business Name</label>
            <input
              type="text"
              value={pub.shopName}
              onChange={(e) => setPub({ ...pub, shopName: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tagline</label>
            <input
              type="text"
              value={pub.tagline}
              onChange={(e) => setPub({ ...pub, tagline: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Shop Logo (Upload or URL)</label>
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={pub.logoUrl || '/crs-logo.png'}
              alt="Logo preview"
              className="h-12 w-12 rounded-lg border border-[#E5E5E5] object-contain p-1"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold hover:bg-[#F7F7F7]">
              <Camera className="h-4 w-4" />
              Upload Logo
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const encoded = await compressImageFileToBase64(file, 400, 80000);
                  setPub({ ...pub, logoUrl: encoded });
                }}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={pub.logoUrl}
              onChange={(e) => setPub({ ...pub, logoUrl: e.target.value })}
              className="flex-1 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">WhatsApp Number (with 91)</label>
            <input
              type="text"
              value={pub.whatsappNumber}
              onChange={(e) => setPub({ ...pub, whatsappNumber: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Display Phone</label>
            <input
              type="text"
              value={pub.phone}
              onChange={(e) => setPub({ ...pub, phone: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Business Email</label>
            <input
              type="email"
              value={pub.email}
              onChange={(e) => setPub({ ...pub, email: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Store Address</label>
            <input
              type="text"
              value={pub.address}
              onChange={(e) => setPub({ ...pub, address: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Business Hours</label>
            <input
              type="text"
              value={pub.businessHours}
              onChange={(e) => setPub({ ...pub, businessHours: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Top Promotional Announcement</label>
          <input
            type="text"
            value={pub.promoBannerText}
            onChange={(e) => setPub({ ...pub, promoBannerText: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">About Summary</label>
          <textarea
            rows={2}
            value={pub.aboutSummary}
            onChange={(e) => setPub({ ...pub, aboutSummary: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Facebook URL</label>
            <input
              type="url"
              value={pub.facebookUrl}
              onChange={(e) => setPub({ ...pub, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/..."
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Instagram URL</label>
            <input
              type="url"
              value={pub.instagramUrl}
              onChange={(e) => setPub({ ...pub, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/..."
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">YouTube URL</label>
            <input
              type="url"
              value={pub.youtubeUrl}
              onChange={(e) => setPub({ ...pub, youtubeUrl: e.target.value })}
              placeholder="https://youtube.com/..."
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4">
        <h3 className="text-base font-bold text-[#111111]">Invoice, GST & Reference Settings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">GSTIN (Leave blank if not applicable)</label>
            <input
              type="text"
              value={priv.gstin}
              onChange={(e) => setPriv({ ...priv, gstin: e.target.value })}
              placeholder="Optional GSTIN"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Business Registration No. (Optional)</label>
            <input
              type="text"
              value={priv.businessRegNumber}
              onChange={(e) => setPriv({ ...priv, businessRegNumber: e.target.value })}
              placeholder="Optional Reg No."
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Default GST Rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={priv.defaultGstRate}
              onChange={(e) => setPriv({ ...priv, defaultGstRate: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Currency Symbol</label>
            <input
              type="text"
              value={pub.currencySymbol}
              onChange={(e) => setPub({ ...pub, currencySymbol: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Order Prefix</label>
            <input
              type="text"
              value={priv.orderPrefix}
              onChange={(e) => setPriv({ ...priv, orderPrefix: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Invoice Prefix</label>
            <input
              type="text"
              value={priv.invoicePrefix}
              onChange={(e) => setPriv({ ...priv, invoicePrefix: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Service Prefix</label>
            <input
              type="text"
              value={priv.servicePrefix}
              onChange={(e) => setPriv({ ...priv, servicePrefix: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Invoice Thank-You Footer</label>
          <input
            type="text"
            value={pub.invoiceFooter}
            onChange={(e) => setPub({ ...pub, invoiceFooter: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={priv.gstByDefault}
            onChange={(e) => setPriv({ ...priv, gstByDefault: e.target.checked })}
          />
          Apply GST by default on newly generated invoices (when GSTIN is configured)
        </label>
      </section>

      <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
        <h3 className="text-base font-bold text-[#111111]">WhatsApp Business Cloud API Metadata</h3>
        <p className="text-xs text-[#666666]">
          Non-secret IDs for Meta WhatsApp Business Cloud API. Store permanent Cloud API access tokens only in Firebase Cloud Functions server secrets.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Phone Number ID</label>
            <input
              type="text"
              value={priv.whatsappPhoneNumberId}
              onChange={(e) => setPriv({ ...priv, whatsappPhoneNumberId: e.target.value })}
              placeholder="Optional Meta Phone Number ID"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">WhatsApp Business Account ID</label>
            <input
              type="text"
              value={priv.whatsappBusinessAccountId}
              onChange={(e) => setPriv({ ...priv, whatsappBusinessAccountId: e.target.value })}
              placeholder="Optional WABA ID"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={priv.whatsappApiEnabled}
            onChange={(e) => setPriv({ ...priv, whatsappApiEnabled: e.target.checked })}
          />
          WhatsApp Business Cloud API backend webhook connected
        </label>
      </section>

      <PrimaryButton type="submit" disabled={saving}>
        {saving ? 'Saving All Settings...' : 'Save Website Settings'}
      </PrimaryButton>
    </form>
  );
}

export function AdminProfilePanel({
  authorizedEmails,
  currentAdminEmail,
  onNotify
}: {
  authorizedEmails: AuthorizedEmailItem[];
  currentAdminEmail: string;
  onNotify: (msg: string) => void;
}) {
  const { sendResetEmail } = useAuth();
  const [newEmail, setNewEmail] = useState('');

  return (
    <div className="space-y-6">
      <PageHeadline
        title="Admin Profile & Access"
        subtitle="Manage your administrator account password reset and authorized staff access emails."
      />

      <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
        <h3 className="text-base font-bold text-[#111111]">Signed-In Administrator</h3>
        <p className="text-sm text-[#666666]">
          Active account: <strong className="text-[#111111]">{currentAdminEmail}</strong>
        </p>
        <SecondaryButton
          type="button"
          onClick={async () => {
            if (!currentAdminEmail) return;
            await sendResetEmail(currentAdminEmail);
            onNotify(`Password reset email sent to ${currentAdminEmail}.`);
          }}
        >
          <KeyRound className="h-4 w-4" />
          Send Password Reset Email
        </SecondaryButton>
      </div>

      <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
        <h3 className="text-base font-bold text-[#111111]">Authorized Admin Emails</h3>
        <div className="flex flex-wrap gap-2">
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="staff@example.com"
            className="flex-1 min-w-[200px] rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
          <PrimaryButton
            type="button"
            onClick={async () => {
              if (!newEmail.includes('@')) return;
              await addAuthorizedEmailRecord(newEmail);
              setNewEmail('');
              onNotify('Authorized admin email added.');
            }}
          >
            Add Admin Email
          </PrimaryButton>
        </div>

        <div className="divide-y divide-[#E5E5E5]">
          {authorizedEmails.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
              <span>{item.email}</span>
              {item.email !== 'harivishnu211@gmail.com' && (
                <button
                  type="button"
                  onClick={async () => {
                    await removeAuthorizedEmailRecord(item.email);
                    onNotify(`Removed ${item.email}.`);
                  }}
                  className="text-xs font-semibold text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
