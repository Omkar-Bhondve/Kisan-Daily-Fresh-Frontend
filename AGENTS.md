# KisanDailyFresh — Frontend Agent Context

> **READ THIS FIRST.** This file is the single source of truth for any AI agent working on this project. Read it fully before touching any code. It replaces the need for the user to re-explain context every session.

---

## 1. Project Overview

**App Name:** KisanDailyFresh (also referred to as "Kisan Fresh" or "KKisan")
**Type:** React 18 e-commerce frontend (SPA)
**Purpose:** A fresh grocery / dairy delivery app for Indian customers. Users can browse products, add to cart, subscribe to recurring deliveries, checkout via Cashfree payment gateway, and manage their orders, addresses, wishlist and subscriptions.
**Live API:** `https://kisandailyfresh.in` (production backend)
**Tech Stack:**
- React 18 + React Router v6
- Zustand v4 (global state, sliced pattern)
- Tailwind CSS v3 + vanilla CSS (`index.css`)
- MUI v9 (selective component usage)
- react-hot-toast (notifications)
- react-icons v5
- Swiper v12 (carousels)
- GSAP v3 (animations)
- Cashfree JS (payment gateway)
- CRA (Create React App) — `react-scripts 5`

---

## 2. Environment & Running the App

```bash
# Install deps (already done)
npm install

# Start dev server (CRA, port 3000)
npm start

# Production build
npm run build
```

**Environment variables** (`.env` at project root):
```
REACT_APP_API_URL=https://kisandailyfresh.in
REACT_APP_CF_ENV=sandbox   # 'sandbox' or 'production' for Cashfree
```

**Dev proxy:** `src/setupProxy.js` proxies `/api/*` calls to `https://kisandailyfresh.in` during local dev so CORS is bypassed automatically.

---

## 3. Project Structure

