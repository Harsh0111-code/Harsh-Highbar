import React from 'react';
import { Instagram, Facebook, MessageCircle, MapPin, Phone, Mail, Clock } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { db, currentUser } = useRestaurant();
  const settings = db?.restaurantSettings;

  const go = (r: AppRoute) => {
    onNavigate(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0B0B0D] border-t border-white/10 text-[#9E998E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <p className="font-display text-2xl font-semibold text-[#D4AF37] tracking-wide">
              HARSH HIGHBAR
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#9E998E]">
              {settings?.tagline || 'Contemporary Indian & Continental Dining · Artisanal Cocktail Lounge'}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href={settings?.instagramUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-white/10 text-[#F5F2EB]/80 hover:text-[#D4AF37] hover:border-[#D4AF37]/50 transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={settings?.facebookUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-white/10 text-[#F5F2EB]/80 hover:text-[#D4AF37] hover:border-[#D4AF37]/50 transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={settings?.whatsappNumber ? `https://wa.me/${settings.whatsappNumber}` : '#'}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg border border-white/10 text-[#F5F2EB]/80 hover:text-[#D4AF37] hover:border-[#D4AF37]/50 transition-colors"
                aria-label="WhatsApp Concierge"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#F5F2EB] mb-4">
              Dining & Experiences
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => go('menu')} className="hover:text-[#D4AF37] transition-colors">
                  Digital Menu
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('reservations')} className="hover:text-[#D4AF37] transition-colors">
                  Table Reservations
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('offers')} className="hover:text-[#D4AF37] transition-colors">
                  Special Offers & Promotions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('reviews')} className="hover:text-[#D4AF37] transition-colors">
                  Guest Reviews & Feedback
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#F5F2EB] mb-4">
              Member Portal
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => go(currentUser ? 'loyalty' : 'auth')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Loyalty & Rewards
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go(currentUser ? 'account' : 'auth')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Order History & Bookings
                </button>
              </li>
              {currentUser?.role === 'ADMIN' && (
                <li>
                  <button
                    type="button"
                    onClick={() => go('admin')}
                    className="text-[#D4AF37] hover:text-[#E5C76B] transition-colors"
                  >
                    Administrator Dashboard
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#F5F2EB] mb-4">
              Venue Contact
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{settings?.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{settings?.phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{settings?.email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{settings?.openingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} HARSH HIGHBAR. All rights reserved.</p>
          <p>Sample menu pricing and venue placeholders are editable from the Administrator Console.</p>
        </div>
      </div>
    </footer>
  );
};
