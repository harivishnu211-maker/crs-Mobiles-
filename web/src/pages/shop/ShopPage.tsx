import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Wrench
} from 'lucide-react';
import { ProductCard } from '../../components/ProductCard';
import { useCart } from '../../contexts/CartContext';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { isFirebaseConfigured } from '../../services/firebase';
import type { ProductItem } from '../../types/crs';
import { formatCurrency, getEffectivePrice } from '../../utils/formatters';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export function ShopPage() {
  const { products, categories, brands, banners, shopConfig, loading } = usePublicStoreData();
  const { totalQuantity, totalAmount } = useCart();

  const activeBanner = banners[0];

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 6),
    [products]
  );

  const latestArrivals = useMemo(() => {
    return [...products]
      .sort((a, b) => {
        const at = a.createdAt?.toMillis?.() || 0;
        const bt = b.createdAt?.toMillis?.() || 0;
        return bt - at;
      })
      .slice(0, 6);
  }, [products]);

  const specialOffers = useMemo(
    () =>
      products
        .filter((p) => Number(p.offerPrice || 0) > 0 && Number(p.offerPrice) < p.sellPrice)
        .slice(0, 6),
    [products]
  );

  const electronicsProducts = useMemo(
    () =>
      products
        .filter((p) => {
          const cat = p.category.toLowerCase();
          return cat.includes('electronic') || cat.includes('appliance');
        })
        .slice(0, 4),
    [products]
  );

  const furnitureProducts = useMemo(
    () =>
      products
        .filter((p) => p.category.toLowerCase().includes('furniture'))
        .slice(0, 4),
    [products]
  );

  const computerProducts = useMemo(
    () =>
      products
        .filter((p) => {
          const cat = p.category.toLowerCase();
          return cat.includes('computer') || cat.includes('laptop') || cat.includes('pc');
        })
        .slice(0, 4),
    [products]
  );

  const whatsappDirectUrl = buildWhatsAppUrl(
    shopConfig.whatsappNumber,
    `Hello ${shopConfig.shopName}, I would like to enquire about products or mobile repair.`
  );

  return (
    <ShopLayout shopConfig={shopConfig} categories={categories}>
      <div className="space-y-12">
        {!isFirebaseConfigured && (
          <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-4 text-sm text-[#111111]">
            <p className="font-bold">Firebase Web configuration pending</p>
            <p className="mt-1 text-xs text-[#666666]">
              Configure <code className="font-mono">VITE_FIREBASE_API_KEY</code> and{' '}
              <code className="font-mono">VITE_FIREBASE_APP_ID</code> in <code className="font-mono">.env</code> to sync live catalog products, orders, and repair tracking.
            </p>
          </div>
        )}

        {/* Section 5: Main Promotional Banner */}
        <section className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="flex flex-col justify-center space-y-5 p-6 sm:p-10 lg:col-span-6">
              {activeBanner?.badge && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-semibold text-[#111111]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {activeBanner.badge}
                </span>
              )}
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#111111] leading-tight">
                {activeBanner?.title ||
                  'Mobiles, Electronics, Furniture & Complete Computer Setups'}
              </h1>
              <p className="text-sm sm:text-base text-[#666666] leading-relaxed">
                {activeBanner?.subtitle || shopConfig.promoBannerText}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={activeBanner?.ctaLink || '/catalog'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-5 py-3 text-sm font-semibold text-white hover:bg-black/85"
                >
                  {activeBanner?.ctaLabel || 'Shop Catalog'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-5 py-3 text-sm font-semibold text-[#111111] hover:bg-white/70"
                >
                  <Wrench className="h-4 w-4" />
                  Mobile Service & Repair
                </Link>
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-5 py-3 text-sm font-semibold text-[#111111] hover:bg-white/70"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Us
                </a>
              </div>
            </div>

            <div className="min-h-[240px] lg:col-span-6 bg-white border-t lg:border-t-0 lg:border-l border-[#E5E5E5]">
              <img
                src={activeBanner?.imageUrl || '/images/hero-showcase.jpg'}
                alt={activeBanner?.title || shopConfig.shopName}
                className="h-full w-full object-cover max-h-[420px]"
              />
            </div>
          </div>
        </section>

        {/* Section 6: Shop by Category */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111111]">Shop by Category</h2>
              <p className="text-xs sm:text-sm text-[#666666]">
                Explore smartphones, accessories, home electronics, furniture, and computer setups.
              </p>
            </div>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#111111] hover:underline shrink-0"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.category.toLowerCase() === cat.name.toLowerCase()
              ).length;
              return (
                <Link
                  key={cat.id}
                  to={`/catalog?category=${encodeURIComponent(cat.name)}`}
                  className="group overflow-hidden rounded-xl border border-[#E5E5E5] bg-white transition hover:border-[#111111]"
                >
                  <div className="h-44 w-full overflow-hidden border-b border-[#E5E5E5] bg-[#F7F7F7]">
                    <img
                      src={cat.imageUrl || '/images/cat-mobiles.jpg'}
                      alt={cat.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#111111] truncate">{cat.name}</h3>
                      <p className="mt-0.5 text-xs text-[#666666] line-clamp-1">
                        {cat.description || `${count} products available`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg border border-[#E5E5E5] px-2.5 py-1 text-xs font-semibold text-[#111111]">
                      {count > 0 ? `${count}` : 'Browse'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section 7: Popular Brands */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111111]">Popular Brands</h2>
              <p className="text-xs sm:text-sm text-[#666666]">
                Filter smartphones and electronics by your preferred brand.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                to={`/catalog?brand=${encodeURIComponent(brand.name)}`}
                className="flex items-center justify-center rounded-xl border border-[#E5E5E5] bg-white px-3 py-3.5 text-center text-xs sm:text-sm font-bold text-[#111111] transition hover:border-[#111111] hover:bg-[#F7F7F7]"
              >
                {brand.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Section 8: Featured Products */}
        <ProductShelfSection
          title="Featured Products"
          subtitle="Handpicked smartphones, accessories, and electronics from our Gudalur showroom."
          ctaTo="/catalog"
          products={featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6)}
          currencySymbol={shopConfig.currencySymbol}
          loading={loading}
          emptyText="Featured items added by the store administrator will appear here automatically."
        />

        {/* Section 9: Latest Arrivals */}
        {latestArrivals.length > 0 && (
          <ProductShelfSection
            title="Latest Arrivals"
            subtitle="Recently added stock across mobile phones, electronics, and setups."
            ctaTo="/catalog?sort=newest"
            products={latestArrivals}
            currencySymbol={shopConfig.currencySymbol}
            loading={loading}
          />
        )}

        {/* Section 10: Special Offers */}
        {specialOffers.length > 0 && (
          <ProductShelfSection
            title="Special Offers"
            subtitle="Limited-time showroom pricing and bundle discounts."
            ctaTo="/catalog?offers=1"
            products={specialOffers}
            currencySymbol={shopConfig.currencySymbol}
            loading={loading}
          />
        )}

        {/* Section 11, 12, 13: Collections (Electronics, Furniture, Computer Setups) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <CollectionFeatureCard
            title="Electronics & Home Appliances"
            description="Smart TVs, soundbars, air care, and essential home electronics with brand warranty."
            imageUrl="/images/cat-electronics.jpg"
            to="/catalog?category=Electronics"
            items={electronicsProducts}
            currencySymbol={shopConfig.currencySymbol}
          />
          <CollectionFeatureCard
            title="Furniture Collections"
            description="Ergonomic office chairs, study tables, computer desks, and modern living furniture."
            imageUrl="/images/cat-furniture.jpg"
            to="/catalog?category=Furniture"
            items={furnitureProducts}
            currencySymbol={shopConfig.currencySymbol}
          />
          <CollectionFeatureCard
            title="Computer Setups"
            description="Complete desktop builds, laptops, monitors, UPS, and office workstation bundles."
            imageUrl="/images/cat-computers.jpg"
            to="/catalog?category=Computer+Setups"
            items={computerProducts}
            currencySymbol={shopConfig.currencySymbol}
          />
        </div>

        {/* Section 14: Mobile Repair & Service Information */}
        <section className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E5E5E5] bg-[#F7F7F7]">
              <img
                src="/images/service-bench.jpg"
                alt="CRS Mobile Repair and Service Lab"
                loading="lazy"
                className="h-full w-full object-cover min-h-[240px]"
              />
            </div>
            <div className="flex flex-col justify-center space-y-4 p-6 sm:p-9 lg:col-span-7">
              <span className="inline-flex w-fit items-center gap-1.5 rounded border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-1 text-xs font-semibold text-[#111111]">
                <Wrench className="h-3.5 w-3.5" />
                Certified Mobile Repair & Service
              </span>
              <h2 className="text-2xl font-bold text-[#111111]">
                Fast, Transparent Smartphone Repair in Gudalur
              </h2>
              <p className="text-sm text-[#666666] leading-relaxed">
                From cracked displays and battery replacements to charging ports and motherboard diagnostics, submit your repair request online with device photographs or track an existing repair using your Service ID and mobile number.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white hover:bg-black/85"
                >
                  <Wrench className="h-4 w-4" />
                  Book Mobile Repair
                </Link>
                <Link
                  to="/services?tab=track"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F7F7F7]"
                >
                  Track Repair Status
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 15 & 16: About CRS Shopping Centre & Contact Information */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#666666]">
              <ShieldCheck className="h-4 w-4 text-[#111111]" />
              About Us
            </div>
            <h2 className="text-2xl font-bold text-[#111111]">About {shopConfig.shopName}</h2>
            <p className="text-sm leading-relaxed text-[#666666]">{shopConfig.aboutSummary}</p>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:underline"
            >
              Read more about our store <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#666666]">
              <MapPin className="h-4 w-4 text-[#111111]" />
              Visit or Contact Us
            </div>
            <h2 className="text-2xl font-bold text-[#111111]">Store Location & Direct Support</h2>
            <div className="space-y-2.5 text-sm text-[#666666]">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#111111]" />
                <span>{shopConfig.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#111111]" />
                <span>{shopConfig.phone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-[#111111]" />
                <span>WhatsApp: +{shopConfig.whatsappNumber}</span>
              </p>
              {shopConfig.businessHours && (
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-[#111111]" />
                  <span>{shopConfig.businessHours}</span>
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white hover:bg-black/85"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              >
                Contact Page
              </Link>
            </div>
          </div>
        </section>

        {/* Sticky Cart Summary Bar */}
        {totalQuantity > 0 && (
          <div className="sticky bottom-4 z-20 flex items-center justify-between gap-4 rounded-xl border border-[#111111] bg-white p-4 shadow-lg">
            <div>
              <p className="text-xs text-[#666666]">
                {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in cart
              </p>
              <p className="font-mono text-base font-bold text-[#111111]">
                {formatCurrency(totalAmount, shopConfig.currencySymbol)}
              </p>
            </div>
            <Link
              to="/bag"
              className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white hover:bg-black/85"
            >
              <MessageCircle className="h-4 w-4" />
              Review Cart & Order
            </Link>
          </div>
        )}
      </div>
    </ShopLayout>
  );
}

function ProductShelfSection({
  title,
  subtitle,
  ctaTo,
  products,
  currencySymbol,
  loading,
  emptyText
}: {
  title: string;
  subtitle: string;
  ctaTo: string;
  products: ProductItem[];
  currencySymbol: string;
  loading: boolean;
  emptyText?: string;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111111]">{title}</h2>
          <p className="text-xs sm:text-sm text-[#666666]">{subtitle}</p>
        </div>
        <Link
          to={ctaTo}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#111111] hover:underline shrink-0"
        >
          See All <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#666666]">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-8 text-center text-sm text-[#666666]">
          {emptyText || 'Products added in the Admin Dashboard will appear here automatically.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} currencySymbol={currencySymbol} />
          ))}
        </div>
      )}
    </section>
  );
}

function CollectionFeatureCard({
  title,
  description,
  imageUrl,
  to,
  items,
  currencySymbol
}: {
  title: string;
  description: string;
  imageUrl: string;
  to: string;
  items: ProductItem[];
  currencySymbol: string;
}) {
  return (
    <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
      <div>
        <div className="h-44 w-full overflow-hidden border-b border-[#E5E5E5] bg-[#F7F7F7]">
          <img src={imageUrl} alt={title} loading="lazy" className="h-full w-full object-cover" />
        </div>
        <div className="p-5 space-y-2">
          <h3 className="text-lg font-bold text-[#111111]">{title}</h3>
          <p className="text-xs text-[#666666] leading-relaxed">{description}</p>
          {items.length > 0 && (
            <ul className="mt-3 divide-y divide-[#E5E5E5] border-t border-[#E5E5E5] pt-1">
              {items.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/product/${p.id}`}
                    className="flex items-center justify-between py-2 text-xs hover:underline"
                  >
                    <span className="truncate font-semibold text-[#111111] pr-2">{p.name}</span>
                    <span className="font-mono font-bold text-[#111111] shrink-0">
                      {formatCurrency(getEffectivePrice(p), currencySymbol)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-[#E5E5E5] px-5 py-3">
        <Link
          to={to}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111] hover:underline"
        >
          Explore Collection <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
