import React, { useEffect, useState } from 'react';
import { Award, Calendar, LogOut, ShoppingBag, User, ShieldCheck } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { getMembershipTier } from '../lib/crypto';
import { AppRoute } from '../components/Navbar';

interface AccountPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ onNavigate }) => {
  const { db, currentUser, updateProfile, updateReservation, logout } = useRestaurant();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dietaryPreference, setDietaryPreference] = useState<'All' | 'Veg' | 'Non-Veg'>('All');
  const [savedAddress, setSavedAddress] = useState('');

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setPhone(currentUser.phone);
      setDietaryPreference(currentUser.dietaryPreference || 'All');
      setSavedAddress(currentUser.savedAddress || '');
    }
  }, [currentUser]);

  if (!db) return null;

  if (!currentUser) {
    return (
      <div className="bg-[#0B0B0D] min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#141418] border border-white/10 text-center space-y-4">
          <User className="w-10 h-10 text-[#D4AF37] mx-auto" />
          <h1 className="font-display text-3xl text-[#F5F2EB]">Protected Account Area</h1>
          <p className="text-sm text-[#9E998E]">
            Please sign in to manage your profile, track orders, and review reservations.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="w-full py-3 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const myOrders = db.orders.filter((o) => o.userId === currentUser.id);
  const myReservations = db.reservations.filter((r) => r.userId === currentUser.id);
  const tier = getMembershipTier(currentUser.lifetimePoints);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ name, phone, dietaryPreference, savedAddress });
  };

  return (
    <div className="bg-[#0B0B0D] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-white/10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              {currentUser.role === 'ADMIN' ? 'Administrator Account' : `${tier} Member`}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB] mt-1">
              {currentUser.name}
            </h1>
            <p className="text-xs text-[#9E998E] mt-1">{currentUser.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('loyalty')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4AF37]/40 text-sm text-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <Award className="w-4 h-4" />
              <span className="font-mono tabular-nums">{currentUser.loyaltyPoints} pts</span>
            </button>
            {currentUser.role === 'ADMIN' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm hover:bg-[#E5C76B]"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Open Admin Dashboard</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('home');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 text-sm text-[#F5F2EB] hover:border-red-400/50 hover:text-red-300"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Profile Settings */}
          <div className="lg:col-span-4 bg-[#141418] border border-white/10 rounded-2xl p-6">
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB] mb-5">
              Profile Preferences
            </h2>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Dietary Preference</label>
                <select
                  value={dietaryPreference}
                  onChange={(e) => setDietaryPreference(e.target.value as 'All' | 'Veg' | 'Non-Veg')}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="All">No Preference</option>
                  <option value="Veg">Vegetarian Only</option>
                  <option value="Non-Veg">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Saved Address</label>
                <textarea
                  rows={2}
                  value={savedAddress}
                  onChange={(e) => setSavedAddress(e.target.value)}
                  placeholder="Optional takeaway / delivery address"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B]"
              >
                Save Profile
              </button>
            </form>
          </div>

          {/* Orders & Reservations */}
          <div className="lg:col-span-8 space-y-8">
            {/* Order History */}
            <div className="bg-[#141418] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#F5F2EB] inline-flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#D4AF37]" />
                  <span>Order History ({myOrders.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="text-xs text-[#D4AF37] hover:underline"
                >
                  Place New Order →
                </button>
              </div>

              {myOrders.length === 0 ? (
                <p className="text-sm text-[#9E998E] py-6">
                  You have not placed any orders yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {myOrders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-xl bg-[#0B0B0D] border border-white/10 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[#D4AF37]">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#9E998E] font-mono tabular-nums">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#9E998E]">
                            {order.orderType}
                            {order.tableNumber ? ` (${order.tableNumber})` : ''}
                          </span>
                        </div>
                        <span
                          className={`font-medium ${
                            order.status === 'Completed'
                              ? 'text-emerald-400'
                              : order.status === 'Cancelled'
                              ? 'text-red-400'
                              : 'text-amber-400'
                          }`}
                        >
                          Status: {order.status}
                        </span>
                      </div>

                      <div className="text-xs text-[#F5F2EB]/85 space-y-1">
                        {order.items.map((line) => (
                          <div key={line.menuItemId} className="flex justify-between">
                            <span>
                              {line.quantity} × {line.name}
                            </span>
                            <span className="font-mono tabular-nums text-[#9E998E]">
                              ₹{(line.priceInr * line.quantity).toLocaleString('en-IN')}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#9E998E]">
                          {order.paymentMethod} ({order.paymentStatus})
                        </span>
                        <span className="font-mono tabular-nums text-sm font-semibold text-[#D4AF37]">
                          Total: ₹{order.totalInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reservations */}
            <div className="bg-[#141418] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#F5F2EB] inline-flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#D4AF37]" />
                  <span>Table Reservations ({myReservations.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('reservations')}
                  className="text-xs text-[#D4AF37] hover:underline"
                >
                  Book Table →
                </button>
              </div>

              {myReservations.length === 0 ? (
                <p className="text-sm text-[#9E998E] py-6">No reservations found.</p>
              ) : (
                <div className="space-y-3">
                  {myReservations.map((res) => (
                    <div
                      key={res.id}
                      className="p-4 rounded-xl bg-[#0B0B0D] border border-white/10 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#D4AF37]">{res.reservationCode}</p>
                        <p className="text-sm font-medium text-[#F5F2EB] mt-1">
                          {res.date} at {res.timeSlot} · Table {res.tableNumber} ({res.guests} guests)
                        </p>
                        {res.specialRequests && (
                          <p className="text-xs text-[#9E998E] mt-1">{res.specialRequests}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <span
                          className={`text-xs font-medium ${
                            res.status === 'Confirmed'
                              ? 'text-emerald-400'
                              : res.status === 'Cancelled'
                              ? 'text-red-400'
                              : res.status === 'Completed'
                              ? 'text-[#9E998E]'
                              : 'text-amber-400'
                          }`}
                        >
                          Status: {res.status}
                        </span>
                        {(res.status === 'Pending' || res.status === 'Confirmed') && (
                          <button
                            type="button"
                            onClick={() => updateReservation(res.id, { status: 'Cancelled' })}
                            className="text-xs text-red-400 hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
