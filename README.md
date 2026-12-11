# HARSH HIGHBAR

Full-stack restaurant management and customer experience web application built with React, TypeScript, Tailwind CSS, Firebase Authentication, and Cloud Firestore.

## Features

- **Customer Experience**: Luxury dark-charcoal and gold storefront, searchable digital menu across 8 categories, online food ordering (Dine-In & Takeaway with GST calculation and Pay at Restaurant / Cash on Delivery options), table reservations with atomic anti-double-booking locks, loyalty points & voucher redemption, promotional campaigns, and guest reviews.
- **Authentication & RBAC**: Firebase Google Sign-In and Email/Password authentication with protected customer and administrator routes.
- **Administrator Console**: Live Firestore-computed KPIs and charts (daily/weekly/monthly revenue, customer growth, category breakdown, popular dishes), menu & category CRUD, order status workflow with automatic loyalty crediting on completion, reservation & table management, offers & promotions, inventory tracking with low-stock alerts, review moderation, and editable venue settings.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on port 3000:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Firebase Configuration

- Client configuration is stored in `firebase-applet-config.json`.
- Firestore security rules are defined in `firestore.rules` and modeled in `firebase-blueprint.json`.
- To allow Email/Password sign-in in addition to Google Sign-In, enable the **Email/Password** provider in the Firebase Console under **Authentication → Sign-in method**.