```
kisanfrontend22jully/
├── public/
├── src/
│   ├── App.js              ← Root router & layout (Header + Footer + Routes)
│   ├── index.js            ← ReactDOM entry
│   ├── index.css           ← Global styles + Tailwind directives
│   │
│   ├── components/         ← Shared/reusable UI components
│   │   ├── Header.js               ← Main header (imports Header/ sub-components)
│   │   ├── Header/                 ← Header sub-components
│   │   │   ├── CartButton.js
│   │   │   ├── CategoryDropdown.js
│   │   │   ├── HeaderStrip.js      ← Top promo strip
│   │   │   ├── LocationSelector.js ← Pincode/area picker
│   │   │   ├── SearchBar.js        ← Live search with dropdown
│   │   │   ├── UserProfile.js      ← Auth-aware profile menu
│   │   │   └── WishlistNavButton.js
│   │   ├── AuthModal.js            ← Login/Register modal (OTP + password flows)
│   │   ├── BannerCarousel.js       ← Home page hero banners (Swiper)
│   │   ├── Categories.js           ← Category grid
│   │   ├── FeaturedDeals.js        ← Featured product deals section
│   │   ├── Footer.js
│   │   ├── Loader.js               ← Spinner/loading component
│   │   ├── ProductGrid.js          ← Generic product grid wrapper
│   │   ├── PromoStrip.js           ← Animated promo banner strip
│   │   ├── ScrollToTop.js          ← Resets scroll on route change
│   │   ├── Products/               ← Product-specific reusable components
│   │   │   ├── ProductCard.js          ← Main product card (add to cart, variants, wishlist)
│   │   │   ├── ProductDetailView.js    ← Full product detail UI
│   │   │   ├── CategoryCard.js
│   │   │   ├── CategorySidebar.js      ← Left sidebar category filter
│   │   │   ├── SlotDropdown.js         ← Delivery slot picker
│   │   │   ├── SortDropdown.js
│   │   │   ├── TopPriorityProducts.js
│   │   │   ├── WishlistButton.js
│   │   │   └── RelatedProductsSection.js
│   │   └── ... (AppDownload, Features, Hero, HowItWorks, Newsletter, Testimonials, WhyChooseUs)
│   │
│   ├── pages/              ← Page-level components (one per route)
│   │   ├── Home.js
│   │   ├── About.js
│   │   ├── ContactUs.js
│   │   ├── PrivacyPolicy.js        ← Also handles /terms-and-conditions, /refund-policy
│   │   ├── CashfreeReturn.js       ← Payment gateway return handler (/payment/return)
│   │   ├── SubscriptionMandateReturn.js ← Subscription mandate return
│   │   ├── Products/
│   │   │   ├── ProductsPage.js     ← Product listing + filter
│   │   │   └── ProductDetailPage.js ← Product detail (/product/:productSlug)
│   │   ├── Cart/
│   │   │   ├── CartPage.js         ← Full cart page
│   │   │   └── components/         ← CartAddressCard, CartBillingSummary, CartDeliveryOptions, CartProductsList, CartStickyFooter
│   │   ├── Checkout/
│   │   │   ├── CheckoutPage.js     ← Multi-step checkout orchestrator
│   │   │   ├── StepIndicator.js
│   │   │   ├── OrderSummary.js
│   │   │   ├── OrderConfirmed.js   ← Success screen after payment
│   │   │   └── steps/              ← AddressStep.js, DeliveryStep.js, PaymentStep.js, ReviewStep.js
│   │   ├── Account/
│   │   │   ├── AccountPage.js      ← Account shell with sidebar nav (nested routes)
│   │   │   └── sections/
│   │   │       ├── ProfileSection.js
│   │   │       ├── OrdersSection.js
│   │   │       ├── ReturnsSection.js
│   │   │       ├── TrackOrderSection.js    ← Very large (38KB) — full order tracking UI
│   │   │       ├── WishlistSection.js
│   │   │       ├── AddressesSection.js
│   │   │       ├── SubscriptionsSection.js ← Recurring delivery subscriptions (22KB)
│   │   │       ├── ReferralSection.js
│   │   │       ├── NotificationsSection.js
│   │   │       └── HelpSection.js
│   │   └── TrackOrder/             ← Standalone track order pages
│   │       ├── TrackOrderPage.js
│   │       ├── OrderDetailCard.js
│   │       ├── OrderHistoryList.js
│   │       ├── OrderTimeline.js
│   │       ├── ReturnRefundModal.js
│   │       └── trackOrderConstants.js
│   │
│   ├── store/              ← Zustand global state
│   │   ├── useStore.js     ← Single store combining all slices + persist middleware
│   │   └── slices/
│   │       ├── authSlice.js          ← user, isAuthenticated, login, logout, register, checkAuth, fetchProfile, updateProfile
│   │       ├── cartSlice.js          ← cart[], addToCart, removeFromCart, updateQty, fetchCart, mergeGuestCartOnLogin
│   │       ├── productsSlice.js      ← products[], fetchProducts
│   │       ├── productDetailSlice.js ← Single product detail
│   │       ├── categoriesSlice.js    ← categories[], fetchCategories
│   │       ├── searchSlice.js        ← searchQuery, search results
│   │       ├── wishlistSlice.js      ← wishlist[], fetchWishlist, toggleWishlist
│   │       ├── addressesSlice.js     ← addresses[], CRUD actions
│   │       ├── ordersSlice.js        ← orders[], fetchOrders, fetchOrderDetail
│   │       ├── checkoutSlice.js      ← Checkout step state
│   │       ├── paymentSlice.js       ← Payment session state
│   │       ├── notificationsSlice.js
│   │       ├── otpAuthSlice.js       ← OTP login flow
│   │       ├── bannersSlice.js       ← Home page banners
│   │       ├── subscriptionsSlice.js ← Recurring subscriptions (large - 21KB)
│   │       └── returnsSlice.js       ← Returns & refund requests
│   │
│   ├── context/
│   │   └── AppContext.js   ← Legacy React context (mostly superseded by Zustand)
│   │
│   ├── utils/
│   │   ├── api.js                  ← API_URL, buildApiUrl(), buildAssetUrl() — PRIMARY API HELPERS
│   │   ├── apiFetch.js             ← apiFetch() — central authenticated fetch wrapper
│   │   ├── cookies.js              ← getCookie(), setCookie(), deleteCookie()
│   │   ├── cartItem.js             ← Cart item normalisation helpers
│   │   ├── cartTotals.js           ← Cart total calculation
│   │   ├── cashfree.js             ← Cashfree SDK helpers
│   │   ├── invoiceGenerator.js     ← PDF invoice generation (51KB)
│   │   ├── invoiceLogo.js          ← Base64 logo for invoices (477KB - DO NOT EDIT)
│   │   ├── normalizeProductCard.js ← Normalises varying API product shapes
│   │   ├── productSlug.js          ← Slug generation/parsing for product URLs
│   │   ├── matchesProductSearch.js ← Client-side search match helper
│   │   ├── usePincodeCheck.js      ← Custom hook for pincode/serviceability checks
│   │   └── useBodyScrollLock.js    ← Custom hook — locks body scroll for modals
│   │
│   └── data/               ← Static mock / fallback data
│       ├── banners.json
│       ├── categories.json
│       ├── products.json
│       └── mockOrders.js
│
├── AGENTS.md               ← THIS FILE — AI agent context
├── .env                    ← Environment variables
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

---

## 4. Routing Map

| URL Pattern | Component |
|---|---|
| `/` | `Home.js` |
| `/products` | `ProductsPage.js` |
| `/products/:categoryId` | `ProductsPage.js` |
| `/product/:productSlug` | `ProductDetailPage.js` |
| `/cart` | `CartPage.js` |
| `/checkout` | `CheckoutPage.js` |
| `/payment/return` | `CashfreeReturn.js` |
| `/subscription/mandate/return` | `SubscriptionMandateReturn.js` |
| `/contact` | `ContactUs.js` |
| `/about` | `About.js` |
| `/privacy-policy` | `PrivacyPolicy.js` |
| `/policy/:policyType` | `PrivacyPolicy.js` |
| `/account` | `AccountPage.js` (nested shell) |
| `/account/profile` | `ProfileSection.js` |
| `/account/orders` | `OrdersSection.js` |
| `/account/returns` | `ReturnsSection.js` |
| `/account/track` | `TrackOrderSection.js` |
| `/account/wishlist` | `WishlistSection.js` |
| `/account/subscriptions` | `SubscriptionsSection.js` |
| `/account/referral` | `ReferralSection.js` |
| `/account/addresses` | `AddressesSection.js` |
| `/account/notifications` | `NotificationsSection.js` |
| `/account/help` | `HelpSection.js` |

---

## 5. State Management (Zustand)

Single store via `src/store/useStore.js` — combines 16 slices with `persist` middleware.

### Persisted to localStorage (key: `kissanfresh-storage`):
- `cart`, `cart_count`, `cart_total`, `cart_gst_total`
- `notifications`, `buyNowItem`

### NOT persisted (re-fetched on app load):
- `user`, `isAuthenticated` — re-validated via `checkAuth()` using the `authToken` cookie on every load.

### How to consume store:
```js
import useStore from '../store/useStore';

