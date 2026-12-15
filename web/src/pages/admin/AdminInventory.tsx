import { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { ModalShell, PageHeadline, PrimaryButton, SecondaryButton, StatusBadge } from '../../components/UiPrimitives';
import {
  deleteExpenseRecord,
  deletePurchaseRecord,
  deleteSupplierRecord,
  recordOrUpdatePurchase,
  saveExpenseRecord,
  saveProductRecord,
  saveSupplierRecord
} from '../../services/crsService';
import type {
  ExpenseItem,
  ProductItem,
  PurchaseItem,
  PurchasePaymentStatus,
  SupplierItem
} from '../../types/crs';
import { formatCurrencyExact } from '../../utils/formatters';

export function AdminInventory({
  products,
  suppliers,
  purchases,
  expenses,
  currencySymbol,
  onNotify
}: {
  products: ProductItem[];
  suppliers: SupplierItem[];
  purchases: PurchaseItem[];
  expenses: ExpenseItem[];
  currencySymbol: string;
  onNotify: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<'stock' | 'purchases' | 'suppliers' | 'expenses'>('stock');
  const [editingPurchase, setEditingPurchase] = useState<PurchaseItem | null>(null);
  const [showSuppModal, setShowSuppModal] = useState(false);
  const [showExpModal, setShowExpModal] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Inventory & Stock Management"
        subtitle="Adjust live product stock, record supplier purchases, and track operating expenses."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'stock', label: `Live Stock (${products.length})` },
          { key: 'purchases', label: `Stock-In Purchases (${purchases.length})` },
          { key: 'suppliers', label: `Suppliers (${suppliers.length})` },
          { key: 'expenses', label: `Expenses (${expenses.length})` }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSubTab(t.key as typeof subTab)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              subTab === t.key
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F7F7F7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'stock' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white divide-y divide-[#E5E5E5]">
          {products.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#666666]">
              No products in inventory yet.
            </p>
          ) : (
            products.map((p) => {
              const low = p.stockQty <= p.lowStockThreshold;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-bold text-[#111111]">{p.name}</p>
                    <p className="text-xs text-[#666666]">
                      {p.category} • {p.brand} • SKU {p.sku}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge
                      label={p.stockQty === 0 ? 'Out of Stock' : low ? 'Low Stock' : 'In Stock'}
                      tone={p.stockQty === 0 ? 'danger' : low ? 'warning' : 'success'}
                    />
                    <div className="flex items-center gap-1 rounded-lg border border-[#E5E5E5] px-2 py-1">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextQty = Math.max(0, p.stockQty - 1);
                          await saveProductRecord({
                            ...p,
                            stockQty: nextQty,
                            availabilityStatus: nextQty > 0 ? 'In Stock' : 'Out of Stock'
                          });
                          onNotify(`Updated ${p.name} stock to ${nextQty}`);
                        }}
                        className="rounded p-1 hover:bg-[#F7F7F7]"
                        aria-label="Decrease stock"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-bold">{p.stockQty}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const nextQty = p.stockQty + 1;
                          await saveProductRecord({
                            ...p,
                            stockQty: nextQty,
                            availabilityStatus: 'In Stock'
                          });
                          onNotify(`Updated ${p.name} stock to ${nextQty}`);
                        }}
                        className="rounded-lg p-1 hover:bg-[#F7F7F7]"
                        aria-label="Increase stock"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'purchases' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <PrimaryButton
              type="button"
              onClick={() =>
                setEditingPurchase({
                  id: '',
                  supplierId: suppliers[0]?.id || '',
                  supplierName: suppliers[0]?.name || '',
                  referenceNo: '',
                  productId: products[0]?.id || '',
                  productName: products[0]?.name || '',
                  quantity: 1,
                  unitCost: products[0]?.costPrice || 0,
                  totalCost: products[0]?.costPrice || 0,
                  paymentStatus: 'Paid',
                  notes: ''
                })
              }
            >
              <Plus className="h-4 w-4" />
              Record Stock Purchase
            </PrimaryButton>
          </div>
          <div className="space-y-3">
            {purchases.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E5E5] bg-white p-4"
              >
                <div>
                  <h4 className="font-bold text-[#111111]">
                    {p.productName} × {p.quantity}
                  </h4>
                  <p className="text-xs text-[#666666]">
                    Supplier: {p.supplierName} {p.referenceNo ? `• Bill ${p.referenceNo}` : ''}
                  </p>
                  <p className="font-mono text-sm font-bold mt-1">
                    {formatCurrencyExact(p.totalCost, currencySymbol)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={p.paymentStatus}
                    tone={p.paymentStatus === 'Paid' ? 'success' : 'warning'}
                  />
                  <SecondaryButton
                    type="button"
                    onClick={() => setEditingPurchase(p)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    Edit
                  </SecondaryButton>
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePurchaseRecord(p.id);
                      onNotify('Deleted purchase.');
                    }}
                    className="rounded-lg border border-[#E5E5E5] p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <PrimaryButton type="button" onClick={() => setShowSuppModal(true)}>
              <Plus className="h-4 w-4" />
              Add Supplier
            </PrimaryButton>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {suppliers.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-white p-4"
              >
                <div>
                  <h4 className="font-bold">{s.name}</h4>
                  <p className="text-xs text-[#666666]">{s.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteSupplierRecord(s.id);
                    onNotify('Deleted supplier.');
                  }}
                  className="rounded-lg border border-[#E5E5E5] p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <PrimaryButton type="button" onClick={() => setShowExpModal(true)}>
              <Plus className="h-4 w-4" />
              Add Expense
            </PrimaryButton>
          </div>
          <div className="space-y-3">
            {expenses.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-white p-4"
              >
                <div>
                  <h4 className="font-bold">{e.title}</h4>
                  <p className="text-xs text-[#666666]">
                    {e.category} • {e.paymentMethod}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold">
                    {formatCurrencyExact(e.amount, currencySymbol)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteExpenseRecord(e.id);
                      onNotify('Deleted expense.');
                    }}
                    className="rounded-lg border border-[#E5E5E5] p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editingPurchase && (
        <PurchaseFormModal
          initial={editingPurchase}
          suppliers={suppliers}
          products={products}
          onClose={() => setEditingPurchase(null)}
          onSaved={(msg) => {
            setEditingPurchase(null);
            onNotify(msg);
          }}
        />
      )}

      {showSuppModal && (
        <QuickSupplierModal
          onClose={() => setShowSuppModal(false)}
          onSaved={(msg) => {
            setShowSuppModal(false);
            onNotify(msg);
          }}
        />
      )}

      {showExpModal && (
        <QuickExpenseModal
          onClose={() => setShowExpModal(false)}
          onSaved={(msg) => {
            setShowExpModal(false);
            onNotify(msg);
          }}
        />
      )}
    </div>
  );
}

