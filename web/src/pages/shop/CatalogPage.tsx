import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../../components/ProductCard';
import { PageHeadline, SecondaryButton } from '../../components/UiPrimitives';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { getEffectivePrice } from '../../utils/formatters';

export function CatalogPage() {
  const { products, categories, brands, shopConfig, loading } = usePublicStoreData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'All';
  const initialBrand = searchParams.get('brand') || 'All';
  const initialQuery = searchParams.get('q') || '';
  const initialSort = searchParams.get('sort') || 'featured';
  const initialOffers = searchParams.get('offers') === '1';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [onlyOffers, setOnlyOffers] = useState(initialOffers);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState(initialSort);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Sync URL params when user clicks header nav links
  const urlCategory = searchParams.get('category') || 'All';
  const urlBrand = searchParams.get('brand') || 'All';

  const activeCategory = urlCategory !== 'All' ? urlCategory : selectedCategory;
  const activeBrand = urlBrand !== 'All' ? urlBrand : selectedBrand;

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.name.toLowerCase() === activeCategory.toLowerCase()),
    [categories, activeCategory]
  );

  const subcategories = activeCategoryObj?.subcategories || [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== '' ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (activeCategory !== 'All' && p.category.toLowerCase() !== activeCategory.toLowerCase()) {
        return false;
      }
      if (
        selectedSubcategory !== 'All' &&
        (p.subcategory || '').toLowerCase() !== selectedSubcategory.toLowerCase()
      ) {
        return false;
      }
      if (activeBrand !== 'All' && p.brand.toLowerCase() !== activeBrand.toLowerCase()) {
        return false;
      }
      const price = getEffectivePrice(p);
      if (min !== null && price < min) return false;
      if (max !== null && price > max) return false;
      if (onlyOffers && !(p.offerPrice > 0 && p.offerPrice < p.sellPrice)) return false;
      if (onlyInStock && (p.stockQty <= 0 || p.availabilityStatus === 'Unavailable')) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.model} ${p.category} ${p.subcategory} ${p.sku} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    } else {
      list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return list;
  }, [
    products,
    query,
    activeCategory,
    selectedSubcategory,
    activeBrand,
    minPrice,
    maxPrice,
    onlyOffers,
    onlyInStock,
    sortBy
  ]);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedSubcategory('All');
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  const handleSelectBrand = (brand: string) => {
    setSelectedBrand(brand);
    const next = new URLSearchParams(searchParams);
    if (brand === 'All') next.delete('brand');
    else next.set('brand', brand);
    setSearchParams(next);
  };

  const resetAll = () => {
    setQuery('');
    setSelectedCategory('All');
    setSelectedSubcategory('All');
    setSelectedBrand('All');
    setMinPrice('');
    setMaxPrice('');
    setOnlyOffers(false);
    setOnlyInStock(false);
    setSortBy('featured');
    setSearchParams({});
  };

  const filterSidebar = (
    <div className="space-y-5 rounded-xl border border-[#E5E5E5] bg-white p-4">
      <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
        <h3 className="text-sm font-bold text-[#111111]">Filters</h3>
        <button
          type="button"
          onClick={resetAll}
          className="text-xs font-semibold text-[#666666] hover:text-[#111111]"
        >
          Reset
        </button>
      </div>

      {/* Category */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#666666]">Category</p>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleSelectCategory('All')}
            className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold ${
              activeCategory === 'All'
                ? 'bg-[#111111] text-white'
                : 'text-[#111111] hover:bg-[#F7F7F7]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.name)}
              className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold ${
                activeCategory.toLowerCase() === cat.name.toLowerCase()
                  ? 'bg-[#111111] text-white'
                  : 'text-[#111111] hover:bg-[#F7F7F7]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Subcategory */}
      {subcategories.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#666666]">Subcategory</p>
          <select
            value={selectedSubcategory}
            onChange={(e) => setSelectedSubcategory(e.target.value)}
            className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs font-semibold text-[#111111]"
          >
            <option value="All">All Subcategories</option>
            {subcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Brand */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#666666]">Brand</p>
        <select
          value={activeBrand}
          onChange={(e) => handleSelectBrand(e.target.value)}
          className="w-full rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs font-semibold text-[#111111]"
        >
          <option value="All">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#666666]">
          Price Range ({shopConfig.currencySymbol})
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
          />
        </div>
      </div>

      {/* Availability & Offers */}
      <div className="space-y-2 pt-1">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
          <input
            type="checkbox"
            checked={onlyOffers}
            onChange={(e) => setOnlyOffers(e.target.checked)}
          />
          Special Offers Only
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
          />
          In Stock Only
        </label>
      </div>
    </div>
  );

  return (
    <ShopLayout
      shopConfig={shopConfig}
      categories={categories}
      searchQuery={query}
      onSearchChange={setQuery}
    >
      <div className="space-y-6">
        <PageHeadline
          title={activeCategory === 'All' ? 'Product Catalog' : activeCategory}
          subtitle={
            activeBrand !== 'All'
              ? `Filtered by brand: ${activeBrand}`
              : 'Browse genuine products synced live from CRS Shopping Centre.'
          }
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFiltersMobile((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-xs font-semibold text-[#111111] lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-xs font-semibold text-[#111111]"
                aria-label="Sort products"
              >
                <option value="featured">Featured First</option>
                <option value="newest">Latest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          }
        />

        {showFiltersMobile && (
          <div className="lg:hidden">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowFiltersMobile(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#666666]"
              >
                <X className="h-3.5 w-3.5" /> Hide Filters
              </button>
            </div>
            {filterSidebar}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="hidden lg:block lg:col-span-3">{filterSidebar}</aside>

          <div className="lg:col-span-9">
            {loading ? (
              <div className="rounded-xl border border-[#E5E5E5] bg-white p-12 text-center text-sm text-[#666666]">
                Loading products from Firebase...
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-12 text-center space-y-3">
                <h3 className="text-lg font-bold text-[#111111]">No Matching Products</h3>
                <p className="text-sm text-[#666666]">
                  {products.length === 0
                    ? 'Products added in the Admin Portal appear here immediately.'
                    : 'No products match the selected filters. Try resetting filters or searching another term.'}
                </p>
                <SecondaryButton type="button" onClick={resetAll}>
                  Reset All Filters
                </SecondaryButton>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currencySymbol={shopConfig.currencySymbol}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}
