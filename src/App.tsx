import React, { Component, useEffect, useState } from 'react';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext';
import { AppRoute, Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { OffersPage } from './pages/OffersPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { LoyaltyPage } from './pages/LoyaltyPage';
import { AuthPage } from './pages/AuthPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0D] text-[#F5F2EB] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-8 rounded-2xl bg-[#141418] border border-red-500/40 space-y-4 text-center">
            <h1 className="font-display text-2xl text-[#D4AF37]">HARSH HIGHBAR</h1>
            <p className="text-sm text-[#9E998E]">
              An unexpected display issue occurred: {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const VALID_ROUTES: AppRoute[] = [
  'home',
  'menu',
  'reservations',
  'offers',
  'reviews',
  'loyalty',
  'account',
  'auth',
  'admin',
];

function getInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '') as AppRoute;
  return VALID_ROUTES.includes(hash) ? hash : 'home';
}

const AppShell: React.FC = () => {
  const { isReady } = useRestaurant();
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [cartOpen, setCartOpen] = useState(false);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (window.location.hash !== `#${nextRoute}`) {
      window.location.hash = nextRoute;
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#D4AF37] flex flex-col items-center justify-center gap-3">
        <p className="font-display text-3xl tracking-wider">HARSH HIGHBAR</p>
        <p className="text-xs text-[#9E998E]">Preparing dining room &amp; menu...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0D] text-[#F5F2EB]">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' && <HomePage onNavigate={navigate} />}
        {route === 'menu' && <MenuPage onOpenCart={() => setCartOpen(true)} />}
        {route === 'reservations' && <ReservationsPage onNavigate={navigate} />}
        {route === 'offers' && <OffersPage onNavigate={navigate} />}
        {route === 'reviews' && <ReviewsPage onNavigate={navigate} />}
        {route === 'loyalty' && <LoyaltyPage onNavigate={navigate} />}
        {route === 'auth' && <AuthPage onNavigate={navigate} />}
        {route === 'account' && <AccountPage onNavigate={navigate} />}
        {route === 'admin' && <AdminDashboardPage onNavigate={navigate} />}
      </main>

      {route !== 'admin' && <Footer onNavigate={navigate} />}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onNavigate={navigate}
      />

      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <RestaurantProvider>
        <AppShell />
      </RestaurantProvider>
    </AppErrorBoundary>
  );
}
