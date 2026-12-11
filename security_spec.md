# HARSH HIGHBAR Firestore Security Specification

## 1. Data Invariants
1. **No Self-Elevated Admin**: A user creating `/users/{userId}` can ONLY set `role: 'CUSTOMER'`, `loyaltyPoints <= 25`, and `lifetimePoints <= 25` (unless already `isAdmin()`). Customers can never mutate `role`, `loyaltyPoints`, `lifetimePoints`, or `referralCode` on arbitrary updates; point deduction for voucher redemption is strictly gated with `incoming().loyaltyPoints == existing().loyaltyPoints - voucherCost` alongside atomic `existsAfter(/vouchers/...)`.
2. **PII Isolation**: `/users/{userId}`, `/orders/{orderId}`, and `/reservations/{reservationId}` contain email, phone, and address PII. Only the document owner (`userId == request.auth.uid`) or `isAdmin()` may read (`get` or `list`) them.
3. **Atomic Anti-Double-Booking**: Creating a reservation requires atomically creating `/tableLocks/{lockId}` in the same write batch (`!exists(lock)`), where `/tableLocks` contains zero PII so availability checks work safely without leaking guest details.
4. **Verified Ownership on Reviews**: Only the review author (`existing().userId == request.auth.uid`) can edit or delete their review, and authors cannot set `isFeatured` or `adminReply`.
5. **Admin-Only Catalog & Inventory**: `/menuItems`, `/categories`, `/tables`, `/offers`, `/inventory`, and `/restaurantSettings` are writable ONLY by verified administrators (`isAdmin()`). `/inventory` is readable ONLY by verified administrators.
6. **Strict Timestamp Integrity**: All `createdAt` and `updatedAt` timestamps on client writes must match `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Privilege Escalation on Registration**: Customer creates `/users/{uid}` with `role: 'ADMIN'`.
2. **Self-Awarding Loyalty Points**: Customer updates `/users/{uid}` setting `loyaltyPoints: 99999`.
3. **Shadow Field Injection**: Customer creates `/orders/{id}` with extra ghost field `isPaid: true` or `adminOverride: true`.
4. **Cross-User Order Snooping**: Customer A queries `list` on `/orders` without `where('userId', '==', uid)` or attempts `get` on Customer B's order.
5. **Cross-User Reservation Hijack**: Customer A attempts `update` or `delete` on Customer B's reservation.
6. **Review Impersonation**: Customer A creates `/reviews/{id}` with `userId: 'customerB'` or tries to edit Customer B's review.
7. **Unauthorized Review Featuring**: Customer updates own review adding `isFeatured: true` or `adminReply: 'Great!'`.
8. **Order Status Spoofing**: Customer creates `/orders/{id}` with `status: 'Completed'` and `loyaltyCredited: true`.
9. **Double-Booking Collision**: Customer creates `/tableLocks/{existingLockId}` for an already booked table slot.
10. **Menu Tampering**: Customer attempts `update` on `/menuItems/{id}` setting `priceInr: 1`.
11. **Inventory Exfiltration**: Customer attempts `get` or `list` on `/inventory`.
12. **Unverified Admin Email Spoof**: Token with `email == 'coolsid0111@gmail.com'` and `email_verified == false` attempts admin write.
