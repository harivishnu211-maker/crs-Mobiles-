import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  Wrench,
  X
} from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import type { CategoryItem, PublicShopConfig } from '../types/crs';
import { buildWhatsAppUrl } from '../utils/whatsapp';

const MAIN_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Mobiles', to: '/catalog?category=Mobile+Phones' },
  { label: 'Accessories', to: '/catalog?category=Mobile+Accessories' },
  { label: 'Electronics', to: '/catalog?category=Electronics' },
  { label: 'Furniture', to: '/catalog?category=Furniture' },
  { label: 'Computer Setups', to: '/catalog?category=Computer+Setups' },
  { label: 'Mobile Services', to: '/services' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' }
];

export function ShopLayout({
  shopConfig,
  categories = [],
  onOpenService,
  searchQuery = '',
  onSearchChange,
  children
}: {
  shopConfig: PublicShopConfig;
  categories?: CategoryItem[];
  onOpenService?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  children: React.ReactNode;
}) {
  const { totalQuantity } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(localSearch);
    } else {
      const q = localSearch.trim();
      navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
    }
    setMobileMenuOpen(false);
  };

  const whatsappHref = buildWhatsAppUrl(
    shopConfig.whatsappNumber,
    `Hello ${shopConfig.shopName}, I would like to enquire about products or services.`
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111] overflow-x-hidden">
      {/* Top Info Bar */}
      <div className="border-b border-[#E5E5E5] bg-[#F7F7F7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:px-6 text-[#666666]">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#111111]" />
            <span className="truncate">{shopConfig.locationText || shopConfig.address}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <a href={`tel:${shopConfig.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 hover:text-[#111111]">
              <Phone className="h-3 w-3" />
              <span>{shopConfig.phone}</span>
            </a>
            <Link to="/services?tab=track" className="font-semibold text-[#111111] hover:underline">
              Track Repair
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5E5E5] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Logo + Hamburger */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E5E5] text-[#111111] hover:bg-[#F7F7F7] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <img
                src={shopConfig.logoUrl || '/crs-logo.png'}
                alt={shopConfig.shopName}
                className="h-12 w-12 rounded-lg border border-[#E5E5E5] bg-white object-contain shrink-0"
              />
              <div className="min-w-0">
                <span className="block truncate text-base sm:text-lg font-bold tracking-tight text-[#111111]">
                  {shopConfig.shopName}
                </span>
                <span className="hidden sm:block truncate text-[11px] text-[#666666]">
                  {shopConfig.locationText || 'Gudalur, The Nilgiris'}
                </span>
              </div>
            </Link>
          </div>

          {/* Search Bar (Desktop & Tablet) */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
              <input
                type="search"
                value={onSearchChange ? searchQuery : localSearch}
                onChange={(e) => {
                  setLocalSearch(e.target.value);
                  onSearchChange?.(e.target.value);
                }}
                placeholder="Search mobiles, accessories, electronics, furniture..."
                className="w-full rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] py-2 pl-9 pr-3 text-sm text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          {/* Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>

            {onOpenService ? (
              <button
                type="button"
                onClick={onOpenService}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              >
                <Wrench className="h-4 w-4" />
                <span>Service</span>
              </button>
            ) : (
              <Link
                to="/services"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              >
                <Wrench className="h-4 w-4" />
                <span>Repair</span>
              </Link>
            )}

            <Link
              to="/bag"
              className="relative inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-3 py-2 text-xs font-semibold text-white hover:bg-black/85"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              {totalQuantity > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-[#111111]">
                  {totalQuantity}
                </span>
              )}
            </Link>

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              aria-label="Admin Portal"
            >
              <Lock className="h-4 w-4" />
              <span className="hidden xl:inline">Admin</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="border-t border-[#E5E5E5] px-4 py-2 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            <input
              type="search"
              value={onSearchChange ? searchQuery : localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                onSearchChange?.(e.target.value);
              }}
              placeholder="Search products, brands, models..."
              className="w-full rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] py-2 pl-9 pr-3 text-sm text-[#111111] placeholder:text-[#666666] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </form>
        </div>

        {/* Desktop Navigation Menu */}
        <nav className="hidden lg:block border-t border-[#E5E5E5] bg-white">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
            {MAIN_NAV_LINKS.map((item) => {
              const isCurrent =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname + location.search === item.to ||
                    (item.to.startsWith('/services') && location.pathname === '/services') ||
                    (item.to.startsWith('/about') && location.pathname === '/about') ||
                    (item.to.startsWith('/contact') && location.pathname === '/contact');
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'bg-[#111111] text-white'
                      : 'text-[#111111] hover:bg-[#F7F7F7]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/catalog"
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            >
              All Products
            </Link>
          </div>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white border-r border-[#E5E5E5] h-full overflow-y-auto p-5">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <div className="flex items-center gap-2">
                <img
                  src={shopConfig.logoUrl || '/crs-logo.png'}
                  alt={shopConfig.shopName}
                  className="h-10 w-10 rounded-lg border border-[#E5E5E5] bg-white object-contain"
                />
                <span className="text-sm font-bold text-[#111111]">{shopConfig.shopName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg border border-[#E5E5E5] p-1.5"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="mt-4 flex flex-col gap-1">
              {MAIN_NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F7F7F7]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/catalog"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              >
                Browse Full Catalog
              </Link>
              <Link
                to="/services?tab=track"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              >
                Track Repair Status
              </Link>
            </nav>

            <div className="mt-auto pt-4 border-t border-[#E5E5E5] space-y-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E5E5] px-4 py-2.5 text-xs font-semibold text-[#111111]"
              >
                <Lock className="h-4 w-4" />
                Admin Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Page Body */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>

      {/* Footer */}
      <footer className="border-t border-[#E5E5E5] bg-[#F7F7F7] mt-10">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <img
                src={shopConfig.logoUrl || '/crs-logo.png'}
                alt={shopConfig.shopName}
                className="h-11 w-11 rounded-lg border border-[#E5E5E5] bg-white object-contain"
              />
              <span className="text-base font-bold text-[#111111]">{shopConfig.shopName}</span>
            </div>
            <p className="text-xs leading-relaxed text-[#666666]">{shopConfig.tagline}</p>
            <p className="text-xs text-[#666666]">{shopConfig.address}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111111] mb-3">
              Categories
            </h3>
            <ul className="space-y-2 text-xs text-[#666666]">
              {(categories.length > 0
                ? categories
                : [
                    { name: 'Mobile Phones' },
                    { name: 'Mobile Accessories' },
                    { name: 'Home Appliances' },
                    { name: 'Electronics' },
                    { name: 'Furniture' },
                    { name: 'Computer Setups' }
                  ]
              )
                .slice(0, 6)
                .map((c) => (
                  <li key={c.name}>
                    <Link
                      to={`/catalog?category=${encodeURIComponent(c.name)}`}
                      className="hover:text-[#111111]"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111111] mb-3">
              Customer Services
            </h3>
            <ul className="space-y-2 text-xs text-[#666666]">
              <li>
                <Link to="/services" className="hover:text-[#111111]">
                  Book Mobile Repair
                </Link>
              </li>
              <li>
                <Link to="/services?tab=track" className="hover:text-[#111111]">
                  Track Repair Status
                </Link>
              </li>
              <li>
                <Link to="/bag" className="hover:text-[#111111]">
                  Shopping Cart & WhatsApp Order
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#111111]">
                  About CRS Shopping Centre
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#111111]">
                  Contact & Store Hours
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs text-[#666666]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111111] mb-3">
              Direct Contact
            </h3>
            <p>Phone: {shopConfig.phone}</p>
            <p>WhatsApp: +{shopConfig.whatsappNumber}</p>
            {shopConfig.businessHours && <p>{shopConfig.businessHours}</p>}
            <div className="pt-2 flex flex-wrap gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-3 py-2 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Message on WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E5E5E5] bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-[#666666] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              © {new Date().getFullYear()} {shopConfig.shopName} • Gudalur, The Nilgiris, Tamil Nadu.
            </p>
            <div className="flex items-center gap-4">
              {shopConfig.facebookUrl && (
                <a href={shopConfig.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#111111]">
                  Facebook
                </a>
              )}
              {shopConfig.instagramUrl && (
                <a href={shopConfig.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#111111]">
                  Instagram
                </a>
              )}
              {shopConfig.youtubeUrl && (
                <a href={shopConfig.youtubeUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#111111]">
                  YouTube
                </a>
              )}
              <Link to="/admin" className="font-semibold text-[#111111] hover:underline">
                Admin Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