function PurchaseFormModal({
  initial,
  suppliers,
  products,
  onClose,
  onSaved
}: {
  initial: PurchaseItem;
  suppliers: SupplierItem[];
  products: ProductItem[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [form, setForm] = useState<PurchaseItem>(initial);
  const [saving, setSaving] = useState(false);

  return (
    <ModalShell title={form.id ? 'Edit Purchase' : 'Record Stock Purchase'} onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.supplierName.trim() || !form.productName.trim()) return;
          setSaving(true);
          await recordOrUpdatePurchase(form);
          setSaving(false);
          onSaved(form.id ? 'Updated purchase.' : 'Recorded purchase & synced stock.');
        }}
        className="space-y-3"
      >
        {suppliers.length > 0 && (
          <select
            value={form.supplierId}
            onChange={(e) => {
              const s = suppliers.find((x) => x.id === e.target.value);
              setForm({ ...form, supplierId: e.target.value, supplierName: s?.name || form.supplierName });
            }}
            className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
          >
            <option value="">Custom Supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
        <input
          type="text"
          placeholder="Supplier Name *"
          value={form.supplierName}
          onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        {products.length > 0 && (
          <select
            value={form.productId}
            onChange={(e) => {
              const p = products.find((x) => x.id === e.target.value);
              setForm({ ...form, productId: e.target.value, productName: p?.name || form.productName });
            }}
            className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
          >
            <option value="">Unlinked / Custom</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        <input
          type="text"
          placeholder="Product Name *"
          value={form.productName}
          onChange={(e) => setForm({ ...form, productName: e.target.value })}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min="1"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: Math.max(1, Number(e.target.value)) })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.unitCost}
            onChange={(e) => setForm({ ...form, unitCost: Number(e.target.value) })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <select
          value={form.paymentStatus}
          onChange={(e) => setForm({ ...form, paymentStatus: e.target.value as PurchasePaymentStatus })}
          className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
        >
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </select>
        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Saving...' : 'Save Purchase'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}

function QuickSupplierModal({ onClose, onSaved }: { onClose: () => void; onSaved: (m: string) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  return (
    <ModalShell title="Add Supplier" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim() || phone.trim().length < 5) return;
          await saveSupplierRecord({
            id: '',
            name,
            contactPerson: '',
            phone,
            email: '',
            address: '',
            gstin: '',
            notes: ''
          });
          onSaved('Supplier saved.');
        }}
        className="space-y-3"
      >
        <input
          type="text"
          placeholder="Supplier Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="tel"
          placeholder="Phone Number *"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <PrimaryButton type="submit" className="w-full">
          Save Supplier
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}

function QuickExpenseModal({ onClose, onSaved }: { onClose: () => void; onSaved: (m: string) => void }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Operations');
  const [amount, setAmount] = useState(0);
  return (
    <ModalShell title="Add Expense" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          await saveExpenseRecord({
            id: '',
            title,
            category,
            amount,
            paymentMethod: 'Cash',
            notes: ''
          });
          onSaved('Expense saved.');
        }}
        className="space-y-3"
      >
        <input
          type="text"
          placeholder="Expense Title *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <input
          type="number"
          min="0"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <PrimaryButton type="submit" className="w-full">
          Save Expense
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}
