import React, { useEffect, useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, CheckCircle2, ArrowRight } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { OrderRecord, OrderType, PaymentOption } from '../types/restaurant';
import { DishImage } from './DishImage';
import { AppRoute } from './Navbar';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose, onNavigate }) => {
  const {
    db,
    currentUser,
    cart,
    vouchers,
    updateCartQty,
    removeFromCart,
    placeOrder,
  } = useRestaurant();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('Dine-In');
  const [tableNumber, setTableNumber] = useState('T-01');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>('Pay at Restaurant');
  const [offerCode, setOfferCode] = useState('');
  const [selectedVoucherCode, setSelectedVoucherCode] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerPhone(currentUser.phone);
      setCustomerEmail(currentUser.email);
      if (currentUser.savedAddress) setDeliveryAddress(currentUser.savedAddress);
    }
  }, [currentUser]);

  useEffect(() => {
    if (orderType === 'Dine-In') {
      setPaymentMethod('Pay at Restaurant');
    } else {
      setPaymentMethod('Cash on Delivery');
    }
  }, [orderType]);

  if (!open) return null;

  const myUnusedVouchers = currentUser
    ? vouchers.filter((v) => v.userId === currentUser.id && !v.used)
    : [];

  const subtotal = cart.reduce((sum, c) => sum + c.menuItem.priceInr * c.quantity, 0);

  // Preview eligible discounts
  const today = new Date().toISOString().split('T')[0];
  const matchedOffer =
    offerCode.trim() && db
      ? db.offers.find(
          (o) =>
            o.code.toUpperCase() === offerCode.trim().toUpperCase() &&
            o.isEnabled &&
            o.expiryDate >= today &&
            subtotal >= o.minOrderInr
        )
      : undefined;

  const matchedVoucher = selectedVoucherCode
    ? myUnusedVouchers.find((v) => v.code === selectedVoucherCode && subtotal >= v.minOrderInr)
    : undefined;

  let discountPreview = 0;
  if (matchedOffer) {
    discountPreview += matchedOffer.discountPercent
      ? Math.round((subtotal * matchedOffer.discountPercent) / 100)
      : matchedOffer.flatDiscountInr || 0;
  }
  if (matchedVoucher) {
    discountPreview += matchedVoucher.discountInr;
  }
  discountPreview = Math.min(discountPreview, subtotal);

  const taxRate = db?.restaurantSettings.taxRatePercent ?? 5;
  const taxable = Math.max(0, subtotal - discountPreview);
  const tax = Math.round((taxable * taxRate) / 100);
  const grandTotal = taxable + tax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!currentUser) {
      onClose();
      onNavigate('auth');
      return;
    }

    const res = await placeOrder({
      customerName,
      customerPhone,
      customerEmail,
      orderType,
      tableNumber: orderType === 'Dine-In' ? tableNumber : undefined,
      deliveryAddress: orderType === 'Takeaway' ? deliveryAddress : undefined,
      paymentMethod,
      offerCode: offerCode.trim() || undefined,
      voucherCode: selectedVoucherCode || undefined,
      notes,
    });

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not place order.');
      return;
    }

    if (res.data) {
      setConfirmedOrder(res.data);
      setOfferCode('');
      setSelectedVoucherCode('');
      setNotes('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-[#141418] border-l border-white/10 h-full flex flex-col">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              {confirmedOrder ? 'Order Submitted' : 'Your Dining Order'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="p-2 text-[#9E998E] hover:text-[#F5F2EB] rounded-lg border border-white/10"
            aria-label="Close order drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-[#1C1C22] border border-[#D4AF37]/40 space-y-3">
                <div className="flex items-center gap-2.5 text-[#D4AF37]">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-mono text-sm font-semibold">{confirmedOrder.orderNumber}</span>
                </div>
                <h3 className="font-display text-2xl text-[#F5F2EB]">
                  Order Received by Kitchen
                </h3>
                <p className="text-sm text-[#9E998E]">
                  Status: <strong className="text-[#F5F2EB]">{confirmedOrder.status}</strong> ·{' '}
                  {confirmedOrder.orderType}
                  {confirmedOrder.tableNumber ? ` (Table ${confirmedOrder.tableNumber})` : ''}
                </p>
                <p className="text-xs text-[#D4AF37]">
                  Payment Option: {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus}). Loyalty points will be credited once the order is marked Completed.
                </p>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
                {confirmedOrder.items.map((line) => (
                  <div key={line.menuItemId} className="flex justify-between text-[#F5F2EB]">
                    <span>
                      {line.quantity} × {line.name}
                    </span>
                    <span className="font-mono tabular-nums">
                      ₹{(line.priceInr * line.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                <div className="border-t border-white/10 pt-3 mt-3 flex justify-between font-semibold text-base text-[#D4AF37]">
                  <span>Total Payable</span>
                  <span className="font-mono tabular-nums">₹{confirmedOrder.totalInr.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    onClose();
                    onNavigate('account');
                  }}
                  className="flex-1 py-2.5 px-4 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
                >
                  Track in My Orders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    onClose();
                  }}
                  className="py-2.5 px-4 border border-white/15 text-[#F5F2EB] text-sm rounded-lg hover:border-white/30"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#D4AF37]/50 mb-4" />
              <h3 className="font-display text-xl text-[#F5F2EB]">Your order bag is empty</h3>
              <p className="text-sm text-[#9E998E] mt-2 max-w-xs">
                Explore HARSH HIGHBAR’s curated starters, tandoor classics, continental plates, and craft beverages.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('menu');
                }}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
              >
                <span>Browse Digital Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-6">
              {/* Line Items */}
              <div className="space-y-3">
                {cart.map(({ menuItem, quantity }) => (
                  <div
                    key={menuItem.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-[#1C1C22] border border-white/10"
                  >
                    <div className="w-16 h-14 rounded overflow-hidden shrink-0">
                      <DishImage src={menuItem.imageUrl} alt={menuItem.name} category={menuItem.category} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#F5F2EB] truncate">{menuItem.name}</p>
                      <p className="text-xs text-[#9E998E] font-mono tabular-nums mt-0.5">
                        ₹{menuItem.priceInr.toLocaleString('en-IN')} · {menuItem.dietary}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(menuItem.id, quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center rounded border border-white/15 text-[#F5F2EB] hover:border-[#D4AF37]"
                        aria-label={`Decrease ${menuItem.name} quantity`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono tabular-nums text-sm">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(menuItem.id, quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center rounded border border-white/15 text-[#F5F2EB] hover:border-[#D4AF37]"
                        aria-label={`Increase ${menuItem.name} quantity`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(menuItem.id)}
                        className="ml-1 p-1.5 text-[#9E998E] hover:text-red-400"
                        aria-label={`Remove ${menuItem.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Type & Payment */}
              <div className="space-y-4 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-2">Service Type</label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-[#0B0B0D] rounded-lg border border-white/10">
                    {(['Dine-In', 'Takeaway'] as OrderType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setOrderType(type)}
                        className={`py-2 text-sm font-medium rounded-md transition-colors ${
                          orderType === type
                            ? 'bg-[#D4AF37] text-[#0B0B0D]'
                            : 'text-[#9E998E] hover:text-[#F5F2EB]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {orderType === 'Dine-In' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Table Number</label>
                    <select
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {db?.tables
                        .filter((t) => t.isActive)
                        .map((t) => (
                          <option key={t.id} value={t.tableNumber}>
                            {t.tableNumber} · {t.zone} ({t.capacity} Guests)
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                      Pickup / Delivery Address (Optional for Takeaway)
                    </label>
                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Enter address for delivery or leave blank for counter pickup"
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Payment Option</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentOption)}
                    className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="Pay at Restaurant">Pay at Restaurant (Counter / Table Settlement)</option>
                    <option value="Cash on Delivery">Cash on Delivery</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Guest Name</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Promo Code</label>
                    <input
                      type="text"
                      value={offerCode}
                      onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                      placeholder="e.g. HIGHBAR10"
                      className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Loyalty Voucher</label>
                    <select
                      value={selectedVoucherCode}
                      onChange={(e) => setSelectedVoucherCode(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option value="">None applied</option>
                      {myUnusedVouchers.map((v) => (
                        <option key={v.id} value={v.code}>
                          {v.code} (-₹{v.discountInr}, min ₹{v.minOrderInr})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Kitchen Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Allergies, spice level, or plating notes"
                    className="w-full px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-sm text-red-200">
                  {errorMsg}
                </div>
              )}

              {/* Bill Summary */}
              <div className="p-4 rounded-lg bg-[#0B0B0D] border border-white/10 space-y-2 text-sm">
                <div className="flex justify-between text-[#9E998E]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-[#F5F2EB]">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {discountPreview > 0 && (
                  <div className="flex justify-between text-[#D4AF37]">
                    <span>Promotional / Loyalty Savings</span>
                    <span className="font-mono tabular-nums">-₹{discountPreview.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#9E998E]">
                  <span>GST ({taxRate}% — CGST {taxRate / 2}% + SGST {taxRate / 2}%)</span>
                  <span className="font-mono tabular-nums text-[#F5F2EB]">₹{tax.toLocaleString('en-IN')}</span>
                </div>
                <div className="border-t border-white/10 pt-2.5 flex justify-between text-base font-semibold text-[#F5F2EB]">
                  <span>Total Payable ({paymentMethod})</span>
                  <span className="font-mono tabular-nums text-[#D4AF37]">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </form>
          )}
        </div>

        {!confirmedOrder && cart.length > 0 && (
          <div className="px-6 py-4 border-t border-white/10 bg-[#0B0B0D]">
            {currentUser ? (
              <button
                type="submit"
                form="checkout-form"
                className="w-full py-3 px-6 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
              >
                Submit Order · ₹{grandTotal.toLocaleString('en-IN')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('auth');
                }}
                className="w-full py-3 px-6 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
              >
                Sign In to Complete Order
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
