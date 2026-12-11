import React, { useState } from 'react';
import { AlertTriangle, Plus, Trash2, Pencil, Star } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { GENERATED_IMAGES } from '../../data/seed';
import {
  DietaryType,
  InventoryRecord,
  MenuItemRecord,
  OfferRecord,
  OfferType,
} from '../../types/restaurant';

const SAMPLE_IMAGE_PRESETS = [
  { label: 'No Image (Styled Culinary Card)', value: '' },
  { label: 'Smoked Butter Chicken & Naan', value: GENERATED_IMAGES.butterChicken },
  { label: 'Charcoal Lamb Chops & Paneer', value: GENERATED_IMAGES.truffleTandoori },
  { label: 'Truffle Wild Mushroom Risotto', value: GENERATED_IMAGES.continentalRisotto },
  { label: 'Smoked Craft Cocktail', value: GENERATED_IMAGES.signatureCocktail },
  { label: 'Dark Chocolate & Saffron Tart', value: GENERATED_IMAGES.saffronTart },
];

export const AdminMenuView: React.FC = () => {
  const { db, saveMenuItem, deleteMenuItem, saveCategory } = useRestaurant();
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Starters');
  const [priceInr, setPriceInr] = useState(495);
  const [dietary, setDietary] = useState<DietaryType>('Veg');
  const [imageUrl, setImageUrl] = useState(GENERATED_IMAGES.truffleTandoori);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isBestseller, setIsBestseller] = useState(false);
  const [prepTimeMins, setPrepTimeMins] = useState(18);

  const [newCategoryName, setNewCategoryName] = useState('');

  if (!db) return null;

  const resetForm = () => {
    setEditingId(undefined);
    setName('');
    setDescription('');
    setCategory(db.categories[0]?.name || 'Starters');
    setPriceInr(495);
    setDietary('Veg');
    setImageUrl(GENERATED_IMAGES.truffleTandoori);
    setIsAvailable(true);
    setIsBestseller(false);
    setPrepTimeMins(18);
  };

  const handleEdit = (item: MenuItemRecord) => {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description);
    setCategory(item.category);
    setPriceInr(item.priceInr);
    setDietary(item.dietary);
    setImageUrl(item.imageUrl);
    setIsAvailable(item.isAvailable);
    setIsBestseller(item.isBestseller);
    setPrepTimeMins(item.prepTimeMins);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveMenuItem({
      id: editingId,
      name,
      description,
      category,
      priceInr: Number(priceInr),
      dietary,
      imageUrl,
      isAvailable,
      isBestseller,
      prepTimeMins: Number(prepTimeMins),
    });
    if (res.ok) resetForm();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    await saveCategory({
      name: newCategoryName.trim(),
      description: 'Custom menu section',
      displayOrder: db.categories.length + 1,
      isActive: true,
    });
    setNewCategoryName('');
  };

  return (
    <div className="space-y-8">
      {/* Add / Edit Item Form */}
      <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
            {editingId ? 'Edit Menu Item' : 'Add New Menu Item'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#9E998E] hover:text-[#F5F2EB]">
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#9E998E] mb-1">Dish / Beverage Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Truffle Butter Naan Platter"
                className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9E998E] mb-1">Price (INR ₹)</label>
              <input
                type="number"
                min={1}
                required
                value={priceInr}
                onChange={(e) => setPriceInr(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#9E998E] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
              >
                {db.categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9E998E] mb-1">Dietary Classification</label>
              <select
                value={dietary}
                onChange={(e) => setDietary(e.target.value as DietaryType)}
                className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
              >
                <option value="Veg">Veg</option>
                <option value="Non-Veg">Non-Veg</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9E998E] mb-1">Prep Time (mins)</label>
              <input
                type="number"
                min={1}
                value={prepTimeMins}
                onChange={(e) => setPrepTimeMins(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9E998E] mb-1">Photography Asset</label>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
              >
                {SAMPLE_IMAGE_PRESETS.map((p) => (
                  <option key={p.label} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Description</label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ingredients, cooking method, and tasting notes..."
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6 text-sm">
              <label className="inline-flex items-center gap-2 text-[#F5F2EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="accent-[#D4AF37]"
                />
                <span>Available for Order</span>
              </label>
              <label className="inline-flex items-center gap-2 text-[#F5F2EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                  className="accent-[#D4AF37]"
                />
                <span>Mark as Bestseller</span>
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg hover:bg-[#E5C76B]"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Update Menu Item' : 'Add Menu Item'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Quick Add Category */}
      <div className="p-5 rounded-xl bg-[#141418] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#F5F2EB]">
            Menu Categories ({db.categories.length})
          </h3>
          <p className="text-xs text-[#9E998E]">
            {db.categories.map((c) => c.name).join(' · ')}
          </p>
        </div>
        <form onSubmit={handleAddCategory} className="flex items-center gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New category..."
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-xs text-[#F5F2EB]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-medium rounded-lg hover:bg-[#D4AF37]/10 whitespace-nowrap"
          >
            Add Category
          </button>
        </form>
      </div>

      {/* Menu Table */}
      <div className="p-6 rounded-xl bg-[#141418] border border-white/10 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-[#9E998E]">
              <th className="pb-3 font-medium">Item</th>
              <th className="pb-3 font-medium">Category</th>
              <th className="pb-3 font-medium">Type</th>
              <th className="pb-3 font-medium text-right">Price</th>
              <th className="pb-3 font-medium text-center">Status</th>
              <th className="pb-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {db.menuItems.map((item) => (
              <tr key={item.id} className="h-12">
                <td className="py-2.5 pr-4">
                  <p className="font-medium text-[#F5F2EB]">
                    {item.name} {item.isBestseller ? '★' : ''}
                  </p>
                </td>
                <td className="py-2.5 pr-4 text-xs text-[#9E998E]">{item.category}</td>
                <td className="py-2.5 pr-4 text-xs text-[#9E998E]">{item.dietary}</td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#D4AF37]">
                  ₹{item.priceInr.toLocaleString('en-IN')}
                </td>
                <td className="py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => saveMenuItem({ ...item, isAvailable: !item.isAvailable })}
                    className={`text-xs font-medium ${
                      item.isAvailable ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {item.isAvailable ? 'Available' : 'Sold Out'}
                  </button>
                </td>
                <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="text-xs text-[#D4AF37] hover:underline inline-flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMenuItem(item.id)}
                    className="text-xs text-red-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminOffersView: React.FC = () => {
  const { db, saveOffer, deleteOffer } = useRestaurant();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<OfferType>('Weekly Offer');
  const [discountMode, setDiscountMode] = useState<'percent' | 'flat'>('percent');
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderInr, setMinOrderInr] = useState(1000);
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [description, setDescription] = useState('');

  if (!db) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveOffer({
      title,
      code,
      type,
      description,
      discountPercent: discountMode === 'percent' ? Number(discountValue) : undefined,
      flatDiscountInr: discountMode === 'flat' ? Number(discountValue) : undefined,
      minOrderInr: Number(minOrderInr),
      expiryDate,
      isEnabled: true,
    });
    if (res.ok) {
      setTitle('');
      setCode('');
      setDescription('');
    }
  };

  return (
    <div className="space-y-8">
      <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
          Create Promotional Campaign
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Campaign Title"
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. DIWALI20)"
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as OfferType)}
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            >
              <option value="Weekly Offer">Weekly Offer</option>
              <option value="Festival Promotion">Festival Promotion</option>
              <option value="Discount Campaign">Discount Campaign</option>
              <option value="Member Exclusive">Member Exclusive</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <select
              value={discountMode}
              onChange={(e) => setDiscountMode(e.target.value as 'percent' | 'flat')}
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            >
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat Amount (₹)</option>
            </select>
            <input
              type="number"
              min={1}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              placeholder="Discount value"
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
            />
            <input
              type="number"
              min={0}
              required
              value={minOrderInr}
              onChange={(e) => setMinOrderInr(Number(e.target.value))}
              placeholder="Min order ₹"
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
            />
            <input
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Offer description shown on Home & Offers page..."
              className="flex-1 px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg hover:bg-[#E5C76B] whitespace-nowrap"
            >
              Launch Offer
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {db.offers.map((offer: OfferRecord) => (
          <div
            key={offer.id}
            className="p-5 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-[#D4AF37]">{offer.code}</span>
                <span className="text-[#9E998E]">
                  {offer.type} · Exp {offer.expiryDate}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-[#F5F2EB] mt-1.5">
                {offer.title}
              </h3>
              <p className="text-xs text-[#9E998E] mt-1">{offer.description}</p>
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => saveOffer({ ...offer, isEnabled: !offer.isEnabled })}
                className={`font-medium ${offer.isEnabled ? 'text-emerald-400' : 'text-[#9E998E]'}`}
              >
                {offer.isEnabled ? 'Enabled (Visible to Guests)' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() => deleteOffer(offer.id)}
                className="text-red-400 hover:underline"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminInventoryView: React.FC = () => {
  const { db, saveInventoryItem, adjustInventoryQty, deleteInventoryItem } = useRestaurant();
  const [ingredientName, setIngredientName] = useState('');
  const [category, setCategory] = useState<InventoryRecord['category']>('Proteins');
  const [quantity, setQuantity] = useState(10);
  const [unit, setUnit] = useState<InventoryRecord['unit']>('kg');
  const [minStockLevel, setMinStockLevel] = useState(5);
  const [supplier, setSupplier] = useState('');

  if (!db) return null;

  const lowStockItems = db.inventory.filter((i) => i.quantity <= i.minStockLevel);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveInventoryItem({
      ingredientName,
      category,
      quantity: Number(quantity),
      unit,
      minStockLevel: Number(minStockLevel),
      supplier: supplier || 'Approved Vendor',
    });
    if (res.ok) {
      setIngredientName('');
      setSupplier('');
    }
  };

  return (
    <div className="space-y-6">
      {lowStockItems.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-500/40 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-amber-200">
              Low-Stock Alert: {lowStockItems.length} ingredient(s) at or below minimum threshold
            </p>
            <p className="text-xs text-amber-200/80 mt-0.5">
              {lowStockItems.map((i) => `${i.ingredientName} (${i.quantity} ${i.unit})`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
          Add Inventory Record
        </h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
          <input
            type="text"
            required
            value={ingredientName}
            onChange={(e) => setIngredientName(e.target.value)}
            placeholder="Ingredient name"
            className="sm:col-span-2 px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as InventoryRecord['category'])}
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          >
            <option value="Proteins">Proteins</option>
            <option value="Produce">Produce</option>
            <option value="Spices & Dry">Spices &amp; Dry</option>
            <option value="Dairy">Dairy</option>
            <option value="Bar & Spirits">Bar &amp; Spirits</option>
            <option value="Packaging">Packaging</option>
          </select>
          <input
            type="number"
            step="0.1"
            min={0}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            placeholder="Qty"
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
          />
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as InventoryRecord['unit'])}
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          >
            <option value="kg">kg</option>
            <option value="L">L</option>
            <option value="pcs">pcs</option>
            <option value="bottles">bottles</option>
            <option value="packs">packs</option>
          </select>
          <input
            type="number"
            step="0.1"
            min={0}
            value={minStockLevel}
            onChange={(e) => setMinStockLevel(Number(e.target.value))}
            placeholder="Min alert"
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
          />
          <input
            type="text"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            placeholder="Supplier name"
            className="sm:col-span-4 px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          />
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg hover:bg-[#E5C76B]"
          >
            Add Ingredient
          </button>
        </form>
      </div>

      <div className="p-6 rounded-xl bg-[#141418] border border-white/10 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-[#9E998E]">
              <th className="pb-3 font-medium">Ingredient</th>
              <th className="pb-3 font-medium">Category</th>
              <th className="pb-3 font-medium">Stock</th>
              <th className="pb-3 font-medium">Min Level</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 font-medium text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {db.inventory.map((item) => {
              const isLow = item.quantity <= item.minStockLevel;
              return (
                <tr key={item.id} className="h-12">
                  <td className="py-2.5 pr-4">
                    <p className="font-medium text-[#F5F2EB]">{item.ingredientName}</p>
                    <p className="text-[11px] text-[#9E998E]">{item.supplier}</p>
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-[#9E998E]">{item.category}</td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#F5F2EB]">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#9E998E]">
                    {item.minStockLevel} {item.unit}
                  </td>
                  <td className="py-2.5 pr-4 text-xs font-medium">
                    <span className={isLow ? 'text-amber-400' : 'text-emerald-400'}>
                      {isLow ? 'Low Stock' : 'Healthy'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => adjustInventoryQty(item.id, -1)}
                      className="px-2 py-1 rounded border border-white/15 text-xs hover:border-[#D4AF37]"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustInventoryQty(item.id, 1)}
                      className="px-2 py-1 rounded border border-white/15 text-xs hover:border-[#D4AF37]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteInventoryItem(item.id)}
                      className="text-xs text-red-400 hover:underline ml-2"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminReviewsView: React.FC = () => {
  const { db, adminUpdateReview, adminDeleteReview } = useRestaurant();
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  if (!db) return null;

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
        Customer Reviews &amp; Feedback ({db.reviews.length})
      </h2>
      {db.reviews.map((rev) => (
        <div key={rev.id} className="p-5 rounded-xl bg-[#141418] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[#F5F2EB]">{rev.customerName}</p>
              <p className="text-xs text-[#9E998E] font-mono tabular-nums">
                Overall {rev.overallRating}/5 · Food {rev.foodRating}/5 · Service {rev.serviceRating}/5
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => adminUpdateReview(rev.id, { isFeatured: !rev.isFeatured })}
                className={`inline-flex items-center gap-1 font-medium ${
                  rev.isFeatured ? 'text-[#D4AF37]' : 'text-[#9E998E]'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${rev.isFeatured ? 'fill-[#D4AF37]' : ''}`} />
                <span>{rev.isFeatured ? 'Featured on Home' : 'Feature on Home'}</span>
              </button>
              <button
                type="button"
                onClick={() => adminDeleteReview(rev.id)}
                className="text-red-400 hover:underline"
              >
                Delete
              </button>
            </div>
          </div>

          <p className="text-sm text-[#F5F2EB]/90">{rev.comment}</p>
          {rev.suggestion && (
            <p className="text-xs text-[#9E998E]">Guest Suggestion: {rev.suggestion}</p>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <input
              type="text"
              value={replyDrafts[rev.id] ?? rev.adminReply ?? ''}
              onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
              placeholder="Write official HARSH HIGHBAR reply..."
              className="flex-1 px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-xs text-[#F5F2EB]"
            />
            <button
              type="button"
              onClick={() =>
                adminUpdateReview(rev.id, {
                  adminReply: replyDrafts[rev.id] ?? rev.adminReply ?? '',
                })
              }
              className="px-4 py-2 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg hover:bg-[#E5C76B]"
            >
              Save Reply
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export const AdminSettingsView: React.FC = () => {
  const { db, updateRestaurantSettings, seedFirestoreSampleData } = useRestaurant();
  const s = db?.restaurantSettings;

  const [form, setForm] = useState({
    brandName: s?.brandName || 'HARSH HIGHBAR',
    tagline: s?.tagline || '',
    address: s?.address || '',
    googleMapsUrl: s?.googleMapsUrl || '',
    phone: s?.phone || '',
    email: s?.email || '',
    openingHours: s?.openingHours || '',
    instagramUrl: s?.instagramUrl || '',
    facebookUrl: s?.facebookUrl || '',
    whatsappNumber: s?.whatsappNumber || '',
    taxRatePercent: s?.taxRatePercent ?? 5,
    loyaltyEarnDivisorInr: s?.loyaltyEarnDivisorInr ?? 20,
  });

  if (!db) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateRestaurantSettings({
      ...form,
      taxRatePercent: Number(form.taxRatePercent),
      loyaltyEarnDivisorInr: Number(form.loyaltyEarnDivisorInr),
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-5"
      >
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
            Location, Contact &amp; Restaurant Settings
          </h2>
          <p className="text-xs text-[#9E998E] mt-1">
            Update venue details displayed on the Home Page and Footer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Brand Name</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#9E998E] mb-1">Restaurant Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Google Maps URL</label>
            <input
              type="url"
              value={form.googleMapsUrl}
              onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Opening &amp; Closing Hours</label>
            <input
              type="text"
              value={form.openingHours}
              onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Contact Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Instagram URL</label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">Facebook URL</label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">WhatsApp Number (Digits Only)</label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9E998E] mb-1">GST Tax Rate (%)</label>
            <input
              type="number"
              min={0}
              max={28}
              value={form.taxRatePercent}
              onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => seedFirestoreSampleData(true)}
            className="px-4 py-2.5 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-medium rounded-lg hover:bg-[#D4AF37]/10"
          >
            Seed Sample Data to Firestore
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B]"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};
