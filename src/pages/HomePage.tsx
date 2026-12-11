import React from 'react';
import { ArrowRight, Calendar, Clock, MapPin, Phone, Mail, Star, Plus, Instagram, Facebook, MessageCircle } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { GENERATED_IMAGES } from '../data/seed';
import { DishImage } from '../components/DishImage';
import { AppRoute } from '../components/Navbar';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { db, addToCart } = useRestaurant();
  if (!db) return null;

  const today = new Date().toISOString().split('T')[0];
  const activeOffers = db.offers.filter((o) => o.isEnabled && o.expiryDate >= today);
  const featuredDishes = db.menuItems.filter((m) => m.isBestseller && m.isAvailable).slice(0, 6);
  const featuredReviews = db.reviews.filter((r) => r.isFeatured).slice(0, 3);
  const settings = db.restaurantSettings;

  const navigateTop = (route: AppRoute) => {
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-[#0B0B0D] text-[#F5F2EB]">
      {/* Hero Section */}
      <section className="relative min-h-[78vh] flex items-end overflow-hidden border-b border-white/10">
        <img
          src={GENERATED_IMAGES.heroDining}
          alt="HARSH HIGHBAR candlelit dining room and golden backlit cocktail bar"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/65 to-[#0B0B0D]/30" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm tracking-[0.2em] uppercase text-[#D4AF37] font-medium mb-4">
              {settings.tagline}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] text-[#F5F2EB] [text-wrap:balance]">
              Fire-Crafted Heritage &amp; Modern Mixology
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#F5F2EB]/80 leading-relaxed max-w-xl">
              Step into HARSH HIGHBAR for charcoal-fired Indian plates, truffle-laced continental courses, and smoked signature elixirs served in an intimate nocturnal lounge.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigateTop('reservations')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap shrink-0"
              >
                <Calendar className="w-4 h-4" />
                <span>Reserve a Table</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTop('menu')}
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-white/25 text-[#F5F2EB] font-medium text-sm rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Digital Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights & Introduction Strip */}
      <section className="border-b border-white/10 bg-[#141418]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              01. Culinary Philosophy
            </p>
            <h2 className="font-display text-2xl font-semibold mt-2 text-[#F5F2EB]">
              Dual Kitchen Mastery
            </h2>
            <p className="mt-3 text-sm text-[#9E998E] leading-relaxed">
              From 24-hour simmered Old Delhi gravies and tandoor roasts to hand-finished wild mushroom risotto and wok-seared dim sum.
            </p>
          </div>
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              02. Highbar Cellar
            </p>
            <h2 className="font-display text-2xl font-semibold mt-2 text-[#F5F2EB]">
              Artisanal Beverages
            </h2>
            <p className="mt-3 text-sm text-[#9E998E] leading-relaxed">
              Botanical zero-proof tonics, single-origin infusions, and table-side smoked amber cocktails crafted over crystal-clear ice.
            </p>
          </div>
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              03. Hospitality &amp; Rewards
            </p>
            <h2 className="font-display text-2xl font-semibold mt-2 text-[#F5F2EB]">
              Member Privileges
            </h2>
            <p className="mt-3 text-sm text-[#9E998E] leading-relaxed">
              Earn loyalty points on every completed order, reserve private booths online, and unlock curated dining vouchers.
            </p>
          </div>
        </div>
      </section>

      {/* Featured & Popular Dishes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Signature Selection
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB] mt-2">
              Popular Dishes &amp; Pourings
            </h2>
            <p className="text-xs text-[#9E998E] mt-2">
              Sample menu items &amp; INR pricing shown for demonstration — fully editable in Admin Console.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTop('menu')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:text-[#E5C76B] whitespace-nowrap shrink-0"
          >
            <span>View Full Menu ({db.menuItems.length} items)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {featuredDishes.map((dish) => (
            <article
              key={dish.id}
              className="group bg-[#141418] border border-white/10 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/40"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#1C1C22]">
                <DishImage
                  src={dish.imageUrl}
                  alt={dish.name}
                  category={dish.category}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#9E998E] flex items-center gap-2">
                  <span>{dish.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className={dish.dietary === 'Veg' ? 'text-emerald-400' : 'text-amber-400'}>
                    {dish.dietary}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D4AF37]">Bestseller</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F5F2EB] mt-2">
                  {dish.name}
                </h3>
                <p className="text-sm text-[#9E998E] mt-2 line-clamp-2 flex-1">
                  {dish.description}
                </p>
                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="font-mono tabular-nums text-base font-semibold text-[#D4AF37]">
                    ₹{dish.priceInr.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(dish, 1)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0D] rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add to Order</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Active Offers & Promotions */}
      {activeOffers.length > 0 && (
        <section className="bg-[#141418] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
                  Curated Campaigns
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#F5F2EB] mt-2">
                  Special Offers &amp; Seasonal Privileges
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateTop('offers')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:text-[#E5C76B]"
              >
                <span>All Offers</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {activeOffers.slice(0, 3).map((offer) => (
                <div
                  key={offer.id}
                  className="p-6 rounded-xl bg-[#0B0B0D] border border-[#D4AF37]/30 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-[#9E998E] flex items-center gap-2">
                      <span>{offer.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Valid till {offer.expiryDate}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#F5F2EB] mt-2">
                      {offer.title}
                    </h3>
                    <p className="text-sm text-[#9E998E] mt-2 leading-relaxed">
                      {offer.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-[#D4AF37] tracking-wider">
                      CODE: {offer.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateTop('menu')}
                      className="text-xs font-medium text-[#F5F2EB] hover:text-[#D4AF37]"
                    >
                      Order Now →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Table Reservation Call-to-Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 border-b border-white/10">
        <div className="p-8 sm:p-12 rounded-2xl bg-[#141418] border border-white/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Private Dining &amp; Lounge Seating
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB] mt-2 [text-wrap:balance]">
              Reserve Your Evening Table at HARSH HIGHBAR
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#9E998E] leading-relaxed">
              Choose from Main Dining, Highbar Lounge, Private Booths, or the Chef’s Counter with live real-time availability and instant conflict-free table allocation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTop('reservations')}
              className="px-6 py-3.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap"
            >
              Book a Table
            </button>
            <button
              type="button"
              onClick={() => navigateTop('loyalty')}
              className="px-6 py-3.5 border border-white/20 text-[#F5F2EB] font-medium text-sm rounded-lg hover:border-[#D4AF37] transition-colors whitespace-nowrap"
            >
              Join Loyalty Programme
            </button>
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      {featuredReviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-b border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
                Guest Impressions
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#F5F2EB] mt-2">
                Words from Our Dining Room
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTop('reviews')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:text-[#E5C76B]"
            >
              <span>Read &amp; Submit Reviews</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredReviews.map((review) => (
              <div
                key={review.id}
                className="p-6 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#D4AF37]" aria-label={`Rated ${review.overallRating} out of 5`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${idx < review.overallRating ? 'fill-[#D4AF37]' : 'text-white/20'}`}
                      />
                    ))}
                    <span className="ml-2 text-xs text-[#9E998E] font-mono tabular-nums">
                      Food {review.foodRating}/5 · Service {review.serviceRating}/5
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-[#F5F2EB]/90 leading-relaxed">
                    “{review.comment}”
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-white/10 text-xs text-[#9E998E]">
                  <span className="font-semibold text-[#F5F2EB]">{review.customerName}</span>
                  <span aria-hidden="true"> · </span>
                  <span>Verified Guest</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Location & Contact Information */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Visit HARSH HIGHBAR
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#F5F2EB] mt-2">
              Location &amp; Concierge Details
            </h2>
            <p className="text-sm text-[#9E998E] mt-3 max-w-lg leading-relaxed">
              The details below reflect editable restaurant settings managed directly by HARSH HIGHBAR administrators.
            </p>

            <div className="mt-8 space-y-5 text-sm">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#F5F2EB]">Restaurant Address</p>
                  <p className="text-[#9E998E] mt-0.5">{settings.address}</p>
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-1 text-xs text-[#D4AF37] hover:underline"
                  >
                    Open in Google Maps →
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#F5F2EB]">Opening &amp; Closing Hours</p>
                  <p className="text-[#9E998E] mt-0.5">{settings.openingHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#F5F2EB]">Reservations &amp; Direct Line</p>
                  <p className="text-[#9E998E] mt-0.5">{settings.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#F5F2EB]">Concierge Email</p>
                  <p className="text-[#9E998E] mt-0.5">{settings.email}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-[#141418] border border-white/10 space-y-6">
            <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Connect With Us
            </h3>
            <p className="text-sm text-[#9E998E] leading-relaxed">
              Reach out for private events, group dining inquiries, or seasonal chef tasting menus through our direct social and concierge channels.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/15 text-sm text-[#F5F2EB] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
              >
                <Instagram className="w-4 h-4" />
                <span>Instagram</span>
              </a>
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/15 text-sm text-[#F5F2EB] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
              >
                <Facebook className="w-4 h-4" />
                <span>Facebook</span>
              </a>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/15 text-sm text-[#F5F2EB] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
            <div className="pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => navigateTop('reservations')}
                className="w-full py-3 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
              >
                Reserve Your Table Online
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