const MyComponent = () => {
  const cart = useStore(s => s.cart);
  const addToCart = useStore(s => s.addToCart);
};
```

### Key store actions by domain:
| Domain | Key Actions |
|---|---|
| Auth | `login`, `logout`, `register`, `checkAuth`, `fetchProfile`, `updateProfile` |
| Cart | `addToCart`, `removeFromCart`, `updateCartQty`, `fetchCart`, `mergeGuestCartOnLogin` |
| Products | `fetchProducts`, `fetchProductDetail` |
| Categories | `fetchCategories` |
| Wishlist | `fetchWishlist`, `toggleWishlist` |
| Addresses | `fetchAddresses`, `addAddress`, `updateAddress`, `deleteAddress` |
| Orders | `fetchOrders`, `fetchOrderDetail` |
| Wallet | `fetchWallet` |
| Returns | `fetchReturns`, `createReturn` |
| Search | `setSearchQuery`, `fetchSearchResults` |
| OTP | `sendOtp`, `verifyOtp` |

---

## 6. API & Authentication

### Base URL
```js
// src/utils/api.js
export const API_URL = process.env.REACT_APP_API_URL || 'https://kisandailyfresh.in';
```

### Auth Token
- Stored in browser cookie: `authToken` (JWT, expires in 7 days)
- Managed by `src/utils/cookies.js`
- Sent as `Authorization: Bearer <token>` header on all authenticated requests

### Making API calls (preferred pattern)
```js
import { apiFetch } from '../utils/apiFetch';

// GET (authenticated by default)
const data = await apiFetch('/api/v1/customer/profile');

// POST with body
const result = await apiFetch('/api/v1/cart/add', {
  method: 'POST',
  body: { product_id: 123, qty: 1 }
});

// Unauthenticated
const res = await apiFetch('/api/v1/products', { auth: false });
```

### Common API Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/auth/login` | POST | Email/password login |
| `/auth/register` | POST | Register new user |
| `/api/v1/customer/profile` | GET / PATCH | Get or update profile |
| `/api/v1/customer/cart` | GET | Fetch server cart |
| `/api/v1/customer/cart/add` | POST | Add item to cart |
| `/api/v1/customer/cart/update` | PUT | Update cart qty |
| `/api/v1/customer/cart/remove` | DELETE | Remove cart item |
| `/api/v1/customer/products/check-stock` | POST | Check cart item stock for a delivery address or location |
| `/api/v1/customer/wishlist` | GET / POST / DELETE | Wishlist |
| `/api/v1/customer/orders` | GET | Order history |
| `/api/v1/customer/addresses` | GET / POST / PUT / DELETE | Address CRUD |
| `/api/v1/customer/subscriptions` | GET | Subscriptions |
| `/api/v1/customer/returns` | GET / POST | Returns |
| `/api/v1/chatbot/session/init` | POST | Start a customer support chat session |
| `/api/v1/chatbot/message` | POST | Send a chat message or quick-option selection |
| `/api/v1/chatbot/transfer` | POST | Hand off a support chat to WhatsApp |
| `/api/v1/products` | GET | Product listing |
| `/api/v1/categories` | GET | Categories |

