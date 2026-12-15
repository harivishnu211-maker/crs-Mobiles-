import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2
} from 'lucide-react';
import {
  ModalShell,
  PageHeadline,
  PrimaryButton,
  SecondaryButton,
  StatusBadge
} from '../../components/UiPrimitives';
import type { AdminTabKey } from '../../layouts/AdminLayout';
import {
  archiveBrandRecord,
  archiveCategoryRecord,
  deleteBannerRecord,
  reorderCategoryOrder,
  saveBannerRecord,
  saveBrandRecord,
  saveCategoryRecord,
  saveProductRecord,
  seedDefaultTaxonomy
} from '../../services/crsService';
import type { BannerItem, BrandItem, CategoryItem, ProductItem } from '../../types/crs';
import { compressImageFileToBase64 } from '../../utils/imageCompress';

export function AdminCatalogOverview({
  products,
  categories,
  brands,
  onNavigate,
  onNotify
}: {
  products: ProductItem[];
  categories: CategoryItem[];
  brands: BrandItem[];
  onNavigate: (tab: AdminTabKey) => void;
  onNotify: (msg: string) => void;
}) {
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDefaultTaxonomy();
      onNotify('Initialized default categories, brands, and hero banner in Firestore.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to seed defaults.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeadline
        title="Catalog Management"
        subtitle="Manage dynamic categories, subcategories, brands, and live product visibility without coding."
        action={
          <SecondaryButton type="button" onClick={handleSeed} disabled={seeding}>
            <Sparkles className="h-4 w-4" />
            {seeding ? 'Initializing...' : 'Seed Default Categories & Brands'}
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <p className="text-xs font-bold uppercase text-[#666666]">Categories</p>
          <p className="font-mono text-2xl font-bold">{categories.filter((c) => !c.archived).length}</p>
          <PrimaryButton type="button" onClick={() => onNavigate('categories')} className="w-full text-xs">
            Manage Categories
          </PrimaryButton>
        </div>
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <p className="text-xs font-bold uppercase text-[#666666]">Brands</p>
          <p className="font-mono text-2xl font-bold">{brands.filter((b) => !b.archived).length}</p>
          <PrimaryButton type="button" onClick={() => onNavigate('brands')} className="w-full text-xs">
            Manage Brands
          </PrimaryButton>
        </div>
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
          <p className="text-xs font-bold uppercase text-[#666666]">Products</p>
          <p className="font-mono text-2xl font-bold">{products.length}</p>
          <PrimaryButton type="button" onClick={() => onNavigate('products')} className="w-full text-xs">
            Manage Products
          </PrimaryButton>
        </div>
      </div>

      <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-3">
        <h3 className="text-base font-bold text-[#111111]">Quick Storefront Visibility Control</h3>
        {products.length === 0 ? (
          <p className="text-sm text-[#666666]">
            No products yet. Click "Manage Products" to add your first item.
          </p>
        ) : (
          <div className="divide-y divide-[#E5E5E5]">
            {products.slice(0, 12).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-[#111111] truncate">{p.name}</p>
                  <p className="text-xs text-[#666666]">
                    {p.category} • {p.brand} • Stock: {p.stockQty}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={p.activeOnStore ? 'Visible' : 'Hidden'}
                    tone={p.activeOnStore ? 'success' : 'neutral'}
                  />
                  <SecondaryButton
                    type="button"
                    onClick={async () => {
                      await saveProductRecord({ ...p, activeOnStore: !p.activeOnStore });
                      onNotify(`${p.name} is now ${!p.activeOnStore ? 'visible' : 'hidden'}.`);
                    }}
                    className="px-2.5 py-1 text-xs"
                  >
                    {p.activeOnStore ? 'Hide' : 'Show'}
                  </SecondaryButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function AdminCategories({
  categories,
  onNotify
}: {
  categories: CategoryItem[];
  onNotify: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const activeList = categories.filter((c) => !c.archived);
  const archivedList = categories.filter((c) => c.archived);

  const moveCategory = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= activeList.length) return;
    const copy = [...activeList];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, item);
    await reorderCategoryOrder(copy);
    onNotify('Category display order updated.');
  };

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Category Management"
        subtitle="Create, edit, reorder, upload images, add subcategories, and safely archive categories."
        action={
          <div className="flex flex-wrap gap-2">
            {archivedList.length > 0 && (
              <SecondaryButton type="button" onClick={() => setShowArchived((v) => !v)} className="text-xs">
                {showArchived ? 'Hide Archived' : `Archived (${archivedList.length})`}
              </SecondaryButton>
            )}
            <PrimaryButton
              type="button"
              onClick={() =>
                setEditing({
                  id: '',
                  name: '',
                  slug: '',
                  description: '',
                  imageUrl: '',
                  subcategories: [],
                  displayOrder: activeList.length,
                  visible: true,
                  archived: false
                })
              }
            >
              <Plus className="h-4 w-4" />
              Add Category
            </PrimaryButton>
          </div>
        }
      />

      {activeList.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center space-y-3">
          <p className="text-sm text-[#666666]">
            No custom categories saved in Firestore yet. Seed defaults or create a new category.
          </p>
          <SecondaryButton
            type="button"
            onClick={async () => {
              await seedDefaultTaxonomy();
              onNotify('Seeded 6 default categories.');
            }}
          >
            Seed Default 6 Categories
          </SecondaryButton>
        </div>
      ) : (
        <div className="space-y-3">
          {activeList.map((cat, idx) => (
            <div
              key={cat.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E5E5E5] bg-white p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[#111111] truncate">{cat.name}</h3>
                    <StatusBadge
                      label={cat.visible ? 'Visible' : 'Hidden'}
                      tone={cat.visible ? 'success' : 'neutral'}
                    />
                  </div>
                  <p className="text-xs text-[#666666] truncate">
                    Subcategories: {cat.subcategories?.length ? cat.subcategories.join(', ') : 'None'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCategory(idx, -1)}
                  className="rounded-lg border border-[#E5E5E5] p-2 hover:bg-[#F7F7F7] disabled:opacity-40"
                  aria-label="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === activeList.length - 1}
                  onClick={() => moveCategory(idx, 1)}
                  className="rounded-lg border border-[#E5E5E5] p-2 hover:bg-[#F7F7F7] disabled:opacity-40"
                  aria-label="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await saveCategoryRecord({ ...cat, visible: !cat.visible });
                    onNotify(`${cat.name} ${cat.visible ? 'hidden' : 'shown'}.`);
                  }}
                  className="rounded-lg border border-[#E5E5E5] p-2 hover:bg-[#F7F7F7]"
                  aria-label="Toggle visibility"
                >
                  {cat.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <SecondaryButton
                  type="button"
                  onClick={() => setEditing(cat)}
                  className="px-2.5 py-1.5 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </SecondaryButton>
                <button
                  type="button"
                  onClick={async () => {
                    await archiveCategoryRecord(cat.id, true);
                    onNotify(`Safely archived ${cat.name} (orders & invoices preserved).`);
                  }}
                  className="rounded-lg border border-[#E5E5E5] p-2 text-red-600 hover:bg-red-50"
                  aria-label="Archive category"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showArchived && archivedList.length > 0 && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-4 space-y-2">
          <h3 className="text-sm font-bold text-[#111111]">Archived Categories</h3>
          {archivedList.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between py-2 border-t border-[#E5E5E5] text-sm">
              <span>{cat.name}</span>
              <SecondaryButton
                type="button"
                onClick={async () => {
                  await archiveCategoryRecord(cat.id, false);
                  onNotify(`Restored ${cat.name}.`);
                }}
                className="px-2.5 py-1 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </SecondaryButton>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <CategoryFormModal
          initial={editing}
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

function CategoryFormModal({
  initial,
  onClose,
  onSaved
}: {
  initial: CategoryItem;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [form, setForm] = useState<CategoryItem>(initial);
  const [subText, setSubText] = useState((initial.subcategories || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const encoded = await compressImageFileToBase64(file, 800);
      setForm({ ...form, imageUrl: encoded });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Category name is required.');
      return;
    }
    setSaving(true);
    try {
      const subs = subText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveCategoryRecord({ ...form, subcategories: subs });
      onSaved(form.id ? `Updated category ${form.name}` : `Created category ${form.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={form.id ? 'Edit Category' : 'Add Category'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Category Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Description</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            Subcategories (comma-separated)
          </label>
          <input
            type="text"
            value={subText}
            onChange={(e) => setSubText(e.target.value)}
            placeholder="e.g. 5G Smartphones, Flagships, Budget"
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Category Image (Upload or URL)</label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold hover:bg-[#F7F7F7]">
              <Camera className="h-4 w-4" />
              Upload Photo
              <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
            </label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="or paste image URL"
              className="flex-1 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs"
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={form.visible}
            onChange={(e) => setForm({ ...form, visible: e.target.checked })}
          />
          Show Category on Storefront
        </label>
        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Saving...' : 'Save Category'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}

export function AdminBrands({
  brands,
  onNotify
}: {
  brands: BrandItem[];
  onNotify: (msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<BrandItem | null>(null);

  const activeBrands = brands.filter((b) => !b.archived);

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Brand Management"
        subtitle="Add, edit, show/hide, or remove supported brands across the storefront."
      />

      <div className="flex flex-wrap gap-2 rounded-xl border border-[#E5E5E5] bg-white p-4">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New brand name (e.g. Nothing, Google Pixel, Dell)"
          className="flex-1 min-w-[200px] rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
        />
        <PrimaryButton
          type="button"
          onClick={async () => {
            if (!name.trim()) return;
            await saveBrandRecord({
              id: '',
              name: name.trim(),
              slug: '',
              logoUrl: '',
              displayOrder: activeBrands.length,
              visible: true,
              archived: false
            });
            onNotify(`Added brand ${name.trim()}`);
            setName('');
          }}
        >
          <Plus className="h-4 w-4" />
          Add Brand
        </PrimaryButton>
        {activeBrands.length === 0 && (
          <SecondaryButton
            type="button"
            onClick={async () => {
              await seedDefaultTaxonomy();
              onNotify('Seeded default 9 brands.');
            }}
          >
            Seed Default Brands
          </SecondaryButton>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {activeBrands.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E5E5] bg-white p-4"
          >
            <div>
              <h3 className="font-bold text-[#111111]">{b.name}</h3>
              <StatusBadge
                label={b.visible ? 'Active' : 'Hidden'}
                tone={b.visible ? 'success' : 'neutral'}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(b)}
                className="rounded-lg border border-[#E5E5E5] p-2 hover:bg-[#F7F7F7]"
                aria-label="Edit brand"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await archiveBrandRecord(b.id, true);
                  onNotify(`Removed brand ${b.name}`);
                }}
                className="rounded-lg border border-[#E5E5E5] p-2 text-red-600 hover:bg-red-50"
                aria-label="Remove brand"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ModalShell title="Edit Brand" onClose={() => setEditing(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing.name.trim()) return;
              await saveBrandRecord(editing);
              onNotify(`Updated brand ${editing.name}`);
              setEditing(null);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={editing.visible}
                onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
              />
              Visible on Storefront
            </label>
            <PrimaryButton type="submit" className="w-full">
              Save Brand
            </PrimaryButton>
          </form>
        </ModalShell>
      )}
    </div>
  );
}

export function AdminBanners({
  banners,
  onNotify
}: {
  banners: BannerItem[];
  onNotify: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<BannerItem | null>(null);

  return (
    <div className="space-y-5">
      <PageHeadline
        title="Website Banner Management"
        subtitle="Manage homepage promotional banners, headlines, call-to-action links, and images."
        action={
          <PrimaryButton
            type="button"
            onClick={() =>
              setEditing({
                id: '',
                title: '',
                subtitle: '',
                badge: 'CRS Shopping Centre',
                ctaLabel: 'Shop Now',
                ctaLink: '/catalog',
                imageUrl: '/images/hero-showcase.jpg',
                displayOrder: banners.length,
                active: true
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add Banner
          </PrimaryButton>
        }
      />

      {banners.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center space-y-3">
          <p className="text-sm text-[#666666]">No custom banners stored yet.</p>
          <SecondaryButton
            type="button"
            onClick={async () => {
              await seedDefaultTaxonomy();
              onNotify('Seeded default hero banner.');
            }}
          >
            Seed Default Hero Banner
          </SecondaryButton>
        </div>
      ) : (
        <div className="space-y-3">
          {banners.map((bn) => (
            <div key={bn.id} className="rounded-xl border border-[#E5E5E5] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={bn.imageUrl || '/images/hero-showcase.jpg'}
                  alt={bn.title}
                  className="h-16 w-24 shrink-0 rounded-lg border border-[#E5E5E5] object-cover"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[#111111] truncate">{bn.title}</h3>
                    <StatusBadge
                      label={bn.active ? 'Active' : 'Inactive'}
                      tone={bn.active ? 'success' : 'neutral'}
                    />
                  </div>
                  <p className="text-xs text-[#666666] truncate">{bn.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <SecondaryButton type="button" onClick={() => setEditing(bn)} className="px-2.5 py-1.5 text-xs">
                  Edit
                </SecondaryButton>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteBannerRecord(bn.id);
                    onNotify('Deleted banner.');
                  }}
                  className="rounded-lg border border-[#E5E5E5] p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <ModalShell title={editing.id ? 'Edit Banner' : 'Add Banner'} onClose={() => setEditing(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing.title.trim()) return;
              await saveBannerRecord(editing);
              onNotify('Banner saved.');
              setEditing(null);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Banner Title *</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subtitle</label>
              <textarea
                rows={2}
                value={editing.subtitle}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Badge Text</label>
                <input
                  type="text"
                  value={editing.badge}
                  onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">CTA Button Label</label>
                <input
                  type="text"
                  value={editing.ctaLabel}
                  onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Banner Image (Upload or URL)</label>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold hover:bg-[#F7F7F7]">
                  <Camera className="h-4 w-4" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const encoded = await compressImageFileToBase64(file, 1000);
                      setEditing({ ...editing, imageUrl: encoded });
                    }}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={editing.imageUrl}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              Active on Homepage
            </label>
            <PrimaryButton type="submit" className="w-full">
              Save Banner
            </PrimaryButton>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
