import React, { useMemo, useState } from 'react';
import { Camera, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  ModalShell,
  PageHeadline,
  PrimaryButton,
  SecondaryButton,
  StatusBadge
} from '../../components/UiPrimitives';
import { archiveProductRecord, saveProductRecord } from '../../services/crsService';
import {
  DEFAULT_BRANDS,
  DEFAULT_CATEGORIES,
  type BrandItem,
  type CategoryItem,
  type ProductAvailabilityStatus,
  type ProductItem,
  type ProductSpecification
} from '../../types/crs';
import {
  formatCurrencyExact,
  generateCode,
  getProductPrimaryImage
} from '../../utils/formatters';
import { compressImageFileToBase64 } from '../../utils/imageCompress';

export function AdminProducts({
  products,
  categories,
  brands,
  currencySymbol,
  onNotify
}: {
  products: ProductItem[];
  categories: CategoryItem[];
  brands: BrandItem[];
  currencySymbol: string;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editing, setEditing] = useState<ProductItem | null>(null);

  const activeCategories = useMemo(
    () => (categories.length > 0 ? categories.filter((c) => !c.archived) : DEFAULT_CATEGORIES),
    [categories]
  );
  const activeBrands = useMemo(
    () => (brands.length > 0 ? brands.filter((b) => !b.archived) : DEFAULT_BRANDS),
    [brands]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const openNew = () => {
    const firstCat = activeCategories[0];
    setEditing({
      id: '',
      name: '',
      brand: activeBrands[0]?.name || 'Samsung',
      model: '',
      category: firstCat?.name || 'Mobile Phones',
      subcategory: firstCat?.subcategories?.[0] || '',
      sku: generateCode('CRS'),
      imei: '',
      description: '',
      specifications: [{ key: 'Display', value: '' }],
      warrantyInfo: '1 Year Brand Warranty',
      costPrice: 0,
      sellPrice: 0,
      offerPrice: 0,
      gstRate: 18,
      stockQty: 1,
      lowStockThreshold: 2,
      availabilityStatus: 'In Stock',
      imageUri: '',
      images: [],
      drawableKey: 'phone',
      activeOnStore: true,
      featured: false,
      archived: false
    });
  };

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Product Management"
        subtitle="Add, edit, upload multiple photos, set offer prices, show/hide, or archive products."
        action={
          <PrimaryButton type="button" onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add Product
          </PrimaryButton>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name, brand, model, or SKU..."
          className="flex-1 rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm font-semibold"
        >
          <option value="All">All Categories</option>
          {activeCategories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#666666]">
          No products found. Click "Add Product" to create a new listing.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((p) => {
            const thumb = getProductPrimaryImage(p);
            return (
              <div key={p.id} className="rounded-xl border border-[#E5E5E5] bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]">
                      {thumb ? (
                        <img src={thumb} alt={p.name} className="h-full w-full object-contain p-1" />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#666666] truncate">
                        {p.category}
                        {p.subcategory ? ` / ${p.subcategory}` : ''} • {p.brand} {p.model}
                      </p>
                      <h3 className="text-base font-bold text-[#111111] truncate">{p.name}</h3>
                      <p className="text-xs font-mono text-[#666666]">SKU: {p.sku}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge
                      label={p.activeOnStore ? 'Visible' : 'Hidden'}
                      tone={p.activeOnStore ? 'success' : 'neutral'}
                    />
                    {p.featured && <StatusBadge label="Featured" tone="warning" />}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-sm border-t border-[#E5E5E5] pt-3">
                  <div>
                    <span className="font-mono font-bold">
                      {formatCurrencyExact(
                        p.offerPrice > 0 && p.offerPrice < p.sellPrice ? p.offerPrice : p.sellPrice,
                        currencySymbol
                      )}
                    </span>
                    {p.offerPrice > 0 && p.offerPrice < p.sellPrice && (
                      <span className="ml-2 font-mono text-xs text-[#666666] line-through">
                        {formatCurrencyExact(p.sellPrice, currencySymbol)}
                      </span>
                    )}
                    <span className="ml-3 text-xs text-[#666666]">
                      Stock: {p.stockQty} ({p.availabilityStatus})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await saveProductRecord({ ...p, activeOnStore: !p.activeOnStore });
                        onNotify(`${p.name} ${p.activeOnStore ? 'hidden' : 'shown'}.`);
                      }}
                      className="rounded-lg border border-[#E5E5E5] p-2 hover:bg-[#F7F7F7]"
                      title={p.activeOnStore ? 'Hide from Storefront' : 'Show on Storefront'}
                    >
                      {p.activeOnStore ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <SecondaryButton
                      type="button"
                      onClick={() => setEditing(p)}
                      className="px-2.5 py-1.5 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </SecondaryButton>
                    <button
                      type="button"
                      onClick={async () => {
                        await archiveProductRecord(p.id);
                        onNotify(`Archived ${p.name} (order & invoice history preserved).`);
                      }}
                      className="rounded-lg border border-[#E5E5E5] p-2 text-red-600 hover:bg-red-50"
                      aria-label={`Archive ${p.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <ProductFormModal
          initial={editing}
          categories={activeCategories}
          brands={activeBrands}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            onNotify(msg);
          }}
        />
      )}
    </div>
  );
}

function ProductFormModal({
  initial,
  categories,
  brands,
  onClose,
  onSaved
}: {
  initial: ProductItem;
  categories: CategoryItem[];
  brands: BrandItem[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [form, setForm] = useState<ProductItem>(initial);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedCatObj = categories.find((c) => c.name === form.category);
  const subcategoryOptions = selectedCatObj?.subcategories || [];

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const nextImages = [...(form.images || [])];
      for (const file of files.slice(0, 5)) {
        if (nextImages.length >= 6) break;
        const encoded = await compressImageFileToBase64(file, 720);
        nextImages.push(encoded);
      }
      setForm({
        ...form,
        images: nextImages,
        imageUri: nextImages[0] || form.imageUri
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photos.');
    }
  };

  const addSpecRow = () => {
    const specs: ProductSpecification[] = [...(form.specifications || []), { key: '', value: '' }];
    setForm({ ...form, specifications: specs });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.brand.trim() || !form.category.trim() || !form.sku.trim()) {
      setError('Product name, brand, category, and SKU are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await saveProductRecord(form);
      onSaved(form.id ? `Updated ${form.name}` : `Added ${form.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={form.id ? 'Edit Product' : 'Add New Product'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold mb-1">Product Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Samsung Galaxy S25 5G (256GB)"
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value, subcategory: '' })}
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
              {!categories.some((c) => c.name === form.category) && form.category && (
                <option value={form.category}>{form.category}</option>
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subcategory</label>
            {subcategoryOptions.length > 0 ? (
              <select
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {subcategoryOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                placeholder="Optional subcategory"
                className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Brand *</label>
            <select
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
            >
              {brands.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
              {!brands.some((b) => b.name === form.brand) && form.brand && (
                <option value={form.brand}>{form.brand}</option>
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Model Number</label>
            <input
              type="text"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">SKU *</label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Cost Price</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Regular Price *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.sellPrice}
              onChange={(e) => setForm({ ...form, sellPrice: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Offer Price</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.offerPrice}
              onChange={(e) => setForm({ ...form, offerPrice: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Stock Qty</label>
            <input
              type="number"
              min="0"
              value={form.stockQty}
              onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Availability Status</label>
            <select
              value={form.availabilityStatus}
              onChange={(e) =>
                setForm({ ...form, availabilityStatus: e.target.value as ProductAvailabilityStatus })
              }
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
            >
              <option value="In Stock">In Stock</option>
              <option value="Out of Stock">Out of Stock</option>
              <option value="Pre-Order">Pre-Order</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Warranty Info</label>
            <input
              type="text"
              value={form.warrantyInfo}
              onChange={(e) => setForm({ ...form, warrantyInfo: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Product Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        {/* Multiple Product Photos */}
        <div className="space-y-2 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3">
          <label className="block text-xs font-semibold">Product Photographs (Up to 6)</label>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-white/70">
              <Camera className="h-4 w-4" />
              Upload Photos
              <input type="file" accept="image/*" multiple onChange={handleUploadPhotos} className="hidden" />
            </label>
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="or paste https:// image URL"
              className="flex-1 rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs"
            />
            <SecondaryButton
              type="button"
              onClick={() => {
                if (!imageUrlInput.trim()) return;
                const next = [...(form.images || []), imageUrlInput.trim()].slice(0, 6);
                setForm({ ...form, images: next, imageUri: next[0] || '' });
                setImageUrlInput('');
              }}
              className="px-2.5 py-1.5 text-xs"
            >
              Add URL
            </SecondaryButton>
          </div>
          {form.images && form.images.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.images.map((img, idx) => (
                <div key={idx} className="relative h-14 w-14 rounded-lg border border-[#E5E5E5] bg-white p-0.5">
                  <img src={img} alt="Preview" className="h-full w-full object-contain" />
                  <button
                    type="button"
                    onClick={() => {
                      const next = form.images.filter((_, i) => i !== idx);
                      setForm({ ...form, images: next, imageUri: next[0] || '' });
                    }}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-[#111111] p-0.5 text-white"
                    aria-label="Remove image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Specifications Builder */}
        <div className="space-y-2 rounded-lg border border-[#E5E5E5] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Product Specifications</span>
            <button type="button" onClick={addSpecRow} className="text-xs font-bold underline">
              + Add Spec
            </button>
          </div>
          {(form.specifications || []).map((spec, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                placeholder="Spec (e.g. RAM)"
                value={spec.key}
                onChange={(e) => {
                  const next = [...form.specifications];
                  next[idx] = { ...next[idx], key: e.target.value };
                  setForm({ ...form, specifications: next });
                }}
                className="w-2/5 rounded border border-[#E5E5E5] px-2 py-1 text-xs"
              />
              <input
                type="text"
                placeholder="Value (e.g. 12GB)"
                value={spec.value}
                onChange={(e) => {
                  const next = [...form.specifications];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setForm({ ...form, specifications: next });
                }}
                className="flex-1 rounded border border-[#E5E5E5] px-2 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    specifications: form.specifications.filter((_, i) => i !== idx)
                  })
                }
                className="text-red-600 px-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.activeOnStore}
              onChange={(e) => setForm({ ...form, activeOnStore: e.target.checked })}
            />
            Visible on Storefront (Show)
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />
            Featured Product
          </label>
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Saving...' : 'Save Product'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}
