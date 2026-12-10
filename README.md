# CoachDesk — Coaching Institute & Home Tutor Fee + Test Manager

Built with **React Native + Expo (SDK 58, New Architecture, JavaScript)** and **Expo Router**.

## Architecture
- **Routing & Navigation**: File-based routing via `expo-router` (`app/_layout.js`, `app/(tabs)/_layout.js`, and modal/stack routes).
- **State & Sync**:
  - **TanStack Query (`@tanstack/react-query`)**: Caching, derived summaries, optimistic updates, and query invalidation (`src/hooks/useInstituteData.js`).
  - **Zustand + AsyncStorage (`src/store/useAppStore.js`)**: Offline-first persisted store with automatic FIFO sync queue (`src/services/offlineQueue.js`) driven by `@react-native-community/netinfo`.
- **Forms & Validation**: `react-hook-form` + `zod` + `@hookform/resolvers` (`src/validation/schemas.js`).
- **Design System**: High-contrast, one-handed StyleSheet tokens (`src/theme/tokens.js`) with `>=48dp` touch targets.

## Core MVP Flows
1. **Quick Onboarding & Batch Setup** (`app/onboarding.js`): Enter tutor/institute name, UPI ID, add 1–2 initial batches with monthly/quarterly fee rules, then cleanly request notification permission.
2. **Student Roster** (`app/(tabs)/students.js`): Searchable student directory with batch filters and `Paid` / `Due` / `Overdue` status badges.
3. **2-Tap Daily Attendance** (`app/(tabs)/attendance.js`): Everyone defaults to Present; tap to toggle Absent, Save, and send 1-tap WhatsApp Absent Alerts.
4. **Fee Ledger & Reminders** (`app/(tabs)/fees.js`, `app/receipt-modal.js`): Mark Cash/UPI payments, show live dynamic UPI QR code (`upi://pay`), export PDF receipts/monthly statements (`expo-print` + `expo-sharing`), and send WhatsApp fee reminders.
5. **Simple MCQ Test & Scorecard** (`app/(tabs)/tests.js`, `app/test-form.js`, `app/test-scores.js`): Create tests, grade students quickly, and share PDF or WhatsApp scorecards.
6. **Paywall & Subscriptions** (`app/paywall.js`): Free tier (up to 15 students / 1 batch) with RevenueCat (`react-native-purchases`) Monthly/Annual upgrade and Restore Purchases.

## Setup & Play Store Launch Checklist
1. **Install & Run**:
   ```bash
   npm install --legacy-peer-deps
   npx expo start
   ```
2. **Firebase Setup**:
   - Copy `.env.example` to `.env` and fill `EXPO_PUBLIC_FIREBASE_*` keys.
   - Add Android `google-services.json` (and `android.googleServicesFile` in `app.json`) before building native APKs/AABs with EAS.
3. **RevenueCat Setup**:
   - Create `coachdesk_pro_monthly` & `coachdesk_pro_annual` products in Google Play Console and map them to the `pro` entitlement in RevenueCat.
   - Set `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` in `.env`.
   - Build a development/production binary via `eas build -p android` (native Play Billing requires a dev/release build, not Expo Go).
4. **Real-Device QA (Phase 4)**:
   - Use **Settings → Simulate Airplane / Offline Mode** to verify offline writes and automatic sync recovery.
   - Verify WhatsApp fallback (`Share.share` sheet) on devices without WhatsApp installed, and UPI QR fallback if no UPI app is installed.
