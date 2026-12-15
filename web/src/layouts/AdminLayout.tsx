import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Boxes,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Layers,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Settings,
  ShoppingCart,
  Store,
  UserCheck,
  Users,
  Wrench,
  X
} from 'lucide-react';

export type AdminTabKey =
  | 'dashboard'
  | 'catalog'
  | 'products'
  | 'categories'
  | 'brands'
  | 'inventory'
  | 'orders'
  | 'whatsapp'
  | 'invoices'
  | 'repairs'
  | 'customers'
  | 'banners'
  | 'settings'
  | 'profile';

const SIDEBAR_ITEMS: {
  key: AdminTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { key: 'catalog', label: 'Catalog Management', icon: Layers },
  { key: 'products', label: 'Product Management', icon: Package },
  { key: 'categories', label: 'Category Management', icon: FolderTree },
  { key: 'brands', label: 'Brand Management', icon: Award },
  { key: 'inventory', label: 'Inventory Management', icon: Boxes },
  { key: 'orders', label: 'Order Management', icon: ShoppingCart },
  { key: 'whatsapp', label: 'WhatsApp Integration', icon: MessageCircle },
  { key: 'invoices', label: 'Invoice Management', icon: FileText },
  { key: 'repairs', label: 'Mobile Service Management', icon: Wrench },
  { key: 'customers', label: 'Customer Management', icon: Users },
  { key: 'banners', label: 'Website Banner Management', icon: ImageIcon },
  { key: 'settings', label: 'Website Settings', icon: Settings },
  { key: 'profile', label: 'Admin Profile', icon: UserCheck }
];

export function AdminLayout({
  activeTab,
  onTabChange,
  adminEmail,
  shopName,
  onSignOut,
  children
}: {
  activeTab: AdminTabKey;
  onTabChange: (tab: AdminTabKey) => void;
  adminEmail: string;
  shopName: string;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="space-y-1 p-3">
        <div className="mb-3 flex items-center gap-2.5 border-b border-[#E5E5E5] px-2 pb-3">
          <img
            src="/crs-logo.png"
            alt={shopName}
            className="h-11 w-11 rounded-lg border border-[#E5E5E5] bg-white object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#111111]">CRS Admin</p>
            <p className="truncate text-[11px] text-[#666666]">{adminEmail}</p>
          </div>
        </div>

        <nav className="space-y-0.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onTabChange(item.key);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-[#111111] text-white'
                    : 'text-[#111111] hover:bg-[#F7F7F7]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E5E5E5] p-3 space-y-1.5">
        <Link
          to="/"
          className="flex w-full items-center gap-2.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
        >
          <Store className="h-4 w-4" />
          <span>View Storefront</span>
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  const activeLabel = SIDEBAR_ITEMS.find((i) => i.key === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-[#F7F7F7] text-[#111111]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E5E5E5] bg-white sticky top-0 h-screen overflow-y-auto">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full overflow-y-auto border-r border-[#E5E5E5] bg-white">
            <div className="flex justify-end p-2 border-b border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg border border-[#E5E5E5] p-1.5"
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E5E5E5] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E5E5] text-[#111111] hover:bg-[#F7F7F7] lg:hidden"
              aria-label="Open admin sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base sm:text-lg font-bold text-[#111111]">{activeLabel}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/85"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