---

## 7. Payment Integration (Cashfree)

- **Library:** `@cashfreepayments/cashfree-js`
- **Helper:** `src/utils/cashfree.js`
- **Return URL:** `/payment/return` → `CashfreeReturn.js`
- **Mandate return:** `/subscription/mandate/return` → `SubscriptionMandateReturn.js`
- **Environment:** Controlled by `REACT_APP_CF_ENV`: `sandbox` or `production`

---

## 8. Key Patterns & Conventions

### Guest Cart
- Guests: local-storage cart under key `kkisan_guest_cart`
- On login: `mergeGuestCartOnLogin()` merges guest cart into server cart and clears localStorage

### Product Normalisation
- API returns products in varying shapes. Always use `normalizeProductCard()` from `src/utils/normalizeProductCard.js` before rendering a `ProductCard`.

### Asset URLs
- Always use `buildAssetUrl(path)` from `src/utils/api.js` for product images. Handles relative paths, absolute URLs, JSON arrays, and various API shapes.

### Slug-based product URLs
- Use `src/utils/productSlug.js` helpers to generate/parse product slugs for URLs.

### Toast notifications
```js
import toast from 'react-hot-toast';
toast.success('Added to cart!');
toast.error('Something went wrong');
```

### Scroll locking (modals)
- Use `useBodyScrollLock()` from `src/utils/useBodyScrollLock.js` in any modal/drawer.

### Pincode serviceability
- Use `usePincodeCheck()` from `src/utils/usePincodeCheck.js`.

---

## 9. Styling

- **Tailwind CSS v3** is the primary styling system. Config at `tailwind.config.js`.
- **Global CSS** at `src/index.css` — includes Tailwind directives and custom utility classes.
- **MUI v9** is used selectively for complex components (dialogs, etc). Use carefully.
- Custom class `clip-x-only` prevents horizontal overflow — applied to app root in `App.js`.

---

## 10. Important Files — Do Not Break

| File | Why Critical |
|---|---|
| `src/store/useStore.js` | Combines all slices. New slice must be registered here. |
| `src/utils/api.js` | All API URL construction flows through here. |
| `src/utils/apiFetch.js` | Central auth-aware fetch. Change with care. |
| `src/utils/cookies.js` | Auth token storage. Changing encoding logs out users. |
| `src/utils/invoiceLogo.js` | 477KB base64 — never edit, avoid unnecessary imports. |
| `src/App.js` | All route definitions live here. |
| `.env` | API base URL — changes affect all API calls. |

---

## 11. Known Technical Decisions & Gotchas

1. **`user` and `isAuthenticated` are NOT persisted** — re-validated from `authToken` cookie via `checkAuth()` in `App.js` on every load. Prevents stale profile data.
2. **Duplicate `buildApiUrl` / `buildAssetUrl`** — exist in both `api.js` and `apiFetch.js`. Slices use `api.js`; prefer `apiFetch.js` for new code.
3. **README.md has unresolved git merge conflicts** — ignore it. This `AGENTS.md` is the real documentation.
4. **`src/context/AppContext.js`** is legacy — largely superseded by Zustand. Do not add new state there.
5. **`DeliverySlotPicker.js`** in `/components` is a stub (55 bytes) — actual slot picking is in `Products/SlotDropdown.js`.
6. **Tokens are stored without `encodeURIComponent`** — old corrupted tokens with `%` are auto-cleaned in `checkAuth()`.

---

## 12. How to Add New Features

### New Page
1. Create `src/pages/FeatureName/FeatureName.js`
2. Add route in `src/App.js`
3. If state needed, create a slice (see below) and register it in `useStore.js`

### New Zustand Slice
```js
// src/store/slices/exampleSlice.js
import { buildApiUrl } from '../../utils/api';
import { getCookie } from '../../utils/cookies';

export const createExampleSlice = (set, get) => ({
  items: [],
  items_loading: false,
  items_error: null,

  fetchItems: async () => {
    set({ items_loading: true, items_error: null });
    try {
      const token = getCookie('authToken');
      const res = await fetch(buildApiUrl('/api/v1/example'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || data.success === false) throw new Error(data.message);
      set({ items: data.data || [], items_loading: false });
    } catch (err) {
      set({ items_error: err.message, items_loading: false });
    }
  },
});
```

Then add `...createExampleSlice(set, get),` inside `useStore.js`.

---

*Last updated: October 2026. Keep this file up to date when major architecture changes are made.*
