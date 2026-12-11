import React, { useState } from 'react';
import { Menu, ShoppingBag, User, ShieldCheck, X } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';

export type AppRoute =
  | 'home'
  | 'menu'
  | 'reservations'
  | 'offers'
  | 'reviews'
  | 'loyalty'
  | 'account'
  | 'auth'
  | 'admin';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, onNavigate, onOpenCart }) => {
  const { currentUser, cart } = useRestaurant();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const navLinks: { label: string; route: AppRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: 'Menu', route: 'menu' },
    { label: 'Reservations', route: 'reservations' },
    { label: 'Offers', route: 'offers' },
    { label: 'Reviews', route: 'reviews' },
  ];

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0D]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-wide text-[#D4AF37] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
        >
          HARSH HIGHBAR
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {navLinks.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-t ${
                  active
                    ? 'text-[#D4AF37] border-[#D4AF37]'
                    : 'text-[#F5F2EB]/80 border-transparent hover:text-[#F5F2EB] hover:border-white/30'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action & Bag */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#F5F2EB] border border-white/15 rounded-lg hover:border-[#D4AF37]/60 transition-colors whitespace-nowrap shrink-0"
            aria-label={`Open order bag (${cartCount} items)`}
          >
            <ShoppingBag className="w-4 h-4 text-[#D4AF37]" />
            <span className="hidden sm:inline">Order</span>
            <span className="font-mono tabular-nums text-xs text-[#D4AF37]">({cartCount})</span>
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => handleNav(currentUser.role === 'ADMIN' ? 'admin' : 'account')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0D] rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap shrink-0"
            >
              {currentUser.role === 'ADMIN' ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin Console</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  <span>My Account</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('auth')}
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0D] rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 text-[#F5F2EB] border border-white/15 rounded-lg hover:border-[#D4AF37]/50"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#141418] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                currentRoute === item.route
                  ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                  : 'text-[#F5F2EB]/85 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
          {currentUser && (
            <button
              type="button"
              onClick={() => handleNav('loyalty')}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                currentRoute === 'loyalty'
                  ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                  : 'text-[#F5F2EB]/85 hover:bg-white/5'
              }`}
            >
              Loyalty Rewards
            </button>
          )}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('account')}
                  className="w-full py-2.5 px-4 text-sm font-medium text-[#F5F2EB] border border-white/15 rounded-lg text-left"
                >
                  My Profile & Orders ({currentUser.name})
                </button>
                {currentUser.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="w-full py-2.5 px-4 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0D] rounded-lg text-center"
                  >
                    Admin Dashboard
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0D] rounded-lg text-center"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
