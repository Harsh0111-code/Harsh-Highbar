import React, { useMemo, useState } from 'react';
import { Search, Plus, Minus, Clock, Sparkles } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { DishImage } from '../components/DishImage';

interface MenuPageProps {
  onOpenCart: () => void;
}

export const MenuPage: React.FC<MenuPageProps> = ({ onOpenCart }) => {
  const { db, cart, addToCart, updateCartQty } = useRestaurant();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietaryFilter, setDietaryFilter] = useState<'All' | 'Veg' | 'Non-Veg'>('All');
  const [bestsellerOnly, setBestsellerOnly] = useState(false);

  const categories = useMemo(() => {
    if (!db) return [];
    return db.categories
      .filter((c) => c.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [db]);

  const filteredItems = useMemo(() => {
    if (!db) return [];
    return db.menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (dietaryFilter !== 'All' && item.dietary !== dietaryFilter) return false;
      if (bestsellerOnly && !item.isBestseller) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db, selectedCategory, dietaryFilter, bestsellerOnly, searchQuery]);

  if (!db) return null;

  const totalCartItems = cart.reduce((sum, c) => sum + c.quantity, 0);
  const totalCartValue = cart.reduce((sum, c) => sum + c.menuItem.priceInr * c.quantity, 0);

  return (
    <div className="bg-[#0B0B0D] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              HARSH HIGHBAR Culinary Catalog
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F2EB] mt-2">
              Digital Menu
            </h1>
            <p className="text-sm text-[#9E998E] mt-2 max-w-2xl">
              Explore starters, Indian heritage courses, continental classics, wok specials, desserts, and mixology pours. All listed dishes and INR rates are sample entries that administrators can update anytime.
            </p>
          </div>
          {totalCartItems > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="px-5 py-3 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap shrink-0"
            >
              View Bag ({totalCartItems}) · ₹{totalCartValue.toLocaleString('en-IN')}
            </button>
          )}
        </div>

        {/* Search & Filter Controls */}
        <div className="py-6 space-y-5">
          <div className="flex flex-col lg:flex-row gap-4 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#9E998E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients, or cuisine..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#141418] border border-white/15 rounded-lg text-sm text-[#F5F2EB] placeholder:text-[#9E998E] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Dietary Segmented Filter */}
              <div className="flex items-center p-1 bg-[#141418] border border-white/10 rounded-lg">
                {(['All', 'Veg', 'Non-Veg'] as const).map((diet) => (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => setDietaryFilter(diet)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      dietaryFilter === diet
                        ? 'bg-[#D4AF37] text-[#0B0B0D]'
                        : 'text-[#9E998E] hover:text-[#F5F2EB]'
                    }`}
                  >
                    {diet}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setBestsellerOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  bestsellerOnly
                    ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#D4AF37]'
                    : 'bg-[#141418] border-white/10 text-[#9E998E] hover:text-[#F5F2EB]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bestsellers Only</span>
              </button>
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'All'
                  ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0D]'
                  : 'bg-[#141418] border-white/10 text-[#9E998E] hover:text-[#F5F2EB]'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.name
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0D]'
                    : 'bg-[#141418] border-white/10 text-[#9E998E] hover:text-[#F5F2EB]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        {filteredItems.length === 0 ? (
          <div className="py-20 text-center border border-white/10 rounded-2xl bg-[#141418]">
            <h3 className="font-display text-2xl text-[#F5F2EB]">No dishes match your filters</h3>
            <p className="text-sm text-[#9E998E] mt-2">
              Try clearing your search query or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setDietaryFilter('All');
                setBestsellerOnly(false);
              }}
              className="mt-5 px-5 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredItems.map((item) => {
              const inCart = cart.find((c) => c.menuItem.id === item.id);
              return (
                <article
                  key={item.id}
                  className={`bg-[#141418] border rounded-xl overflow-hidden flex flex-col transition-colors ${
                    item.isAvailable
                      ? 'border-white/10 hover:border-[#D4AF37]/40'
                      : 'border-white/5 opacity-70'
                  }`}
                >
                  <div className="aspect-[4/3] bg-[#1C1C22] overflow-hidden">
                    <DishImage src={item.imageUrl} alt={item.name} category={item.category} />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9E998E]">
                      <div className="flex items-center gap-2 truncate">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={item.dietary === 'Veg' ? 'text-emerald-400' : 'text-amber-400'}>
                          {item.dietary}
                        </span>
                        {item.isBestseller && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#D4AF37]">Bestseller</span>
                          </>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 shrink-0 font-mono tabular-nums">
                        <Clock className="w-3 h-3" />
                        {item.prepTimeMins}m
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-[#F5F2EB] mt-2">
                      {item.name}
                    </h2>
                    <p className="text-sm text-[#9E998E] mt-2 leading-relaxed flex-1">
                      {item.description}
                    </p>

                    <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono tabular-nums text-lg font-semibold text-[#D4AF37]">
                          ₹{item.priceInr.toLocaleString('en-IN')}
                        </span>
                        {!item.isAvailable && (
                          <p className="text-[11px] text-red-400 mt-0.5">Currently Sold Out</p>
                        )}
                      </div>

                      {!item.isAvailable ? (
                        <span className="text-xs text-[#9E998E] px-3 py-2 border border-white/10 rounded-lg">
                          Unavailable
                        </span>
                      ) : inCart ? (
                        <div className="flex items-center gap-2 bg-[#0B0B0D] border border-[#D4AF37]/50 rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, inCart.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#F5F2EB] hover:text-[#D4AF37]"
                            aria-label={`Remove one ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono tabular-nums text-sm font-semibold text-[#D4AF37]">
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, inCart.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#F5F2EB] hover:text-[#D4AF37]"
                            aria-label={`Add one more ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item, 1)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Bag</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
