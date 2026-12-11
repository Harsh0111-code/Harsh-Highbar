import React, { useState } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  CalendarDays,
  Tag,
  Boxes,
  Users,
  MessageSquare,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { AppRoute } from '../components/Navbar';
import { AdminAnalyticsView } from '../components/admin/AdminAnalyticsView';
import {
  AdminCustomersView,
  AdminOrdersView,
  AdminReservationsView,
} from '../components/admin/AdminOperationsViews';
import {
  AdminInventoryView,
  AdminMenuView,
  AdminOffersView,
  AdminReviewsView,
  AdminSettingsView,
} from '../components/admin/AdminCatalogAndInventoryViews';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'reservations'
  | 'menu'
  | 'offers'
  | 'inventory'
  | 'customers'
  | 'reviews'
  | 'settings';

interface AdminDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const { db, currentUser } = useRestaurant();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  if (!db) return null;

  if (!currentUser || currentUser.role !== 'ADMIN') {
    return (
      <div className="bg-[#0B0B0D] min-h-[75vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#141418] border border-red-500/30 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-400 mx-auto" />
          <h1 className="font-display text-3xl text-[#F5F2EB]">Administrator Access Only</h1>
          <p className="text-sm text-[#9E998E]">
            This management workspace requires verified administrator privileges. Customer accounts cannot access restaurant operations.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="flex-1 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg"
            >
              Sign In as Admin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2.5 border border-white/15 text-sm text-[#F5F2EB] rounded-lg"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const lowStockCount = db.inventory.filter((i) => i.quantity <= i.minStockLevel).length;
  const pendingOrdersCount = db.orders.filter(
    (o) => o.status !== 'Completed' && o.status !== 'Cancelled'
  ).length;
  const pendingResCount = db.reservations.filter((r) => r.status === 'Pending').length;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Analytics & KPIs', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders Queue', icon: <ShoppingBag className="w-4 h-4" />, badge: pendingOrdersCount },
    { id: 'reservations', label: 'Reservations & Tables', icon: <CalendarDays className="w-4 h-4" />, badge: pendingResCount },
    { id: 'menu', label: 'Menu & Categories', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'offers', label: 'Offers & Promotions', icon: <Tag className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory & Stock', icon: <Boxes className="w-4 h-4" />, badge: lowStockCount },
    { id: 'customers', label: 'Customers & Loyalty', icon: <Users className="w-4 h-4" /> },
    { id: 'reviews', label: 'Reviews & Feedback', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: 'Venue Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label || 'Analytics & KPIs';

  return (
    <div className="bg-[#0B0B0D] min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#141418] border-b lg:border-b-0 lg:border-r border-white/10 p-4 lg:p-5">
        <div className="mb-4 px-2 hidden lg:block">
          <p className="text-[11px] tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
            Management Console
          </p>
          <p className="text-xs text-[#9E998E] mt-1 truncate">{currentUser.name}</p>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0" aria-label="Admin sections">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#D4AF37] text-[#0B0B0D]'
                    : 'text-[#9E998E] hover:bg-white/5 hover:text-[#F5F2EB]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                      active ? 'bg-[#0B0B0D]/20 text-[#0B0B0D]' : 'bg-white/10 text-[#D4AF37]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-[1400px] w-full mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <p className="text-xs text-[#9E998E]">HARSH HIGHBAR / Admin / {activeLabel}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB] mt-1">
              {activeLabel}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-4 py-2 border border-white/15 rounded-lg text-xs font-medium text-[#F5F2EB] hover:border-[#D4AF37]"
          >
            View Customer Storefront
          </button>
        </div>

        {activeTab === 'overview' && <AdminAnalyticsView db={db} />}
        {activeTab === 'orders' && <AdminOrdersView />}
        {activeTab === 'reservations' && <AdminReservationsView />}
        {activeTab === 'menu' && <AdminMenuView />}
        {activeTab === 'offers' && <AdminOffersView />}
        {activeTab === 'inventory' && <AdminInventoryView />}
        {activeTab === 'customers' && <AdminCustomersView />}
        {activeTab === 'reviews' && <AdminReviewsView />}
        {activeTab === 'settings' && <AdminSettingsView />}
      </main>
    </div>
  );
};
