export type UserRole = 'CUSTOMER' | 'ADMIN';

export type MembershipTier = 'Bronze' | 'Silver' | 'Gold' | 'Black Reserve';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash?: string;
  role: UserRole;
  loyaltyPoints: number;
  lifetimePoints: number;
  referralCode: string;
  referredBy?: string;
  dietaryPreference?: 'All' | 'Veg' | 'Non-Veg';
  savedAddress?: string;
  createdAt: string;
  updatedAt: string;
}

export type CategoryName =
  | 'Starters'
  | 'Main Course'
  | 'Indian Cuisine'
  | 'Continental'
  | 'Chinese'
  | 'Desserts'
  | 'Beverages'
  | 'Special Menu';

export interface CategoryRecord {
  id: string;
  name: CategoryName | string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DietaryType = 'Veg' | 'Non-Veg';

export interface MenuItemRecord {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  category: string;
  priceInr: number;
  isAvailable: boolean;
  dietary: DietaryType;
  isBestseller: boolean;
  prepTimeMins: number;
  createdAt: string;
  updatedAt: string;
}

export type OrderType = 'Dine-In' | 'Takeaway';
export type PaymentOption = 'Pay at Restaurant' | 'Cash on Delivery';

export type OrderStatus =
  | 'Order Received'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Completed'
  | 'Cancelled';

export interface OrderItemLine {
  menuItemId: string;
  name: string;
  category: string;
  priceInr: number;
  quantity: number;
  dietary: DietaryType;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  orderType: OrderType;
  tableNumber?: string;
  deliveryAddress?: string;
  paymentMethod: PaymentOption;
  paymentStatus: 'Pending Payment at Venue' | 'Pay on Delivery' | 'Settled at Venue';
  items: OrderItemLine[];
  subtotalInr: number;
  taxInr: number;
  discountInr: number;
  loyaltyPointsRedeemed: number;
  appliedOfferCode?: string;
  totalInr: number;
  status: OrderStatus;
  loyaltyCredited: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ReservationStatus = 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed';

export interface TableRecord {
  id: string;
  tableNumber: string;
  zone: 'Main Dining' | 'Highbar Lounge' | 'Private Booth' | 'Chef Counter';
  capacity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationRecord {
  id: string;
  reservationCode: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  guests: number;
  tableId: string;
  tableNumber: string;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
}

export type OfferType = 'Weekly Offer' | 'Festival Promotion' | 'Discount Campaign' | 'Member Exclusive';

export interface OfferRecord {
  id: string;
  title: string;
  code: string;
  description: string;
  type: OfferType;
  discountPercent?: number;
  flatDiscountInr?: number;
  minOrderInr: number;
  expiryDate: string; // YYYY-MM-DD
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type LoyaltyTransactionType = 'Earned' | 'Redeemed' | 'Referral Bonus' | 'Adjustment';

export interface LoyaltyTransactionRecord {
  id: string;
  userId: string;
  type: LoyaltyTransactionType;
  points: number; // positive for credit, negative for redemption
  description: string;
  relatedOrderId?: string;
  rewardId?: string;
  createdAt: string;
}

export interface LoyaltyRewardCatalogItem {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  discountInr: number;
  minOrderInr: number;
}

export interface ReviewRecord {
  id: string;
  userId: string;
  customerName: string;
  overallRating: number; // 1-5
  foodRating: number; // 1-5
  serviceRating: number; // 1-5
  comment: string;
  suggestion?: string;
  isFeatured: boolean;
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryRecord {
  id: string;
  ingredientName: string;
  category: 'Proteins' | 'Produce' | 'Spices & Dry' | 'Dairy' | 'Bar & Spirits' | 'Packaging';
  quantity: number;
  unit: 'kg' | 'L' | 'pcs' | 'bottles' | 'packs';
  minStockLevel: number;
  supplier: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantSettingsRecord {
  id: 'primary';
  brandName: string;
  tagline: string;
  address: string;
  googleMapsUrl: string;
  phone: string;
  email: string;
  openingHours: string;
  instagramUrl: string;
  facebookUrl: string;
  whatsappNumber: string;
  taxRatePercent: number;
  loyaltyEarnDivisorInr: number; // e.g., 1 pt per ₹20 spent
  updatedAt: string;
}

export interface TableLockRecord {
  lockId: string;
  date: string;
  timeSlot: string;
  tableId: string;
  reservationId: string;
  userId: string;
  createdAt: string;
}

export interface CartItem {
  menuItem: MenuItemRecord;
  quantity: number;
}

export interface DatabaseState {
  users: UserRecord[];
  categories: CategoryRecord[];
  menuItems: MenuItemRecord[];
  tables: TableRecord[];
  tableLocks: TableLockRecord[];
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  offers: OfferRecord[];
  loyaltyTransactions: LoyaltyTransactionRecord[];
  reviews: ReviewRecord[];
  inventory: InventoryRecord[];
  restaurantSettings: RestaurantSettingsRecord;
}
