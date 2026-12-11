import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as fbUpdateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db as firestoreDb, googleProvider, handleFirestoreError, OperationType, toIsoString } from '../lib/firebase';
import { createSeedDatabase, LOYALTY_REWARDS } from '../data/seed';
import { generateId, validatePasswordStrength } from '../lib/crypto';
import {
  CartItem,
  CategoryRecord,
  DatabaseState,
  InventoryRecord,
  LoyaltyRewardCatalogItem,
  LoyaltyTransactionRecord,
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
  TableLockRecord,
  TableRecord,
  UserRecord,
} from '../types/restaurant';

const CART_STORAGE_KEY = 'hhb_cart_v1';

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

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

function makeLockId(date: string, timeSlot: string, tableId: string): string {
  const slotSlug = timeSlot.replace(/[^a-zA-Z0-9]/g, '');
  return `${date}_${slotSlug}_${tableId}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

interface RestaurantContextValue {
  db: DatabaseState | null;
  isReady: boolean;
  isFirestoreSeeded: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserRecord | null;
  cart: CartItem[];
  vouchers: RedeemedVoucher[];
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Auth
  signInWithGoogle: () => Promise<ActionResult<UserRecord>>;
  login: (email: string, password: string) => Promise<ActionResult<UserRecord>>;
  registerCustomer: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    referralCode?: string;
  }) => Promise<ActionResult<UserRecord>>;
  resetPassword: (email: string) => Promise<ActionResult>;
  resendVerificationEmail: () => Promise<ActionResult>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (input: {
    name: string;
    phone: string;
    dietaryPreference: 'All' | 'Veg' | 'Non-Veg';
    savedAddress: string;
  }) => Promise<ActionResult>;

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
  }) => Promise<ActionResult<OrderRecord>>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<ActionResult>;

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
  }) => Promise<ActionResult<ReservationRecord>>;
  updateReservation: (
    reservationId: string,
    updates: { status?: ReservationStatus; tableId?: string; date?: string; timeSlot?: string; guests?: number }
  ) => Promise<ActionResult>;

  // Loyalty
  redeemLoyaltyReward: (reward: LoyaltyRewardCatalogItem) => Promise<ActionResult<RedeemedVoucher>>;

  // Reviews
  submitReview: (input: {
    overallRating: number;
    foodRating: number;
    serviceRating: number;
    comment: string;
    suggestion?: string;
  }) => Promise<ActionResult<ReviewRecord>>;
  updateOwnReview: (
    reviewId: string,
    input: { overallRating: number; foodRating: number; serviceRating: number; comment: string; suggestion?: string }
  ) => Promise<ActionResult>;
  deleteOwnReview: (reviewId: string) => Promise<ActionResult>;
  adminUpdateReview: (reviewId: string, updates: { isFeatured?: boolean; adminReply?: string }) => Promise<ActionResult>;
  adminDeleteReview: (reviewId: string) => Promise<ActionResult>;

  // Admin Menu & Categories
  saveMenuItem: (item: Omit<MenuItemRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<ActionResult<MenuItemRecord>>;
  deleteMenuItem: (id: string) => Promise<ActionResult>;
  saveCategory: (cat: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<ActionResult>;

  // Admin Tables
  saveTable: (table: Omit<TableRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<ActionResult>;

  // Admin Offers
  saveOffer: (offer: Omit<OfferRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<ActionResult>;
  deleteOffer: (id: string) => Promise<ActionResult>;

  // Admin Inventory
  saveInventoryItem: (item: Omit<InventoryRecord, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'> & { id?: string }) => Promise<ActionResult>;
  adjustInventoryQty: (id: string, delta: number) => Promise<ActionResult>;
  deleteInventoryItem: (id: string) => Promise<ActionResult>;

  // Admin Settings & Seed
  updateRestaurantSettings: (settings: Partial<RestaurantSettingsRecord>) => Promise<ActionResult>;
  seedFirestoreSampleData: (force?: boolean) => Promise<void>;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

const BOOTSTRAP_SAMPLE = createSeedDatabase('', '');

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dbState, setDbState] = useState<DatabaseState>({
    users: [],
    categories: BOOTSTRAP_SAMPLE.categories,
    menuItems: BOOTSTRAP_SAMPLE.menuItems,
    tables: BOOTSTRAP_SAMPLE.tables,
    tableLocks: [],
    orders: [],
    reservations: [],
    offers: BOOTSTRAP_SAMPLE.offers,
    loyaltyTransactions: [],
    reviews: BOOTSTRAP_SAMPLE.reviews,
    inventory: [],
    restaurantSettings: BOOTSTRAP_SAMPLE.restaurantSettings,
  });

  const [isReady, setIsReady] = useState(false);
  const [isFirestoreSeeded, setIsFirestoreSeeded] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [vouchers, setVouchers] = useState<RedeemedVoucher[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load persisted cart from localStorage
  useEffect(() => {
    try {
      const storedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (storedCart) setCart(JSON.parse(storedCart));
    } catch {
      // ignore invalid cart cache
    }
  }, []);

  const persistCart = useCallback((updater: (prev: CartItem[]) => CartItem[]) => {
    setCart((prev) => {
      const next = updater(prev);
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Load public catalog collections from Firestore
  const loadPublicCatalog = useCallback(async () => {
    try {
      const [catSnap, menuSnap, tableSnap, lockSnap, offerSnap, reviewSnap, settingsSnap] =
        await Promise.all([
          getDocs(query(collection(firestoreDb, 'categories'), limit(50))),
          getDocs(query(collection(firestoreDb, 'menuItems'), limit(100))),
          getDocs(query(collection(firestoreDb, 'tables'), limit(50))),
          getDocs(query(collection(firestoreDb, 'tableLocks'), limit(150))),
          getDocs(query(collection(firestoreDb, 'offers'), limit(50))),
          getDocs(query(collection(firestoreDb, 'reviews'), limit(50))),
          getDoc(doc(firestoreDb, 'restaurantSettings', 'primary')),
        ]);

      const seeded = settingsSnap.exists() || !menuSnap.empty;
      setIsFirestoreSeeded(seeded);

      if (!seeded) {
        return false;
      }

      const categories: CategoryRecord[] = catSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<CategoryRecord, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });

      const menuItems: MenuItemRecord[] = menuSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<MenuItemRecord, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });

      const tables: TableRecord[] = tableSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<TableRecord, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });

      const tableLocks: TableLockRecord[] = lockSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<TableLockRecord, 'createdAt'>),
          createdAt: toIsoString(data.createdAt),
        };
      });

      const offers: OfferRecord[] = offerSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Omit<OfferRecord, 'createdAt' | 'updatedAt'>),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });

      const reviews: ReviewRecord[] = reviewSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            ...(data as Omit<ReviewRecord, 'createdAt' | 'updatedAt'>),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const sData = settingsSnap.exists() ? settingsSnap.data() : null;
      const restaurantSettings: RestaurantSettingsRecord = sData
        ? {
            ...(sData as Omit<RestaurantSettingsRecord, 'updatedAt'>),
            updatedAt: toIsoString(sData.updatedAt),
          }
        : BOOTSTRAP_SAMPLE.restaurantSettings;

      setDbState((prev) => ({
        ...prev,
        categories: categories.length > 0 ? categories : prev.categories,
        menuItems: menuItems.length > 0 ? menuItems : prev.menuItems,
        tables: tables.length > 0 ? tables : prev.tables,
        tableLocks,
        offers,
        reviews,
        restaurantSettings,
      }));
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'public_catalog');
    }
  }, []);

  // Seed Firestore public catalog + admin inventory once (Admin-only)
  const seedFirestoreSampleData = useCallback(
    async (force = false) => {
      if (!auth.currentUser) return;
      try {
        if (!force) {
          const sentinel = await getDoc(doc(firestoreDb, 'restaurantSettings', 'primary'));
          if (sentinel.exists()) {
            setIsFirestoreSeeded(true);
            return;
          }
        }

        const sample = createSeedDatabase('', '');
        const batch = writeBatch(firestoreDb);

        for (const cat of sample.categories) {
          batch.set(doc(firestoreDb, 'categories', cat.id), {
            ...cat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of sample.menuItems) {
          batch.set(doc(firestoreDb, 'menuItems', item.id), {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const tbl of sample.tables) {
          batch.set(doc(firestoreDb, 'tables', tbl.id), {
            ...tbl,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const off of sample.offers) {
          batch.set(doc(firestoreDb, 'offers', off.id), stripUndefined({
            ...off,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }));
        }
        for (const inv of sample.inventory) {
          batch.set(doc(firestoreDb, 'inventory', inv.id), {
            ...inv,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(firestoreDb, 'restaurantSettings', 'primary'), {
          ...sample.restaurantSettings,
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        setIsFirestoreSeeded(true);
        await loadPublicCatalog();
        notify('success', 'HARSH HIGHBAR catalog, tables, offers, and inventory initialized in Cloud Firestore.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'seed_firestore');
      }
    },
    [loadPublicCatalog, notify]
  );

  // Load authenticated user's private/admin records
  const loadUserWorkspace = useCallback(
    async (fbUser: FirebaseUser): Promise<UserRecord | null> => {
      const uid = fbUser.uid;
      const isBootstrapEmail =
        fbUser.email?.toLowerCase() === 'coolsid0111@gmail.com' && fbUser.emailVerified;

      let hasAdminMarker = false;
      try {
        const adminDoc = await getDoc(doc(firestoreDb, 'admins', uid));
        hasAdminMarker = adminDoc.exists();
      } catch {
        hasAdminMarker = false;
      }

      const isAdmin = isBootstrapEmail || hasAdminMarker;

      let userDocSnap;
      try {
        userDocSnap = await getDoc(doc(firestoreDb, 'users', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }

      let profile: UserRecord;
      if (!userDocSnap.exists()) {
        // Create user profile document on first verified sign-in
        const displayName = fbUser.displayName?.trim() || fbUser.email?.split('@')[0] || 'Guest';
        const cleanPrefix = displayName.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'GUEST';
        const referralCode = `${cleanPrefix}-${Math.floor(100 + Math.random() * 899)}`;
        const initialPoints = isAdmin ? 0 : 25;

        const newUserPayload = stripUndefined({
          id: uid,
          name: displayName.length >= 2 ? displayName : `${displayName} Guest`,
          email: fbUser.email || '',
          phone: fbUser.phoneNumber || '',
          role: isAdmin ? 'ADMIN' : 'CUSTOMER',
          loyaltyPoints: initialPoints,
          lifetimePoints: initialPoints,
          referralCode,
          dietaryPreference: 'All',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (fbUser.emailVerified) {
          try {
            const batch = writeBatch(firestoreDb);
            batch.set(doc(firestoreDb, 'users', uid), newUserPayload);
            if (!isAdmin) {
              const txId = generateId('loy');
              batch.set(doc(firestoreDb, 'loyaltyTransactions', txId), {
                id: txId,
                userId: uid,
                type: 'Adjustment',
                points: 25,
                description: 'HARSH HIGHBAR Welcome Privilege',
                createdAt: serverTimestamp(),
              });
            }
            if (isBootstrapEmail && !hasAdminMarker) {
              batch.set(doc(firestoreDb, 'admins', uid), {
                uid,
                email: fbUser.email || 'coolsid0111@gmail.com',
                grantedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
          }
        }

        const nowIso = new Date().toISOString();
        profile = {
          id: uid,
          name: String(newUserPayload.name),
          email: String(newUserPayload.email),
          phone: String(newUserPayload.phone || ''),
          role: isAdmin ? 'ADMIN' : 'CUSTOMER',
          loyaltyPoints: initialPoints,
          lifetimePoints: initialPoints,
          referralCode,
          dietaryPreference: 'All',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      } else {
        const d = userDocSnap.data();
        const resolvedRole = isAdmin ? 'ADMIN' : (d.role as UserRecord['role']);
        profile = {
          ...(d as Omit<UserRecord, 'createdAt' | 'updatedAt'>),
          role: resolvedRole,
          phone: d.phone || '',
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      }

      setCurrentUser(profile);

      if (profile.role === 'ADMIN') {
        // Ensure sample catalog exists in Firestore on first admin login
        await seedFirestoreSampleData(false);

        try {
          const [usersSnap, ordersSnap, resSnap, txSnap, voucherSnap, invSnap] = await Promise.all([
            getDocs(query(collection(firestoreDb, 'users'), limit(100))),
            getDocs(query(collection(firestoreDb, 'orders'), orderBy('createdAt', 'desc'), limit(100))),
            getDocs(query(collection(firestoreDb, 'reservations'), orderBy('date', 'desc'), limit(100))),
            getDocs(query(collection(firestoreDb, 'loyaltyTransactions'), orderBy('createdAt', 'desc'), limit(100))),
            getDocs(query(collection(firestoreDb, 'vouchers'), limit(100))),
            getDocs(query(collection(firestoreDb, 'inventory'), limit(100))),
          ]);

          setDbState((prev) => ({
            ...prev,
            users: usersSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<UserRecord, 'createdAt' | 'updatedAt'>),
                phone: data.phone || '',
                createdAt: toIsoString(data.createdAt),
                updatedAt: toIsoString(data.updatedAt),
              };
            }),
            orders: ordersSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<OrderRecord, 'createdAt' | 'updatedAt'>),
                createdAt: toIsoString(data.createdAt),
                updatedAt: toIsoString(data.updatedAt),
              };
            }),
            reservations: resSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<ReservationRecord, 'createdAt' | 'updatedAt'>),
                createdAt: toIsoString(data.createdAt),
                updatedAt: toIsoString(data.updatedAt),
              };
            }),
            loyaltyTransactions: txSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<LoyaltyTransactionRecord, 'createdAt'>),
                createdAt: toIsoString(data.createdAt),
              };
            }),
            inventory: invSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<InventoryRecord, 'createdAt' | 'updatedAt'>),
                createdAt: toIsoString(data.createdAt),
                updatedAt: toIsoString(data.updatedAt),
              };
            }),
          }));

          setVouchers(
            voucherSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<RedeemedVoucher, 'createdAt'>),
                createdAt: toIsoString(data.createdAt),
              };
            })
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'admin_workspace');
        }
      } else {
        // Customer scoped queries strictly matched to userId == uid
        try {
          const [ordersSnap, resSnap, txSnap, voucherSnap] = await Promise.all([
            getDocs(
              query(
                collection(firestoreDb, 'orders'),
                where('userId', '==', uid),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(firestoreDb, 'reservations'),
                where('userId', '==', uid),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(firestoreDb, 'loyaltyTransactions'),
                where('userId', '==', uid),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(firestoreDb, 'vouchers'),
                where('userId', '==', uid),
                limit(50)
              )
            ),
          ]);

          setDbState((prev) => ({
            ...prev,
            users: [profile],
            orders: ordersSnap.docs
              .map((docSnap) => {
                const data = docSnap.data();
                return {
                  ...(data as Omit<OrderRecord, 'createdAt' | 'updatedAt'>),
                  createdAt: toIsoString(data.createdAt),
                  updatedAt: toIsoString(data.updatedAt),
                };
              })
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
            reservations: resSnap.docs
              .map((docSnap) => {
                const data = docSnap.data();
                return {
                  ...(data as Omit<ReservationRecord, 'createdAt' | 'updatedAt'>),
                  createdAt: toIsoString(data.createdAt),
                  updatedAt: toIsoString(data.updatedAt),
                };
              })
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
            loyaltyTransactions: txSnap.docs
              .map((docSnap) => {
                const data = docSnap.data();
                return {
                  ...(data as Omit<LoyaltyTransactionRecord, 'createdAt'>),
                  createdAt: toIsoString(data.createdAt),
                };
              })
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
            inventory: [],
          }));

          setVouchers(
            voucherSnap.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                ...(data as Omit<RedeemedVoucher, 'createdAt'>),
                createdAt: toIsoString(data.createdAt),
              };
            })
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'customer_workspace');
        }
      }

      return profile;
    },
    [seedFirestoreSampleData]
  );

  // Auth Readiness Gate & Startup Load
  useEffect(() => {
    let active = true;
    loadPublicCatalog().catch((e) => console.error(e));

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          await loadUserWorkspace(fbUser);
        } catch (err) {
          console.error('Failed loading user workspace:', err);
        }
      } else {
        setCurrentUser(null);
        setVouchers([]);
        setDbState((prev) => ({
          ...prev,
          users: [],
          orders: [],
          reservations: [],
          loyaltyTransactions: [],
          inventory: [],
        }));
      }
      if (active) setIsReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadPublicCatalog, loadUserWorkspace]);

  // Auth Actions
  const signInWithGoogle = useCallback(async (): Promise<ActionResult<UserRecord>> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await loadUserWorkspace(cred.user);
      notify('success', `Signed in with Google as ${profile?.name || cred.user.displayName}.`);
      return { ok: true, data: profile ?? undefined };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('popup-closed-by-user')) {
        return { ok: false, error: 'Google Sign-In window was closed before completing.' };
      }
      return { ok: false, error: msg };
    }
  }, [loadUserWorkspace, notify]);

  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult<UserRecord>> => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const profile = await loadUserWorkspace(cred.user);
        notify('success', `Welcome back, ${profile?.name || cred.user.email}.`);
        return { ok: true, data: profile ?? undefined };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign in failed.';
        if (msg.includes('operation-not-allowed')) {
          return {
            ok: false,
            error:
              'Email/Password provider is not enabled yet in Firebase Console (Authentication → Sign-in method). Use Google Sign-In or enable Email/Password in Firebase Console.',
          };
        }
        return { ok: false, error: msg };
      }
    },
    [loadUserWorkspace, notify]
  );

  const registerCustomer = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }): Promise<ActionResult<UserRecord>> => {
      const name = input.name.trim();
      const email = input.email.trim();
      if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
      const pwdErr = validatePasswordStrength(input.password);
      if (pwdErr) return { ok: false, error: pwdErr };

      try {
        const cred = await createUserWithEmailAndPassword(auth, email, input.password);
        await fbUpdateProfile(cred.user, { displayName: name });
        await sendEmailVerification(cred.user);
        const profile = await loadUserWorkspace(cred.user);
        notify(
          'success',
          'Account created! Please check your email and click the verification link to unlock ordering & bookings.'
        );
        return { ok: true, data: profile ?? undefined };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Registration failed.';
        if (msg.includes('operation-not-allowed')) {
          return {
            ok: false,
            error:
              'Email/Password registration requires enabling the Email/Password provider in Firebase Console (Authentication → Sign-in method). You can sign in immediately with Google Sign-In.',
          };
        }
        return { ok: false, error: msg };
      }
    },
    [loadUserWorkspace, notify]
  );

  const resetPassword = useCallback(
    async (email: string): Promise<ActionResult> => {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        notify('success', 'Password reset email dispatched via Firebase Authentication.');
        return { ok: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Could not send reset email.';
        return { ok: false, error: msg };
      }
    },
    [notify]
  );

  const resendVerificationEmail = useCallback(async (): Promise<ActionResult> => {
    if (!auth.currentUser) return { ok: false, error: 'Not signed in.' };
    try {
      await sendEmailVerification(auth.currentUser);
      notify('success', 'Verification link sent to your email.');
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to send email.' };
    }
  }, [notify]);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser({ ...auth.currentUser });
    await loadUserWorkspace(auth.currentUser);
  }, [loadUserWorkspace]);

  const logout = useCallback(async () => {
    await signOut(auth);
    notify('info', 'Signed out of HARSH HIGHBAR.');
  }, [notify]);

  const updateProfile = useCallback(
    async (input: {
      name: string;
      phone: string;
      dietaryPreference: 'All' | 'Veg' | 'Non-Veg';
      savedAddress: string;
    }): Promise<ActionResult> => {
      if (!currentUser || !firebaseUser?.emailVerified) {
        return { ok: false, error: 'Verified sign-in required.' };
      }
      if (input.name.trim().length < 2) return { ok: false, error: 'Name is too short.' };

      const path = `users/${currentUser.id}`;
      try {
        await updateDoc(doc(firestoreDb, 'users', currentUser.id), {
          name: input.name.trim(),
          phone: input.phone.trim(),
          dietaryPreference: input.dietaryPreference,
          savedAddress: input.savedAddress.trim(),
          updatedAt: serverTimestamp(),
        });
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                name: input.name.trim(),
                phone: input.phone.trim(),
                dietaryPreference: input.dietaryPreference,
                savedAddress: input.savedAddress.trim(),
                updatedAt: new Date().toISOString(),
              }
            : null
        );
        notify('success', 'Profile details saved to Cloud Firestore.');
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [currentUser, firebaseUser, notify]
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
      if (delta > 0) notify('success', `Added ${item.name} to your order.`);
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
    async (input: {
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
    }): Promise<ActionResult<OrderRecord>> => {
      if (!currentUser || !firebaseUser?.emailVerified) {
        return { ok: false, error: 'Please sign in with a verified email to place an order.' };
      }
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

      if (input.offerCode?.trim()) {
        const code = input.offerCode.trim().toUpperCase();
        const today = new Date().toISOString().split('T')[0];
        const offer = dbState.offers.find(
          (o) => o.code.toUpperCase() === code && o.isEnabled && o.expiryDate >= today
        );
        if (!offer) return { ok: false, error: 'Offer code is invalid or expired.' };
        if (subtotalInr < offer.minOrderInr) {
          return { ok: false, error: `Offer ${code} requires a minimum subtotal of ₹${offer.minOrderInr}.` };
        }
        appliedOfferCode = offer.code;
        discountInr += offer.discountPercent
          ? Math.round((subtotalInr * offer.discountPercent) / 100)
          : offer.flatDiscountInr || 0;
      }

      let matchedVoucher: RedeemedVoucher | undefined;
      if (input.voucherCode?.trim()) {
        const vCode = input.voucherCode.trim().toUpperCase();
        matchedVoucher = vouchers.find(
          (v) => v.code.toUpperCase() === vCode && v.userId === currentUser.id && !v.used
        );
        if (!matchedVoucher) return { ok: false, error: 'Loyalty voucher is invalid or already used.' };
        if (subtotalInr < matchedVoucher.minOrderInr) {
          return { ok: false, error: `Voucher ${vCode} requires a minimum order of ₹${matchedVoucher.minOrderInr}.` };
        }
        discountInr += matchedVoucher.discountInr;
        appliedOfferCode = appliedOfferCode ? `${appliedOfferCode} + ${matchedVoucher.code}` : matchedVoucher.code;
      }

      discountInr = Math.min(discountInr, subtotalInr);
      const taxableAmount = Math.max(0, subtotalInr - discountInr);
      const taxInr = Math.round((taxableAmount * dbState.restaurantSettings.taxRatePercent) / 100);
      const totalInr = taxableAmount + taxInr;

      const orderId = generateId('ord');
      const orderNumber = `HHB-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const paymentStatus =
        input.paymentMethod === 'Cash on Delivery' ? 'Pay on Delivery' : 'Pending Payment at Venue';

      const payload = stripUndefined({
        id: orderId,
        orderNumber,
        userId: currentUser.id,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail.trim() || currentUser.email,
        orderType: input.orderType,
        tableNumber: input.orderType === 'Dine-In' ? input.tableNumber : undefined,
        deliveryAddress:
          input.orderType === 'Takeaway' && input.deliveryAddress?.trim()
            ? input.deliveryAddress.trim()
            : undefined,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        items,
        subtotalInr,
        taxInr,
        discountInr,
        loyaltyPointsRedeemed: 0,
        appliedOfferCode,
        totalInr,
        status: 'Order Received',
        loyaltyCredited: false,
        notes: input.notes?.trim() || undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        const batch = writeBatch(firestoreDb);
        batch.set(doc(firestoreDb, 'orders', orderId), payload);
        if (matchedVoucher) {
          batch.update(doc(firestoreDb, 'vouchers', matchedVoucher.id), { used: true });
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
      }

      const nowIso = new Date().toISOString();
      const localOrder: OrderRecord = {
        id: orderId,
        orderNumber,
        userId: currentUser.id,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail.trim() || currentUser.email,
        orderType: input.orderType,
        tableNumber: input.orderType === 'Dine-In' ? input.tableNumber : undefined,
        deliveryAddress: input.orderType === 'Takeaway' ? input.deliveryAddress?.trim() : undefined,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        items,
        subtotalInr,
        taxInr,
        discountInr,
        loyaltyPointsRedeemed: 0,
        appliedOfferCode,
        totalInr,
        status: 'Order Received',
        loyaltyCredited: false,
        notes: input.notes?.trim() || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setDbState((prev) => ({ ...prev, orders: [localOrder, ...prev.orders] }));
      if (matchedVoucher) {
        setVouchers((prev) => prev.map((v) => (v.id === matchedVoucher!.id ? { ...v, used: true } : v)));
      }
      clearCart();
      notify('success', `Order ${orderNumber} saved to Cloud Firestore.`);
      return { ok: true, data: localOrder };
    },
    [cart, clearCart, currentUser, dbState.offers, dbState.restaurantSettings.taxRatePercent, firebaseUser, notify, vouchers]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') {
        return { ok: false, error: 'Administrator permission required.' };
      }
      const order = dbState.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };

      const shouldCreditLoyalty = nextStatus === 'Completed' && !order.loyaltyCredited;
      const earnedPoints = shouldCreditLoyalty
        ? Math.max(0, Math.floor(order.totalInr / dbState.restaurantSettings.loyaltyEarnDivisorInr))
        : 0;
      const nextPaymentStatus = nextStatus === 'Completed' ? ('Settled at Venue' as const) : order.paymentStatus;

      try {
        const batch = writeBatch(firestoreDb);
        batch.update(doc(firestoreDb, 'orders', orderId), {
          status: nextStatus,
          loyaltyCredited: order.loyaltyCredited || shouldCreditLoyalty,
          paymentStatus: nextPaymentStatus,
          updatedAt: serverTimestamp(),
        });

        if (shouldCreditLoyalty && earnedPoints > 0) {
          const customer = dbState.users.find((u) => u.id === order.userId);
          if (customer) {
            batch.update(doc(firestoreDb, 'users', customer.id), {
              loyaltyPoints: customer.loyaltyPoints + earnedPoints,
              lifetimePoints: customer.lifetimePoints + earnedPoints,
              updatedAt: serverTimestamp(),
            });
          }
          const txId = generateId('loy');
          batch.set(doc(firestoreDb, 'loyaltyTransactions', txId), {
            id: txId,
            userId: order.userId,
            type: 'Earned',
            points: earnedPoints,
            description: `Points credited on completed order ${order.orderNumber}`,
            relatedOrderId: order.id,
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
      }

      const nowIso = new Date().toISOString();
      setDbState((prev) => {
        const nextOrders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                loyaltyCredited: o.loyaltyCredited || shouldCreditLoyalty,
                paymentStatus: nextPaymentStatus,
                updatedAt: nowIso,
              }
            : o
        );
        const nextUsers =
          shouldCreditLoyalty && earnedPoints > 0
            ? prev.users.map((u) =>
                u.id === order.userId
                  ? {
                      ...u,
                      loyaltyPoints: u.loyaltyPoints + earnedPoints,
                      lifetimePoints: u.lifetimePoints + earnedPoints,
                      updatedAt: nowIso,
                    }
                  : u
              )
            : prev.users;
        return { ...prev, orders: nextOrders, users: nextUsers };
      });

      notify(
        'success',
        shouldCreditLoyalty && earnedPoints > 0
          ? `Order ${order.orderNumber} completed. ${earnedPoints} loyalty points credited.`
          : `Order ${order.orderNumber} updated to ${nextStatus}.`
      );
      return { ok: true };
    },
    [currentUser, dbState.orders, dbState.restaurantSettings.loyaltyEarnDivisorInr, dbState.users, notify]
  );

  // Reservations with atomic tableLocks
  const getAvailableTablesForSlot = useCallback(
    (date: string, timeSlot: string, guests: number, excludeReservationId?: string): TableRecord[] => {
      if (!date || !timeSlot) return [];
      const lockedIds = new Set(
        dbState.tableLocks
          .filter((l) => l.date === date && l.timeSlot === timeSlot && l.reservationId !== excludeReservationId)
          .map((l) => l.tableId)
      );
      return dbState.tables.filter((t) => t.isActive && t.capacity >= guests && !lockedIds.has(t.id));
    },
    [dbState.tableLocks, dbState.tables]
  );

  const createReservation = useCallback(
    async (input: {
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      date: string;
      timeSlot: string;
      guests: number;
      tableId: string;
      specialRequests?: string;
    }): Promise<ActionResult<ReservationRecord>> => {
      if (!currentUser || !firebaseUser?.emailVerified) {
        return { ok: false, error: 'Please sign in with a verified email to reserve a table.' };
      }
      if (!isFirestoreSeeded) {
        return {
          ok: false,
          error: 'Tables have not been initialized in Firestore yet. Sign in as Admin once to initialize restaurant tables.',
        };
      }
      const today = new Date().toISOString().split('T')[0];
      if (!input.date || input.date < today) return { ok: false, error: 'Select today or a future date.' };
      const table = dbState.tables.find((t) => t.id === input.tableId && t.isActive);
      if (!table) return { ok: false, error: 'Selected table is unavailable.' };
      if (table.capacity < input.guests) {
        return { ok: false, error: `Table ${table.tableNumber} accommodates up to ${table.capacity} guests.` };
      }

      const lockId = makeLockId(input.date, input.timeSlot, table.id);
      const resId = generateId('res');
      const reservationCode = `RES-${Math.floor(1000 + Math.random() * 8999)}`;

      const resPayload = stripUndefined({
        id: resId,
        reservationCode,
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const lockPayload = {
        lockId,
        date: input.date,
        timeSlot: input.timeSlot,
        tableId: table.id,
        reservationId: resId,
        userId: currentUser.id,
        createdAt: serverTimestamp(),
      };

      try {
        const batch = writeBatch(firestoreDb);
        batch.set(doc(firestoreDb, 'reservations', resId), resPayload);
        batch.set(doc(firestoreDb, 'tableLocks', lockId), lockPayload);
        await batch.commit();
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('PERMISSION_DENIED') || msg.includes('already exists')) {
          return {
            ok: false,
            error: `Table ${table.tableNumber} is already booked on ${input.date} at ${input.timeSlot}. Please pick another slot.`,
          };
        }
        handleFirestoreError(error, OperationType.WRITE, `reservations/${resId}`);
      }

      const nowIso = new Date().toISOString();
      const created: ReservationRecord = {
        id: resId,
        reservationCode,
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
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setDbState((prev) => ({
        ...prev,
        reservations: [created, ...prev.reservations],
        tableLocks: [
          ...prev.tableLocks,
          {
            lockId,
            date: input.date,
            timeSlot: input.timeSlot,
            tableId: table.id,
            reservationId: resId,
            userId: currentUser.id,
            createdAt: nowIso,
          },
        ],
      }));
      notify('success', `Reservation ${reservationCode} requested for Table ${table.tableNumber}.`);
      return { ok: true, data: created };
    },
    [currentUser, dbState.tables, firebaseUser, isFirestoreSeeded, notify]
  );

  const updateReservation = useCallback(
    async (
      reservationId: string,
      updates: { status?: ReservationStatus; tableId?: string; date?: string; timeSlot?: string; guests?: number }
    ): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const existing = dbState.reservations.find((r) => r.id === reservationId);
      if (!existing) return { ok: false, error: 'Reservation not found.' };

      const isAdmin = currentUser.role === 'ADMIN';
      if (!isAdmin && (existing.userId !== currentUser.id || updates.status !== 'Cancelled')) {
        return { ok: false, error: 'Customers may only cancel their own reservations.' };
      }

      const nextDate = updates.date ?? existing.date;
      const nextSlot = updates.timeSlot ?? existing.timeSlot;
      const nextTableId = updates.tableId ?? existing.tableId;
      const nextStatus = updates.status ?? existing.status;
      const targetTable = dbState.tables.find((t) => t.id === nextTableId);
      if (!targetTable) return { ok: false, error: 'Selected table not found.' };

      const oldLockId = makeLockId(existing.date, existing.timeSlot, existing.tableId);
      const newLockId = makeLockId(nextDate, nextSlot, nextTableId);
      const isActiveStatus = nextStatus === 'Pending' || nextStatus === 'Confirmed';

      try {
        const batch = writeBatch(firestoreDb);
        if (isAdmin) {
          batch.update(doc(firestoreDb, 'reservations', reservationId), {
            date: nextDate,
            timeSlot: nextSlot,
            guests: updates.guests ?? existing.guests,
            tableId: targetTable.id,
            tableNumber: targetTable.tableNumber,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(doc(firestoreDb, 'reservations', reservationId), {
            status: 'Cancelled',
            updatedAt: serverTimestamp(),
          });
        }

        if (!isActiveStatus) {
          batch.delete(doc(firestoreDb, 'tableLocks', oldLockId));
        } else if (oldLockId !== newLockId) {
          batch.delete(doc(firestoreDb, 'tableLocks', oldLockId));
          batch.set(doc(firestoreDb, 'tableLocks', newLockId), {
            lockId: newLockId,
            date: nextDate,
            timeSlot: nextSlot,
            tableId: targetTable.id,
            reservationId,
            userId: existing.userId,
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('PERMISSION_DENIED')) {
          return { ok: false, error: `Double-booking blocked for Table ${targetTable.tableNumber} at ${nextSlot}.` };
        }
        handleFirestoreError(error, OperationType.UPDATE, `reservations/${reservationId}`);
      }

      const nowIso = new Date().toISOString();
      setDbState((prev) => {
        const nextLocks = prev.tableLocks.filter((l) => l.lockId !== oldLockId);
        if (isActiveStatus) {
          nextLocks.push({
            lockId: newLockId,
            date: nextDate,
            timeSlot: nextSlot,
            tableId: targetTable.id,
            reservationId,
            userId: existing.userId,
            createdAt: nowIso,
          });
        }
        return {
          ...prev,
          tableLocks: nextLocks,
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
                  updatedAt: nowIso,
                }
              : r
          ),
        };
      });

      notify('success', `Reservation ${existing.reservationCode} updated (${nextStatus}).`);
      return { ok: true };
    },
    [currentUser, dbState.reservations, dbState.tables, notify]
  );

  // Loyalty Redemption
  const redeemLoyaltyReward = useCallback(
    async (reward: LoyaltyRewardCatalogItem): Promise<ActionResult<RedeemedVoucher>> => {
      if (!currentUser || !firebaseUser?.emailVerified) {
        return { ok: false, error: 'Verified sign-in required.' };
      }
      const catalogMatch = LOYALTY_REWARDS.find((r) => r.id === reward.id);
      if (!catalogMatch) return { ok: false, error: 'Invalid reward selection.' };
      if (currentUser.loyaltyPoints < catalogMatch.pointsCost) {
        return { ok: false, error: `Insufficient balance. Need ${catalogMatch.pointsCost} pts.` };
      }

      const voucherId = generateId('vch');
      const txId = generateId('loy');
      const code = `HHB-RWD-${Math.floor(1000 + Math.random() * 8999)}`;

      try {
        const batch = writeBatch(firestoreDb);
        batch.update(doc(firestoreDb, 'users', currentUser.id), {
          loyaltyPoints: currentUser.loyaltyPoints - catalogMatch.pointsCost,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(firestoreDb, 'loyaltyTransactions', txId), {
          id: txId,
          userId: currentUser.id,
          type: 'Redeemed',
          points: -catalogMatch.pointsCost,
          description: `Redeemed "${catalogMatch.title}" (${code})`,
          rewardId: catalogMatch.id,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(firestoreDb, 'vouchers', voucherId), {
          id: voucherId,
          code,
          userId: currentUser.id,
          title: catalogMatch.title,
          discountInr: catalogMatch.discountInr,
          minOrderInr: catalogMatch.minOrderInr,
          used: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `vouchers/${voucherId}`);
      }

      const nowIso = new Date().toISOString();
      const voucher: RedeemedVoucher = {
        id: voucherId,
        code,
        userId: currentUser.id,
        title: catalogMatch.title,
        discountInr: catalogMatch.discountInr,
        minOrderInr: catalogMatch.minOrderInr,
        used: false,
        createdAt: nowIso,
      };
      setCurrentUser((prev) =>
        prev ? { ...prev, loyaltyPoints: prev.loyaltyPoints - catalogMatch.pointsCost } : null
      );
      setVouchers((prev) => [voucher, ...prev]);
      setDbState((prev) => ({
        ...prev,
        loyaltyTransactions: [
          {
            id: txId,
            userId: currentUser.id,
            type: 'Redeemed',
            points: -catalogMatch.pointsCost,
            description: `Redeemed "${catalogMatch.title}" (${code})`,
            rewardId: catalogMatch.id,
            createdAt: nowIso,
          },
          ...prev.loyaltyTransactions,
        ],
      }));

      notify('success', `Voucher ${code} unlocked for checkout.`);
      return { ok: true, data: voucher };
    },
    [currentUser, firebaseUser, notify]
  );

  // Reviews
  const submitReview = useCallback(
    async (input: {
      overallRating: number;
      foodRating: number;
      serviceRating: number;
      comment: string;
      suggestion?: string;
    }): Promise<ActionResult<ReviewRecord>> => {
      if (!currentUser || !firebaseUser?.emailVerified) {
        return { ok: false, error: 'Please sign in with a verified account to submit feedback.' };
      }
      if (input.comment.trim().length < 8) {
        return { ok: false, error: 'Please share at least 8 characters in your review.' };
      }
      const reviewId = generateId('rev');
      const payload = stripUndefined({
        id: reviewId,
        userId: currentUser.id,
        customerName: currentUser.name,
        overallRating: input.overallRating,
        foodRating: input.foodRating,
        serviceRating: input.serviceRating,
        comment: input.comment.trim(),
        suggestion: input.suggestion?.trim() || undefined,
        isFeatured: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await setDoc(doc(firestoreDb, 'reviews', reviewId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
      }

      const nowIso = new Date().toISOString();
      const review: ReviewRecord = {
        id: reviewId,
        userId: currentUser.id,
        customerName: currentUser.name,
        overallRating: input.overallRating,
        foodRating: input.foodRating,
        serviceRating: input.serviceRating,
        comment: input.comment.trim(),
        suggestion: input.suggestion?.trim() || undefined,
        isFeatured: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDbState((prev) => ({ ...prev, reviews: [review, ...prev.reviews] }));
      notify('success', 'Thank you for sharing your dining feedback.');
      return { ok: true, data: review };
    },
    [currentUser, firebaseUser, notify]
  );

  const updateOwnReview = useCallback(
    async (
      reviewId: string,
      input: { overallRating: number; foodRating: number; serviceRating: number; comment: string; suggestion?: string }
    ): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const target = dbState.reviews.find((r) => r.id === reviewId);
      if (!target || target.userId !== currentUser.id) {
        return { ok: false, error: 'You may only edit your own review.' };
      }

      try {
        await updateDoc(doc(firestoreDb, 'reviews', reviewId), {
          overallRating: input.overallRating,
          foodRating: input.foodRating,
          serviceRating: input.serviceRating,
          comment: input.comment.trim(),
          suggestion: input.suggestion?.trim() || '',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
      }

      setDbState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? { ...r, ...input, comment: input.comment.trim(), updatedAt: new Date().toISOString() }
            : r
        ),
      }));
      notify('success', 'Your review was updated.');
      return { ok: true };
    },
    [currentUser, dbState.reviews, notify]
  );

  const deleteOwnReview = useCallback(
    async (reviewId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const target = dbState.reviews.find((r) => r.id === reviewId);
      if (!target || target.userId !== currentUser.id) {
        return { ok: false, error: 'You may only delete your own review.' };
      }
      try {
        await deleteDoc(doc(firestoreDb, 'reviews', reviewId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
      }
      setDbState((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== reviewId) }));
      notify('info', 'Your review was removed.');
      return { ok: true };
    },
    [currentUser, dbState.reviews, notify]
  );

  const adminUpdateReview = useCallback(
    async (reviewId: string, updates: { isFeatured?: boolean; adminReply?: string }): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const updateFields: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.isFeatured !== undefined) updateFields.isFeatured = updates.isFeatured;
      if (updates.adminReply !== undefined) updateFields.adminReply = updates.adminReply.trim();

      try {
        await updateDoc(doc(firestoreDb, 'reviews', reviewId), updateFields);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
      }

      setDbState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                isFeatured: updates.isFeatured ?? r.isFeatured,
                adminReply: updates.adminReply !== undefined ? updates.adminReply.trim() : r.adminReply,
                updatedAt: new Date().toISOString(),
              }
            : r
        ),
      }));
      notify('success', 'Review moderation saved.');
      return { ok: true };
    },
    [currentUser, notify]
  );

  const adminDeleteReview = useCallback(
    async (reviewId: string): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      try {
        await deleteDoc(doc(firestoreDb, 'reviews', reviewId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
      }
      setDbState((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== reviewId) }));
      notify('info', 'Review deleted by administrator.');
      return { ok: true };
    },
    [currentUser, notify]
  );

  // Admin Menu & Categories
  const saveMenuItem = useCallback(
    async (
      item: Omit<MenuItemRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<ActionResult<MenuItemRecord>> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const id = item.id || generateId('menu');
      const isEdit = Boolean(item.id && dbState.menuItems.some((m) => m.id === item.id));
      const payload = stripUndefined({
        id,
        name: item.name.trim(),
        description: item.description.trim(),
        imageUrl: item.imageUrl || '',
        category: item.category,
        priceInr: Number(item.priceInr),
        isAvailable: item.isAvailable,
        dietary: item.dietary,
        isBestseller: item.isBestseller,
        prepTimeMins: Number(item.prepTimeMins),
        updatedAt: serverTimestamp(),
      });

      try {
        if (isEdit) {
          await updateDoc(doc(firestoreDb, 'menuItems', id), payload);
        } else {
          await setDoc(doc(firestoreDb, 'menuItems', id), {
            ...payload,
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `menuItems/${id}`);
      }

      const nowIso = new Date().toISOString();
      const saved: MenuItemRecord = {
        ...item,
        id,
        name: item.name.trim(),
        description: item.description.trim(),
        createdAt: isEdit ? dbState.menuItems.find((m) => m.id === id)?.createdAt || nowIso : nowIso,
        updatedAt: nowIso,
      };
      setDbState((prev) => ({
        ...prev,
        menuItems: isEdit ? prev.menuItems.map((m) => (m.id === id ? saved : m)) : [saved, ...prev.menuItems],
      }));
      notify('success', `${saved.name} saved to Firestore menu.`);
      return { ok: true, data: saved };
    },
    [currentUser, dbState.menuItems, notify]
  );

  const deleteMenuItem = useCallback(
    async (id: string): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      try {
        await deleteDoc(doc(firestoreDb, 'menuItems', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `menuItems/${id}`);
      }
      setDbState((prev) => ({ ...prev, menuItems: prev.menuItems.filter((m) => m.id !== id) }));
      notify('info', 'Menu item deleted.');
      return { ok: true };
    },
    [currentUser, notify]
  );

  const saveCategory = useCallback(
    async (cat: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const id = cat.id || generateId('cat');
      const isEdit = Boolean(cat.id && dbState.categories.some((c) => c.id === cat.id));
      try {
        if (isEdit) {
          await updateDoc(doc(firestoreDb, 'categories', id), { ...cat, id, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(firestoreDb, 'categories', id), {
            ...cat,
            id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
      }
      const nowIso = new Date().toISOString();
      const saved: CategoryRecord = {
        ...cat,
        id,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDbState((prev) => ({
        ...prev,
        categories: isEdit ? prev.categories.map((c) => (c.id === id ? saved : c)) : [...prev.categories, saved],
      }));
      notify('success', `Category "${cat.name}" saved.`);
      return { ok: true };
    },
    [currentUser, dbState.categories, notify]
  );

  const saveTable = useCallback(
    async (table: Omit<TableRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const id = table.id || generateId('tbl');
      const isEdit = Boolean(table.id && dbState.tables.some((t) => t.id === table.id));
      try {
        if (isEdit) {
          await updateDoc(doc(firestoreDb, 'tables', id), { ...table, id, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(firestoreDb, 'tables', id), {
            ...table,
            id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `tables/${id}`);
      }
      const nowIso = new Date().toISOString();
      const saved: TableRecord = { ...table, id, createdAt: nowIso, updatedAt: nowIso };
      setDbState((prev) => ({
        ...prev,
        tables: isEdit ? prev.tables.map((t) => (t.id === id ? saved : t)) : [...prev.tables, saved],
      }));
      notify('success', `Table ${saved.tableNumber} saved.`);
      return { ok: true };
    },
    [currentUser, dbState.tables, notify]
  );

  const saveOffer = useCallback(
    async (offer: Omit<OfferRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const id = offer.id || generateId('off');
      const isEdit = Boolean(offer.id && dbState.offers.some((o) => o.id === offer.id));
      const payload = stripUndefined({
        ...offer,
        id,
        code: offer.code.trim().toUpperCase(),
        updatedAt: serverTimestamp(),
      });
      try {
        if (isEdit) {
          await updateDoc(doc(firestoreDb, 'offers', id), payload);
        } else {
          await setDoc(doc(firestoreDb, 'offers', id), { ...payload, createdAt: serverTimestamp() });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `offers/${id}`);
      }
      const nowIso = new Date().toISOString();
      const saved: OfferRecord = {
        ...offer,
        id,
        code: offer.code.trim().toUpperCase(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDbState((prev) => ({
        ...prev,
        offers: isEdit ? prev.offers.map((o) => (o.id === id ? saved : o)) : [saved, ...prev.offers],
      }));
      notify('success', `Offer ${saved.code} saved.`);
      return { ok: true };
    },
    [currentUser, dbState.offers, notify]
  );

  const deleteOffer = useCallback(
    async (id: string): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      try {
        await deleteDoc(doc(firestoreDb, 'offers', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `offers/${id}`);
      }
      setDbState((prev) => ({ ...prev, offers: prev.offers.filter((o) => o.id !== id) }));
      notify('info', 'Offer removed.');
      return { ok: true };
    },
    [currentUser, notify]
  );

  const saveInventoryItem = useCallback(
    async (
      item: Omit<InventoryRecord, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'> & { id?: string }
    ): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const id = item.id || generateId('inv');
      const isEdit = Boolean(item.id && dbState.inventory.some((i) => i.id === item.id));
      const payload = {
        ...item,
        id,
        updatedBy: currentUser.name,
        updatedAt: serverTimestamp(),
      };
      try {
        if (isEdit) {
          await updateDoc(doc(firestoreDb, 'inventory', id), payload);
        } else {
          await setDoc(doc(firestoreDb, 'inventory', id), { ...payload, createdAt: serverTimestamp() });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `inventory/${id}`);
      }
      const nowIso = new Date().toISOString();
      const saved: InventoryRecord = {
        ...item,
        id,
        updatedBy: currentUser.name,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDbState((prev) => ({
        ...prev,
        inventory: isEdit ? prev.inventory.map((i) => (i.id === id ? saved : i)) : [saved, ...prev.inventory],
      }));
      notify('success', `Inventory record for ${saved.ingredientName} saved.`);
      return { ok: true };
    },
    [currentUser, dbState.inventory, notify]
  );

  const adjustInventoryQty = useCallback(
    async (id: string, delta: number): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const target = dbState.inventory.find((i) => i.id === id);
      if (!target) return { ok: false, error: 'Item not found.' };
      const nextQty = Math.max(0, Number((target.quantity + delta).toFixed(2)));
      try {
        await updateDoc(doc(firestoreDb, 'inventory', id), {
          quantity: nextQty,
          updatedBy: currentUser.name,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `inventory/${id}`);
      }
      setDbState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === id ? { ...i, quantity: nextQty } : i)),
      }));
      return { ok: true };
    },
    [currentUser, dbState.inventory]
  );

  const deleteInventoryItem = useCallback(
    async (id: string): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      try {
        await deleteDoc(doc(firestoreDb, 'inventory', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `inventory/${id}`);
      }
      setDbState((prev) => ({ ...prev, inventory: prev.inventory.filter((i) => i.id !== id) }));
      notify('info', 'Inventory item deleted.');
      return { ok: true };
    },
    [currentUser, notify]
  );

  const updateRestaurantSettings = useCallback(
    async (updates: Partial<RestaurantSettingsRecord>): Promise<ActionResult> => {
      if (currentUser?.role !== 'ADMIN') return { ok: false, error: 'Admin access required.' };
      const nextSettings: RestaurantSettingsRecord = {
        ...dbState.restaurantSettings,
        ...updates,
        id: 'primary',
        updatedAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(firestoreDb, 'restaurantSettings', 'primary'), {
          ...nextSettings,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'restaurantSettings/primary');
      }
      setDbState((prev) => ({ ...prev, restaurantSettings: nextSettings }));
      notify('success', 'Venue settings saved to Cloud Firestore.');
      return { ok: true };
    },
    [currentUser, dbState.restaurantSettings, notify]
  );

  return (
    <RestaurantContext.Provider
      value={{
        db: dbState,
        isReady,
        isFirestoreSeeded,
        firebaseUser,
        currentUser,
        cart,
        vouchers,
        toasts,
        notify,
        dismissToast,
        signInWithGoogle,
        login,
        registerCustomer,
        resetPassword,
        resendVerificationEmail,
        refreshAuthUser,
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
        seedFirestoreSampleData,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) throw new Error('useRestaurant must be used inside RestaurantProvider');
  return ctx;
}
