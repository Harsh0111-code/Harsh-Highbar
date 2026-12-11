import React from 'react';
import { Copy, ArrowRight, Tag } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { AppRoute } from '../components/Navbar';

interface OffersPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const OffersPage: React.FC<OffersPageProps> = ({ onNavigate }) => {
  const { db, notify } = useRestaurant();
  if (!db) return null;

  const today = new Date().toISOString().split('T')[0];
  const activeOffers = db.offers.filter((o) => o.isEnabled && o.expiryDate >= today);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    notify('success', `Promo code ${code} copied. Apply it in your order bag.`);
  };

  return (
    <div className="bg-[#0B0B0D] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-8 border-b border-white/10">
          <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
            HARSH HIGHBAR Campaigns
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F2EB] mt-2">
            Offers &amp; Seasonal Promotions
          </h1>
          <p className="text-sm text-[#9E998E] mt-2 max-w-2xl">
            Apply any active promotional code directly in your order checkout drawer. Administrators can add, schedule, or toggle campaigns from the management console.
          </p>
        </div>

        {activeOffers.length === 0 ? (
          <div className="mt-10 p-16 text-center rounded-2xl bg-[#141418] border border-white/10">
            <Tag className="w-8 h-8 text-[#D4AF37]/60 mx-auto mb-3" />
            <h2 className="font-display text-2xl text-[#F5F2EB]">No active campaigns right now</h2>
            <p className="text-sm text-[#9E998E] mt-2">
              Check back soon for new weekly dining privileges and festival menus.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {activeOffers.map((offer) => (
              <div
                key={offer.id}
                className="p-7 rounded-2xl bg-[#141418] border border-white/10 hover:border-[#D4AF37]/50 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-[#9E998E] flex items-center gap-2">
                    <span className="text-[#D4AF37] font-medium">{offer.type}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Expires {offer.expiryDate}</span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#F5F2EB] mt-3">
                    {offer.title}
                  </h2>
                  <p className="text-sm text-[#9E998E] mt-3 leading-relaxed">
                    {offer.description}
                  </p>
                  <p className="mt-4 text-xs text-[#F5F2EB]/70 font-mono tabular-nums">
                    Minimum Order: ₹{offer.minOrderInr.toLocaleString('en-IN')} ·{' '}
                    {offer.discountPercent
                      ? `${offer.discountPercent}% Off`
                      : `Flat ₹${offer.flatDiscountInr} Off`}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => copyCode(offer.code)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0B0B0D] border border-[#D4AF37]/40 text-xs font-mono font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/10"
                  >
                    <span>{offer.code}</span>
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('menu')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5F2EB] hover:text-[#D4AF37]"
                  >
                    <span>Use on Menu</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
