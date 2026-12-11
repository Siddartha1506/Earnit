# EarnIt — Turn What You Have Into What You Earn

EarnIt is a mobile-first, hyperlocal peer-to-peer marketplace built for **Koratla, Telangana** (and adaptable to any neighborhood) where neighbors earn income by renting out **any item** they own or offering **any skill** they have—all in one place.

---

## Key Differentiators

1. **Items & Skills Together**: Rent a DSLR, car, party speaker, or ladder—or book a photographer, driver, home cook, or electrician—within the same app.
2. **"Item only" vs "Item + Owner"**: Owners can offer both self-use and assisted pricing on the same listing (e.g., *Swift Car only ₹1,500/day* vs *Car + Driver ₹2,500/day*).
3. **Trust Shield Protection**: Visual 4-step lifecycle (`Deposit held -> Handover photo -> Return photo -> Deposit refunded`) backed by condition photos uploaded to Supabase Storage.
4. **Multi-Owner Cart**: Book items and skills from multiple neighbors in one cart with a single checkout and automatic breakdown (Rental + Refundable Deposit + 5% Platform Fee).
5. **Earnings Estimator**: Live monthly earnings calculator (`price × 8 days/month`) on the Add Listing flow and Owner Hub.
6. **Local-First Discovery**: Uses Browser Geolocation (falling back to Koratla `18.8167, 78.7167`), `nearby_listings` PostGIS/SQL RPC with 2 / 5 / 10 km radius filters, and an interactive Leaflet + OpenStreetMap view.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 + custom shadcn/ui-inspired components (`Poppins` font, `#0F9D58` green, `#FFB300` amber, `#FAFAF7` warm cream)
- **Backend / Realtime / Storage**: Supabase (Auth, PostgreSQL, `nearby_listings` RPC, Realtime subscriptions, `"photos"` Storage bucket)
- **Maps**: Leaflet + OpenStreetMap
- **Payments**: Razorpay Test Mode (automatic fallback to a realistic simulated checkout if keys are omitted)
- **Optional AI Smart Search**: Claude API server route (`/api/smart-search`) hidden gracefully if `ANTHROPIC_API_KEY` is omitted

---

## Setup Steps

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and add your Supabase project keys:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   # Optional for seed script if email confirmation is turned on:
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

3. **Run the seed script** (adds 8 Koratla users, 30 listings, 15 reviews, and 3 sample bookings):
   ```bash
   npm run seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Used by `scripts/seed.ts` to auto-confirm demo users |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Optional | Enables Razorpay Test Mode; falls back to realistic simulation if omitted |
| `ANTHROPIC_API_KEY` | Optional | Enables server-side Claude AI Smart Search; hidden if omitted |

---

## Folder Structure

```text
app/
  api/
    bookings/route.ts               # Server-validated multi-owner booking creation
    bookings/[id]/action/route.ts   # Owner accept, decline, handover & return photo actions
    checkout/razorpay/route.ts      # Razorpay test order creation / simulation fallback
    reviews/route.ts                # 1–5 star review submission
    smart-search/route.ts           # Optional Claude natural-language matcher
  add/page.tsx                      # Create listing + live earnings estimator + photo upload
  bookings/page.tsx                 # Customer & Owner tabs + Realtime Trust Shield timeline
  cart/page.tsx                     # Multi-owner cart + date range + checkout
  dashboard/page.tsx                # Owner Hub (earned total, active listings, estimator)
  listings/[id]/page.tsx            # Listing detail, OptionSelector, Trust Shield, reviews
  login/page.tsx                    # Splash, Email/Password & Phone OTP, demo quick-fill
  profile/page.tsx                  # Profile editor, My Listings, EN / TE / HI toggle
  search/page.tsx                   # Dedicated search & map exploration
  page.tsx                          # Home screen
components/
  ui/                               # Reusable Button, Card, Badge, Input, Textarea, Skeleton
  AppShell.tsx                      # Responsive header + mobile bottom nav + onboarding
  CartItemCard.tsx                  # Multi-owner cart row with inline option switcher
  EarnItLogo.tsx                    # Custom rupee + upward arrow mark
  EarningsEstimator.tsx             # Interactive monthly earnings calculator
  EmptyState.tsx                    # Friendly empty states
  ExploreFeed.tsx                   # Shared Home/Search nearby explorer
  ListingCard.tsx                   # Card with distance, rating, With-Owner & Trust Shield badges
  MapView.tsx                       # Leaflet + OpenStreetMap price-pill markers
  OnboardingModal.tsx               # First-login Koratla area & GPS setup
  OptionSelector.tsx                # "Item only" vs "Item + Owner" selector
  PaymentModal.tsx                  # Razorpay / simulated Pay Now with animated checkmark
  ReviewModal.tsx                   # 1–5 star review modal
  SkeletonCard.tsx                  # Loading skeletons
  TrustTimeline.tsx                 # Visual 4-step Trust Shield timeline & proof thumbnails
hooks/
  useAuth.tsx                       # Supabase session & profile state
  useCart.tsx                       # Persistent multi-owner cart & pricing calculations
  useLanguage.tsx                   # English / Telugu / Hindi dictionary state
  useLocation.tsx                   # Browser Geolocation + Koratla fallback
  useToast.tsx                      # Toast feedback context
lib/
  constants.ts                      # Koratla coords, areas, radius options, fee rate
  format.ts                         # Indian Rupee (en-IN) formatting, dates, Haversine distance
  i18n.ts                           # EN / TE / HI label dictionary
  listings.ts                       # nearby_listings RPC + metadata hydration
  supabase/                         # Browser & Server SSR Supabase clients
scripts/
  seed.ts                           # Idempotent hackathon demo seeder
types/
  database.ts                       # Strict TypeScript definitions for all 7 tables & RPC
```

---

## Architecture Notes

- **Security & Validation**: All bookings created via `/api/bookings` recompute daily rates, "Item + Owner" eligibility, refundable deposits, and the 5% platform fee directly from Supabase `listings` rows on the server. Secret keys (`ANTHROPIC_API_KEY`, `RAZORPAY_KEY_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) never leave server routes or CLI scripts.
- **Realtime Two-Phone Demo**: `app/bookings/page.tsx` subscribes to Supabase Realtime changes on `bookings`, `booking_items`, and `condition_photos` so owner acceptance, handover photo upload, and return photo completion reflect live on the customer's device.
