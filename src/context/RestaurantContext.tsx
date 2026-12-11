import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedDatabase, LOYALTY_REWARDS } from '../data/seed';
import { generateId, hashPassword, validatePasswordStrength } from '../lib/crypto';
import {
  CartItem,
  CategoryRecord,
  DatabaseState,
  InventoryRecord,
  LoyaltyRewardCatalogItem,
  MenuItemRecord,
  OfferRecord,
  OrderItemLine,
  OrderRecord,
  OrderStatus,
  OrderType,
  PaymentOption,
  ReservationRecord,
  ReservationStatus,
  RestaurantSettingsRecord,
  ReviewRecord,
  TableRecord,
  UserRecord,
} from '../types/restaurant';

const DB_STORAGE_KEY = 'hhb_database_v1';
const SESSION_STORAGE_KEY = 'hhb_session_v1';
const CART_STORAGE_KEY = 'hhb_cart_v1';
const VOUCHER_STORAGE_KEY = 'hhb_vouchers_v1';

export interface RedeemedVoucher {
  id: string;
  code: string;
  userId: string;
  title: string;
  discountInr: number;
  minOrderInr: number;
  used: boolean;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface RestaurantContextValue {
  db: DatabaseState | null;
  isReady: boolean;
  currentUser: UserRecord | null;
  cart: CartItem[];
  vouchers: RedeemedVoucher[];
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Auth
  login: (email: string, password: string) => Promise<ActionResult<UserRecord>>;
  registerCustomer: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    referralCode?: string;
  }) => Promise<ActionResult<UserRecord>>;
  resetPassword: (email: string, newPassword: string) => Promise<ActionResult>;
  logout: () => void;
  updateProfile: (input: {
    name: string;
    phone: string;
    dietaryPreference: 'All' | 'Veg' | 'Non-Veg';
    savedAddress: string;
  }) => ActionResult;

  // Cart
  addToCart: (item: MenuItemRecord, delta?: number) => void;
  updateCartQty: (menuItemId: string, quantity: number) => void;
  removeFromCart: (menuItemId: string) => void;
  clearCart: () => void;

  // Orders
  placeOrder: (input: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    orderType: OrderType;
    tableNumber?: string;
    deliveryAddress?: string;
    paymentMethod: PaymentOption;
    offerCode?: string;
    voucherCode?: string;
    notes?: string;
  }) => ActionResult<OrderRecord>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus) => ActionResult;

  // Reservations
  getAvailableTablesForSlot: (date: string, timeSlot: string, guests: number, excludeReservationId?: string) => TableRecord[];
  createReservation: (input: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    date: string;
    timeSlot: string;
    guests: number;
    tableId: string;
    specialRequests?: string;
  }) => ActionResult<ReservationRecord>;
  updateReservation: (
    reservationId: string,
    updates: { status?: ReservationStatus; tableId?: string; date?: string; timeSlot?: string; guests?: number }
  ) => ActionResult;

  // Loyalty
  redeemLoyaltyReward: (reward: LoyaltyRewardCatalogItem) => ActionResult<RedeemedVoucher>;

  // Reviews
  submitReview: (input: {
    overallRating: number;
    foodRating: number;
    serviceRating: number;
    comment: string;
    suggestion?: string;
  }) => ActionResult<ReviewRecord>;
  updateOwnReview: (
    reviewId: string,
    input: { overallRating: number; foodRating: number; serviceRating: number; comment: string; suggestion?: string }
  ) => ActionResult;
  deleteOwnReview: (reviewId: string) => ActionResult;
  adminUpdateReview: (reviewId: string, updates: { isFeatured?: boolean; adminReply?: string }) => ActionResult;
  adminDeleteReview: (reviewId: string) => ActionResult;

  // Admin Menu & Categories
  saveMenuItem: (item: Omit<MenuItemRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => ActionResult<MenuItemRecord>;
  deleteMenuItem: (id: string) => ActionResult;
  saveCategory: (cat: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => ActionResult;

  // Admin Tables
  saveTable: (table: Omit<TableRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => ActionResult;

  // Admin Offers
  saveOffer: (offer: Omit<OfferRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => ActionResult;
  deleteOffer: (id: string) => ActionResult;

  // Admin Inventory
  saveInventoryItem: (item: Omit<InventoryRecord, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'> & { id?: string }) => ActionResult;
  adjustInventoryQty: (id: string, delta: number) => ActionResult;
  deleteInventoryItem: (id: string) => ActionResult;

  // Admin Settings
  updateRestaurantSettings: (settings: Partial<RestaurantSettingsRecord>) => ActionResult;
  resetDemoDatabase: () => Promise<void>;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState | null>(null);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [vouchers, setVouchers] = useState<RedeemedVoucher[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isReady, setIsReady] = useState(false);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initialize database from localStorage or seed
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const storedDb = localStorage.getItem(DB_STORAGE_KEY);
        if (storedDb) {
          const parsed = JSON.parse(storedDb) as DatabaseState;
          if (mounted) setDb(parsed);
        } else {
          const [adminHash, guestHash] = await Promise.all([
            hashPassword('HighbarAdmin#2026'),
            hashPassword('GuestPass#2026'),
          ]);
          const seeded = createSeedDatabase(adminHash, guestHash);
          localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
          if (mounted) setDb(seeded);
        }

        const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);
        if (storedSession && mounted) {
          setSessionUserId(storedSession);
        }

        const storedCart = localStorage.getItem(CART_STORAGE_KEY);
        if (storedCart && mounted) {
          setCart(JSON.parse(storedCart));
        }

        const storedVouchers = localStorage.getItem(VOUCHER_STORAGE_KEY);
        if (storedVouchers && mounted) {
          setVouchers(JSON.parse(storedVouchers));
        }
      } catch (err) {
        console.error('Failed to initialize restaurant store:', err);
      } finally {
        if (mounted) setIsReady(true);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const persistDb = useCallback((updater: (prev: DatabaseState) => DatabaseState) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      try {
        localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.error('Storage persist error:', e);
      }
      return next;
    });
  }, []);

  const persistCart = useCallback((updater: (prev: CartItem[]) => CartItem[]) => {
    setCart((prev) => {
      const next = updater(prev);
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const persistVouchers = useCallback((updater: (prev: RedeemedVoucher[]) => RedeemedVoucher[]) => {
    setVouchers((prev) => {
      const next = updater(prev);
      localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const currentUser = useMemo(() => {
    if (!db || !sessionUserId) return null;
    return db.users.find((u) => u.id === sessionUserId) ?? null;
  }, [db, sessionUserId]);

  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult<UserRecord>> => {
      if (!db) return { ok: false, error: 'System is still initializing.' };
      const normalized = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'No account found with that email address.' };
      }
      const hashed = await hashPassword(password);
      if (hashed !== user.passwordHash) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      localStorage.setItem(SESSION_STORAGE_KEY, user.id);
      setSessionUserId(user.id);
      notify('success', `Welcome back, ${user.name}.`);
      return { ok: true, data: user };
    },
    [db, notify]
  );

  const registerCustomer = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      password: string;
      referralCode?: string;
    }): Promise<ActionResult<UserRecord>> => {
      if (!db) return { ok: false, error: 'System is still initializing.' };
      const name = input.name.trim();
      const email = input.email.trim().toLowerCase();
      const phone = input.phone.trim();

      if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (phone.length < 7) {
        return { ok: false, error: 'Please enter a valid contact phone number.' };
      }
      const pwdErr = validatePasswordStrength(input.password);
      if (pwdErr) return { ok: false, error: pwdErr };

      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const passwordHash = await hashPassword(input.password);
      const now = new Date().toISOString();
      const newUserId = generateId('usr');
      const refCodeInput = input.referralCode?.trim().toUpperCase();
      const referrer = refCodeInput
        ? db.users.find((u) => u.referralCode.toUpperCase() === refCodeInput && u.role === 'CUSTOMER')
        : undefined;

      const welcomePoints = referrer ? 75 : 25;
      const cleanPrefix = name.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'GUEST';
      const userRefCode = `${cleanPrefix}-${Math.floor(100 + Math.random() * 899)}`;

      // Strictly enforce role: 'CUSTOMER' — never allow admin privilege via registration
      const newUser: UserRecord = {
        id: newUserId,
        name,
        email,
        phone,
        passwordHash,
        role: 'CUSTOMER',
        loyaltyPoints: welcomePoints,
        lifetimePoints: welcomePoints,
        referralCode: userRefCode,
        referredBy: referrer?.id,
        dietaryPreference: 'All',
        createdAt: now,
        updatedAt: now,
      };

      persistDb((prev) => {
        const nextUsers = prev.users.map((u) =>
          referrer && u.id === referrer.id
            ? {
                ...u,
                loyaltyPoints: u.loyaltyPoints + 100,
                lifetimePoints: u.lifetimePoints + 100,
                updatedAt: now,
              }
            : u
        );
        nextUsers.push(newUser);

        const nextTx = [...prev.loyaltyTransactions];
        nextTx.unshift({
          id: generateId('loy'),
          userId: newUserId,
          type: referrer ? 'Referral Bonus' : 'Adjustment',
          points: welcomePoints,
          description: referrer
            ? `Welcome bonus via referral ${referrer.referralCode}`
            : 'HARSH HIGHBAR Welcome Privilege',
          createdAt: now,
        });

        if (referrer) {
          nextTx.unshift({
            id: generateId('loy'),
            userId: referrer.id,
            type: 'Referral Bonus',
            points: 100,
            description: `Referral reward for inviting ${name}`,
            createdAt: now,
          });
        }

        return { ...prev, users: nextUsers, loyaltyTransactions: nextTx };
      });

      localStorage.setItem(SESSION_STORAGE_KEY, newUser.id);
      setSessionUserId(newUser.id);
      notify('success', `Account created. Welcome to HARSH HIGHBAR, ${name}!`);
      return { ok: true, data: newUser };
    },
    [db, notify, persistDb]
  );

  const resetPassword = useCallback(
    async (email: string, newPassword: string): Promise<ActionResult> => {
      if (!db) return { ok: false, error: 'System is still initializing.' };
      const normalized = email.trim().toLowerCase();
      const target = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!target) {
        return { ok: false, error: 'No registered account matches that email address.' };
      }
      const pwdErr = validatePasswordStrength(newPassword);
      if (pwdErr) return { ok: false, error: pwdErr };

      const passwordHash = await hashPassword(newPassword);
      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === target.id ? { ...u, passwordHash, updatedAt: now } : u)),
      }));
      notify('success', 'Password updated successfully. You may now sign in.');
      return { ok: true };
    },
    [db, notify, persistDb]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setSessionUserId(null);
    notify('info', 'Signed out of HARSH HIGHBAR.');
  }, [notify]);

  const updateProfile = useCallback(
    (input: {
      name: string;
      phone: string;
      dietaryPreference: 'All' | 'Veg' | 'Non-Veg';
      savedAddress: string;
    }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      if (input.name.trim().length < 2) return { ok: false, error: 'Name is too short.' };
      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                name: input.name.trim(),
                phone: input.phone.trim(),
                dietaryPreference: input.dietaryPreference,
                savedAddress: input.savedAddress.trim(),
                updatedAt: now,
              }
            : u
        ),
      }));
      notify('success', 'Profile details saved.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  // Cart
  const addToCart = useCallback(
    (item: MenuItemRecord, delta = 1) => {
      if (!item.isAvailable) {
        notify('error', `${item.name} is currently unavailable.`);
        return;
      }
      persistCart((prev) => {
        const existing = prev.find((c) => c.menuItem.id === item.id);
        if (existing) {
          const nextQty = existing.quantity + delta;
          if (nextQty <= 0) return prev.filter((c) => c.menuItem.id !== item.id);
          return prev.map((c) => (c.menuItem.id === item.id ? { ...c, quantity: nextQty } : c));
        }
        if (delta <= 0) return prev;
        return [...prev, { menuItem: item, quantity: delta }];
      });
      if (delta > 0) {
        notify('success', `Added ${item.name} to your order.`);
      }
    },
    [notify, persistCart]
  );

  const updateCartQty = useCallback(
    (menuItemId: string, quantity: number) => {
      persistCart((prev) => {
        if (quantity <= 0) return prev.filter((c) => c.menuItem.id !== menuItemId);
        return prev.map((c) => (c.menuItem.id === menuItemId ? { ...c, quantity } : c));
      });
    },
    [persistCart]
  );

  const removeFromCart = useCallback(
    (menuItemId: string) => {
      persistCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart(() => []);
  }, [persistCart]);

  // Orders
  const placeOrder = useCallback(
    (input: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      orderType: OrderType;
      tableNumber?: string;
      deliveryAddress?: string;
      paymentMethod: PaymentOption;
      offerCode?: string;
      voucherCode?: string;
      notes?: string;
    }): ActionResult<OrderRecord> => {
      if (!db) return { ok: false, error: 'Database unavailable.' };
      if (!currentUser) return { ok: false, error: 'Please sign in to place an order.' };
      if (cart.length === 0) return { ok: false, error: 'Your cart is empty.' };
      if (!input.customerName.trim() || !input.customerPhone.trim()) {
        return { ok: false, error: 'Customer name and phone number are required.' };
      }
      if (input.orderType === 'Dine-In' && !input.tableNumber?.trim()) {
        return { ok: false, error: 'Please select a dining table for Dine-In orders.' };
      }

      const items: OrderItemLine[] = cart.map((c) => ({
        menuItemId: c.menuItem.id,
        name: c.menuItem.name,
        category: c.menuItem.category,
        priceInr: c.menuItem.priceInr,
        quantity: c.quantity,
        dietary: c.menuItem.dietary,
      }));

      const subtotalInr = items.reduce((sum, i) => sum + i.priceInr * i.quantity, 0);
      let discountInr = 0;
      let appliedOfferCode: string | undefined;

      // Validate offer code if provided
      if (input.offerCode?.trim()) {
        const code = input.offerCode.trim().toUpperCase();
        const today = new Date().toISOString().split('T')[0];
        const offer = db.offers.find(
          (o) => o.code.toUpperCase() === code && o.isEnabled && o.expiryDate >= today
        );
        if (!offer) {
          return { ok: false, error: 'Offer code is invalid or expired.' };
        }
        if (subtotalInr < offer.minOrderInr) {
          return { ok: false, error: `Offer ${code} requires a minimum subtotal of ₹${offer.minOrderInr}.` };
        }
        appliedOfferCode = offer.code;
        if (offer.discountPercent) {
          discountInr += Math.round((subtotalInr * offer.discountPercent) / 100);
        } else if (offer.flatDiscountInr) {
          discountInr += offer.flatDiscountInr;
        }
      }

      // Validate redeemed loyalty voucher if provided
      let matchedVoucher: RedeemedVoucher | undefined;
      if (input.voucherCode?.trim()) {
        const vCode = input.voucherCode.trim().toUpperCase();
        matchedVoucher = vouchers.find(
          (v) => v.code.toUpperCase() === vCode && v.userId === currentUser.id && !v.used
        );
        if (!matchedVoucher) {
          return { ok: false, error: 'Loyalty voucher is invalid or already redeemed.' };
        }
        if (subtotalInr < matchedVoucher.minOrderInr) {
          return {
            ok: false,
            error: `Voucher ${vCode} requires a minimum order of ₹${matchedVoucher.minOrderInr}.`,
          };
        }
        discountInr += matchedVoucher.discountInr;
        appliedOfferCode = appliedOfferCode
          ? `${appliedOfferCode} + ${matchedVoucher.code}`
          : matchedVoucher.code;
      }

      discountInr = Math.min(discountInr, subtotalInr);
      const taxableAmount = Math.max(0, subtotalInr - discountInr);
      const taxInr = Math.round((taxableAmount * db.restaurantSettings.taxRatePercent) / 100);
      const totalInr = taxableAmount + taxInr;

      const now = new Date().toISOString();
      const seqNum = 1043 + db.orders.length;
      const newOrder: OrderRecord = {
        id: generateId('ord'),
        orderNumber: `HHB-2026-${seqNum}`,
        userId: currentUser.id,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail.trim() || currentUser.email,
        orderType: input.orderType,
        tableNumber: input.orderType === 'Dine-In' ? input.tableNumber : undefined,
        deliveryAddress: input.orderType === 'Takeaway' ? input.deliveryAddress?.trim() : undefined,
        paymentMethod: input.paymentMethod,
        paymentStatus:
          input.paymentMethod === 'Cash on Delivery' ? 'Pay on Delivery' : 'Pending Payment at Venue',
        items,
        subtotalInr,
        taxInr,
        discountInr,
        loyaltyPointsRedeemed: 0,
        appliedOfferCode,
        totalInr,
        status: 'Order Received',
        loyaltyCredited: false, // Points ONLY credited upon Admin marking order Completed
        notes: input.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };

      persistDb((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
      }));

      if (matchedVoucher) {
        persistVouchers((prev) =>
          prev.map((v) => (v.id === matchedVoucher!.id ? { ...v, used: true } : v))
        );
      }

      clearCart();
      notify('success', `Order ${newOrder.orderNumber} submitted! Payment due upon ${input.paymentMethod === 'Cash on Delivery' ? 'delivery' : 'dining'}.`);
      return { ok: true, data: newOrder };
    },
    [cart, clearCart, currentUser, db, notify, persistDb, persistVouchers, vouchers]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus): ActionResult => {
      if (!db || currentUser?.role !== 'ADMIN') {
        return { ok: false, error: 'Administrator permission required.' };
      }
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };

      const now = new Date().toISOString();
      const shouldCreditLoyalty = nextStatus === 'Completed' && !order.loyaltyCredited;
      const earnedPoints = shouldCreditLoyalty
        ? Math.max(0, Math.floor(order.totalInr / db.restaurantSettings.loyaltyEarnDivisorInr))
        : 0;

      persistDb((prev) => {
        const nextOrders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                loyaltyCredited: o.loyaltyCredited || shouldCreditLoyalty,
                paymentStatus: nextStatus === 'Completed' ? ('Settled at Venue' as const) : o.paymentStatus,
                updatedAt: now,
              }
            : o
        );

        let nextUsers = prev.users;
        const nextTx = [...prev.loyaltyTransactions];

        if (shouldCreditLoyalty && earnedPoints > 0) {
          nextUsers = prev.users.map((u) =>
            u.id === order.userId
              ? {
                  ...u,
                  loyaltyPoints: u.loyaltyPoints + earnedPoints,
                  lifetimePoints: u.lifetimePoints + earnedPoints,
                  updatedAt: now,
                }
              : u
          );
          nextTx.unshift({
            id: generateId('loy'),
            userId: order.userId,
            type: 'Earned',
            points: earnedPoints,
            description: `Points credited on completed order ${order.orderNumber}`,
            relatedOrderId: order.id,
            createdAt: now,
          });
        }

        return {
          ...prev,
          orders: nextOrders,
          users: nextUsers,
          loyaltyTransactions: nextTx,
        };
      });

      notify(
        'success',
        shouldCreditLoyalty && earnedPoints > 0
          ? `Order ${order.orderNumber} completed. ${earnedPoints} loyalty points credited to customer.`
          : `Order ${order.orderNumber} marked as ${nextStatus}.`
      );
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  // Reservations with Double-Booking Prevention
  const getAvailableTablesForSlot = useCallback(
    (date: string, timeSlot: string, guests: number, excludeReservationId?: string): TableRecord[] => {
      if (!db || !date || !timeSlot) return [];
      const bookedTableIds = new Set(
        db.reservations
          .filter(
            (r) =>
              r.id !== excludeReservationId &&
              r.date === date &&
              r.timeSlot === timeSlot &&
              (r.status === 'Pending' || r.status === 'Confirmed')
          )
          .map((r) => r.tableId)
      );

      return db.tables.filter(
        (t) => t.isActive && t.capacity >= guests && !bookedTableIds.has(t.id)
      );
    },
    [db]
  );

  const createReservation = useCallback(
    (input: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      date: string;
      timeSlot: string;
      guests: number;
      tableId: string;
      specialRequests?: string;
    }): ActionResult<ReservationRecord> => {
      if (!db) return { ok: false, error: 'System unavailable.' };
      if (!currentUser) return { ok: false, error: 'Please sign in to reserve a table.' };

      const today = new Date().toISOString().split('T')[0];
      if (!input.date || input.date < today) {
        return { ok: false, error: 'Please select today or a future date.' };
      }
      if (!input.timeSlot) return { ok: false, error: 'Please select a seating time slot.' };
      if (input.guests < 1 || input.guests > 12) {
        return { ok: false, error: 'Guest count must be between 1 and 12.' };
      }

      const table = db.tables.find((t) => t.id === input.tableId && t.isActive);
      if (!table) return { ok: false, error: 'Selected table is not available.' };
      if (table.capacity < input.guests) {
        return { ok: false, error: `Table ${table.tableNumber} accommodates up to ${table.capacity} guests.` };
      }

      // Strict double-booking check
      const conflict = db.reservations.find(
        (r) =>
          r.date === input.date &&
          r.timeSlot === input.timeSlot &&
          r.tableId === input.tableId &&
          (r.status === 'Pending' || r.status === 'Confirmed')
      );
      if (conflict) {
        return {
          ok: false,
          error: `Table ${table.tableNumber} is already booked on ${input.date} at ${input.timeSlot}. Please pick another table or time.`,
        };
      }

      const now = new Date().toISOString();
      const newRes: ReservationRecord = {
        id: generateId('res'),
        reservationCode: `RES-${Math.floor(1000 + Math.random() * 8999)}`,
        userId: currentUser.id,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail.trim() || currentUser.email,
        date: input.date,
        timeSlot: input.timeSlot,
        guests: input.guests,
        tableId: table.id,
        tableNumber: table.tableNumber,
        specialRequests: input.specialRequests?.trim() || undefined,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
      };

      persistDb((prev) => ({
        ...prev,
        reservations: [newRes, ...prev.reservations],
      }));
      notify('success', `Reservation ${newRes.reservationCode} requested for Table ${table.tableNumber}.`);
      return { ok: true, data: newRes };
    },
    [currentUser, db, notify, persistDb]
  );

  const updateReservation = useCallback(
    (
      reservationId: string,
      updates: { status?: ReservationStatus; tableId?: string; date?: string; timeSlot?: string; guests?: number }
    ): ActionResult => {
      if (!db || !currentUser) return { ok: false, error: 'Authentication required.' };
      const existing = db.reservations.find((r) => r.id === reservationId);
      if (!existing) return { ok: false, error: 'Reservation not found.' };

      const isAdmin = currentUser.role === 'ADMIN';
      if (!isAdmin) {
        if (existing.userId !== currentUser.id || updates.status !== 'Cancelled') {
          return { ok: false, error: 'You may only cancel your own reservations.' };
        }
      }

      const nextDate = updates.date ?? existing.date;
      const nextSlot = updates.timeSlot ?? existing.timeSlot;
      const nextTableId = updates.tableId ?? existing.tableId;
      const nextStatus = updates.status ?? existing.status;

      const targetTable = db.tables.find((t) => t.id === nextTableId);
      if (!targetTable) return { ok: false, error: 'Selected table does not exist.' };

      if (nextStatus === 'Pending' || nextStatus === 'Confirmed') {
        const conflict = db.reservations.find(
          (r) =>
            r.id !== reservationId &&
            r.date === nextDate &&
            r.timeSlot === nextSlot &&
            r.tableId === nextTableId &&
            (r.status === 'Pending' || r.status === 'Confirmed')
        );
        if (conflict) {
          return {
            ok: false,
            error: `Double-booking blocked: Table ${targetTable.tableNumber} is already reserved for ${nextDate} at ${nextSlot}.`,
          };
        }
      }

      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === reservationId
            ? {
                ...r,
                date: nextDate,
                timeSlot: nextSlot,
                guests: updates.guests ?? r.guests,
                tableId: targetTable.id,
                tableNumber: targetTable.tableNumber,
                status: nextStatus,
                updatedAt: now,
              }
            : r
        ),
      }));

      notify('success', `Reservation ${existing.reservationCode} updated (${nextStatus}).`);
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  // Loyalty Redemption
  const redeemLoyaltyReward = useCallback(
    (reward: LoyaltyRewardCatalogItem): ActionResult<RedeemedVoucher> => {
      if (!db || !currentUser) return { ok: false, error: 'Sign in required.' };
      const catalogMatch = LOYALTY_REWARDS.find((r) => r.id === reward.id);
      if (!catalogMatch) return { ok: false, error: 'Invalid reward selection.' };
      if (currentUser.loyaltyPoints < catalogMatch.pointsCost) {
        return {
          ok: false,
          error: `Insufficient balance. You need ${catalogMatch.pointsCost} points (currently ${currentUser.loyaltyPoints}).`,
        };
      }

      const now = new Date().toISOString();
      const voucher: RedeemedVoucher = {
        id: generateId('vch'),
        code: `HHB-RWD-${Math.floor(1000 + Math.random() * 8999)}`,
        userId: currentUser.id,
        title: catalogMatch.title,
        discountInr: catalogMatch.discountInr,
        minOrderInr: catalogMatch.minOrderInr,
        used: false,
        createdAt: now,
      };

      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? { ...u, loyaltyPoints: u.loyaltyPoints - catalogMatch.pointsCost, updatedAt: now }
            : u
        ),
        loyaltyTransactions: [
          {
            id: generateId('loy'),
            userId: currentUser.id,
            type: 'Redeemed',
            points: -catalogMatch.pointsCost,
            description: `Redeemed "${catalogMatch.title}" (${voucher.code})`,
            rewardId: catalogMatch.id,
            createdAt: now,
          },
          ...prev.loyaltyTransactions,
        ],
      }));

      persistVouchers((prev) => [voucher, ...prev]);
      notify('success', `Redeemed! Voucher code ${voucher.code} is ready for checkout.`);
      return { ok: true, data: voucher };
    },
    [currentUser, db, notify, persistDb, persistVouchers]
  );

  // Reviews (strict ownership)
  const submitReview = useCallback(
    (input: {
      overallRating: number;
      foodRating: number;
      serviceRating: number;
      comment: string;
      suggestion?: string;
    }): ActionResult<ReviewRecord> => {
      if (!currentUser) return { ok: false, error: 'Please sign in to submit feedback.' };
      if (input.comment.trim().length < 8) {
        return { ok: false, error: 'Please share at least a brief sentence about your experience.' };
      }

      const now = new Date().toISOString();
      const review: ReviewRecord = {
        id: generateId('rev'),
        userId: currentUser.id,
        customerName: currentUser.name,
        overallRating: Math.min(5, Math.max(1, input.overallRating)),
        foodRating: Math.min(5, Math.max(1, input.foodRating)),
        serviceRating: Math.min(5, Math.max(1, input.serviceRating)),
        comment: input.comment.trim(),
        suggestion: input.suggestion?.trim() || undefined,
        isFeatured: false,
        createdAt: now,
        updatedAt: now,
      };

      persistDb((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
      }));
      notify('success', 'Thank you for sharing your dining feedback.');
      return { ok: true, data: review };
    },
    [currentUser, notify, persistDb]
  );

  const updateOwnReview = useCallback(
    (
      reviewId: string,
      input: { overallRating: number; foodRating: number; serviceRating: number; comment: string; suggestion?: string }
    ): ActionResult => {
      if (!db || !currentUser) return { ok: false, error: 'Sign in required.' };
      const target = db.reviews.find((r) => r.id === reviewId);
      if (!target) return { ok: false, error: 'Review not found.' };
      if (target.userId !== currentUser.id) {
        return { ok: false, error: 'Permission denied: You cannot modify another customer’s review.' };
      }
      if (input.comment.trim().length < 8) {
        return { ok: false, error: 'Review comment must be at least 8 characters.' };
      }
      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                overallRating: input.overallRating,
                foodRating: input.foodRating,
                serviceRating: input.serviceRating,
                comment: input.comment.trim(),
                suggestion: input.suggestion?.trim() || undefined,
                updatedAt: now,
              }
            : r
        ),
      }));
      notify('success', 'Your review has been updated.');
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  const deleteOwnReview = useCallback(
    (reviewId: string): ActionResult => {
      if (!db || !currentUser) return { ok: false, error: 'Sign in required.' };
      const target = db.reviews.find((r) => r.id === reviewId);
      if (!target) return { ok: false, error: 'Review not found.' };
      if (target.userId !== currentUser.id) {
        return { ok: false, error: 'Permission denied: You cannot delete another customer’s review.' };
      }
      persistDb((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== reviewId),
      }));
      notify('info', 'Your review was removed.');
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  const adminUpdateReview = useCallback(
    (reviewId: string, updates: { isFeatured?: boolean; adminReply?: string }): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                isFeatured: updates.isFeatured ?? r.isFeatured,
                adminReply: updates.adminReply !== undefined ? updates.adminReply.trim() : r.adminReply,
                updatedAt: now,
              }
            : r
        ),
      }));
      notify('success', 'Review feedback response updated.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  const adminDeleteReview = useCallback(
    (reviewId: string): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      persistDb((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== reviewId),
      }));
      notify('info', 'Review deleted by administrator.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  // Admin Menu & Categories
  const saveMenuItem = useCallback(
    (item: Omit<MenuItemRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): ActionResult<MenuItemRecord> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      if (!item.name.trim() || item.priceInr <= 0) {
        return { ok: false, error: 'Item name and positive INR price are required.' };
      }
      const now = new Date().toISOString();
      const saved: MenuItemRecord = {
        ...item,
        id: item.id || generateId('menu'),
        name: item.name.trim(),
        description: item.description.trim(),
        createdAt: item.id ? db?.menuItems.find((m) => m.id === item.id)?.createdAt || now : now,
        updatedAt: now,
      };
      persistDb((prev) => {
        const exists = prev.menuItems.some((m) => m.id === saved.id);
        return {
          ...prev,
          menuItems: exists
            ? prev.menuItems.map((m) => (m.id === saved.id ? saved : m))
            : [saved, ...prev.menuItems],
        };
      });
      notify('success', `${saved.name} saved to digital menu.`);
      return { ok: true, data: saved };
    },
    [currentUser, db, notify, persistDb]
  );

  const deleteMenuItem = useCallback(
    (id: string): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      persistDb((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((m) => m.id !== id),
      }));
      notify('info', 'Menu item deleted.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  const saveCategory = useCallback(
    (cat: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const now = new Date().toISOString();
      const saved: CategoryRecord = {
        ...cat,
        id: cat.id || generateId('cat'),
        createdAt: cat.id ? db?.categories.find((c) => c.id === cat.id)?.createdAt || now : now,
        updatedAt: now,
      };
      persistDb((prev) => {
        const exists = prev.categories.some((c) => c.id === saved.id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === saved.id ? saved : c))
            : [...prev.categories, saved],
        };
      });
      notify('success', `Category "${saved.name}" saved.`);
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  // Admin Tables
  const saveTable = useCallback(
    (table: Omit<TableRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const now = new Date().toISOString();
      const saved: TableRecord = {
        ...table,
        id: table.id || generateId('tbl'),
        createdAt: table.id ? db?.tables.find((t) => t.id === table.id)?.createdAt || now : now,
        updatedAt: now,
      };
      persistDb((prev) => {
        const exists = prev.tables.some((t) => t.id === saved.id);
        return {
          ...prev,
          tables: exists ? prev.tables.map((t) => (t.id === saved.id ? saved : t)) : [...prev.tables, saved],
        };
      });
      notify('success', `Table ${saved.tableNumber} saved.`);
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  // Admin Offers
  const saveOffer = useCallback(
    (offer: Omit<OfferRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      if (!offer.title.trim() || !offer.code.trim()) {
        return { ok: false, error: 'Offer title and code are required.' };
      }
      const now = new Date().toISOString();
      const saved: OfferRecord = {
        ...offer,
        id: offer.id || generateId('off'),
        code: offer.code.trim().toUpperCase(),
        createdAt: offer.id ? db?.offers.find((o) => o.id === offer.id)?.createdAt || now : now,
        updatedAt: now,
      };
      persistDb((prev) => {
        const exists = prev.offers.some((o) => o.id === saved.id);
        return {
          ...prev,
          offers: exists ? prev.offers.map((o) => (o.id === saved.id ? saved : o)) : [saved, ...prev.offers],
        };
      });
      notify('success', `Promotion ${saved.code} saved.`);
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  const deleteOffer = useCallback(
    (id: string): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      persistDb((prev) => ({ ...prev, offers: prev.offers.filter((o) => o.id !== id) }));
      notify('info', 'Offer removed.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  // Admin Inventory
  const saveInventoryItem = useCallback(
    (item: Omit<InventoryRecord, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'> & { id?: string }): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      if (!item.ingredientName.trim()) return { ok: false, error: 'Ingredient name is required.' };
      const now = new Date().toISOString();
      const saved: InventoryRecord = {
        ...item,
        id: item.id || generateId('inv'),
        updatedBy: currentUser.name,
        createdAt: item.id ? db?.inventory.find((i) => i.id === item.id)?.createdAt || now : now,
        updatedAt: now,
      };
      persistDb((prev) => {
        const exists = prev.inventory.some((i) => i.id === saved.id);
        return {
          ...prev,
          inventory: exists ? prev.inventory.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...prev.inventory],
        };
      });
      notify('success', `Inventory record for ${saved.ingredientName} updated.`);
      return { ok: true };
    },
    [currentUser, db, notify, persistDb]
  );

  const adjustInventoryQty = useCallback(
    (id: string, delta: number): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) =>
          i.id === id
            ? {
                ...i,
                quantity: Math.max(0, Number((i.quantity + delta).toFixed(2))),
                updatedBy: currentUser.name,
                updatedAt: now,
              }
            : i
        ),
      }));
      return { ok: true };
    },
    [currentUser, persistDb]
  );

  const deleteInventoryItem = useCallback(
    (id: string): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      persistDb((prev) => ({ ...prev, inventory: prev.inventory.filter((i) => i.id !== id) }));
      notify('info', 'Inventory item deleted.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  // Admin Settings
  const updateRestaurantSettings = useCallback(
    (updates: Partial<RestaurantSettingsRecord>): ActionResult => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const now = new Date().toISOString();
      persistDb((prev) => ({
        ...prev,
        restaurantSettings: {
          ...prev.restaurantSettings,
          ...updates,
          updatedAt: now,
        },
      }));
      notify('success', 'Restaurant information & settings updated.');
      return { ok: true };
    },
    [currentUser, notify, persistDb]
  );

  const resetDemoDatabase = useCallback(async () => {
    const [adminHash, guestHash] = await Promise.all([
      hashPassword('HighbarAdmin#2026'),
      hashPassword('GuestPass#2026'),
    ]);
    const seeded = createSeedDatabase(adminHash, guestHash);
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
    localStorage.removeItem(VOUCHER_STORAGE_KEY);
    setVouchers([]);
    setDb(seeded);
    notify('info', 'Sample restaurant data restored.');
  }, [notify]);

  const value: RestaurantContextValue = {
    db,
    isReady,
    currentUser,
    cart,
    vouchers,
    toasts,
    notify,
    dismissToast,
    login,
    registerCustomer,
    resetPassword,
    logout,
    updateProfile,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    updateOrderStatus,
    getAvailableTablesForSlot,
    createReservation,
    updateReservation,
    redeemLoyaltyReward,
    submitReview,
    updateOwnReview,
    deleteOwnReview,
    adminUpdateReview,
    adminDeleteReview,
    saveMenuItem,
    deleteMenuItem,
    saveCategory,
    saveTable,
    saveOffer,
    deleteOffer,
    saveInventoryItem,
    adjustInventoryQty,
    deleteInventoryItem,
    updateRestaurantSettings,
    resetDemoDatabase,
  };

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
};

export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) throw new Error('useRestaurant must be used inside RestaurantProvider');
  return ctx;
}
