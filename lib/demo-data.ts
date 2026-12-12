import { haversineKm } from "@/lib/format";
import type {
  BookingItemStatus,
  BookingOption,
  Category,
  ConditionPhoto,
  EnrichedBooking,
  EnrichedListing,
  Profile,
  Review,
} from "@/types/database";

export const DEMO_CATEGORIES: Category[] = [
  { id: 1, name: "Speakers & Sound", type: "item" },
  { id: 2, name: "Cameras", type: "item" },
  { id: 3, name: "Tools", type: "item" },
  { id: 4, name: "Party & Decoration", type: "item" },
  { id: 5, name: "Vehicles", type: "item" },
  { id: 6, name: "Photography", type: "skill" },
  { id: 7, name: "Driving", type: "skill" },
  { id: 8, name: "Decoration", type: "skill" },
  { id: 9, name: "Cooking", type: "skill" },
  { id: 10, name: "Repairs", type: "skill" },
  { id: 11, name: "Tutoring", type: "skill" },
];

const nowIso = "2026-12-10T10:00:00.000Z";

export const DEMO_PROFILES: Record<string, Profile> = {
  ramesh: {
    id: "demo-user-ramesh",
    full_name: "Ramesh Goud",
    phone: "+91 98480 11223",
    area: "Koratla Main Road",
    lat: 18.8182,
    lng: 78.7185,
    is_verified: true,
    created_at: nowIso,
  },
  suresh: {
    id: "demo-user-suresh",
    full_name: "Suresh Reddy",
    phone: "+91 98481 22334",
    area: "Gandhi Nagar, Koratla",
    lat: 18.8154,
    lng: 78.7142,
    is_verified: true,
    created_at: nowIso,
  },
  priya: {
    id: "demo-user-priya",
    full_name: "Priya Sharma",
    phone: "+91 98482 33445",
    area: "Vidya Nagar, Koratla",
    lat: 18.8211,
    lng: 78.7118,
    is_verified: true,
    created_at: nowIso,
  },
  karthik: {
    id: "demo-user-karthik",
    full_name: "Karthik Rao",
    phone: "+91 98483 44556",
    area: "Subhash Nagar, Koratla",
    lat: 18.8138,
    lng: 78.7214,
    is_verified: true,
    created_at: nowIso,
  },
  lakshmi: {
    id: "demo-user-lakshmi",
    full_name: "Lakshmi Devi",
    phone: "+91 98484 55667",
    area: "Bus Stand Colony, Koratla",
    lat: 18.8195,
    lng: 78.7235,
    is_verified: true,
    created_at: nowIso,
  },
  imran: {
    id: "demo-user-imran",
    full_name: "Imran Khan",
    phone: "+91 98485 66778",
    area: "Ambedkar Chowk, Koratla",
    lat: 18.8105,
    lng: 78.7098,
    is_verified: false,
    created_at: nowIso,
  },
  divya: {
    id: "demo-user-divya",
    full_name: "Divya Patel",
    phone: "+91 98486 77889",
    area: "Chintakunta, Koratla",
    lat: 18.8265,
    lng: 78.7292,
    is_verified: true,
    created_at: nowIso,
  },
  venkat: {
    id: "demo-user-venkat",
    full_name: "Venkat Naidu",
    phone: "+91 98487 88990",
    area: "Jagtial Road, Koratla",
    lat: 18.831,
    lng: 78.7365,
    is_verified: false,
    created_at: nowIso,
  },
};

function makeListing(
  id: string,
  ownerKey: keyof typeof DEMO_PROFILES,
  categoryId: number,
  title: string,
  description: string,
  type: "item" | "skill",
  pricePerDay: number,
  priceWithOwner: number | null,
  deposit: number,
  photoUrl: string,
  latOffset: number,
  lngOffset: number,
  rating = 4.8,
  reviewCount = 4
): EnrichedListing {
  const owner = DEMO_PROFILES[ownerKey];
  const category = DEMO_CATEGORIES.find((c) => c.id === categoryId) ?? null;
  return {
    id,
    owner_id: owner.id,
    category_id: categoryId,
    title,
    description,
    type,
    price_per_day: pricePerDay,
    price_with_owner: priceWithOwner,
    deposit,
    photo_url: photoUrl,
    area: owner.area,
    lat: Number((18.8167 + latOffset).toFixed(5)),
    lng: Number((78.7167 + lngOffset).toFixed(5)),
    is_active: true,
    created_at: nowIso,
    owner,
    category,
    avg_rating: rating,
    review_count: reviewCount,
  };
}

export const DEMO_LISTINGS: EnrichedListing[] = [
  makeListing(
    "demo-1",
    "ramesh",
    5,
    "Maruti Swift Hatchback Car",
    "Well-maintained petrol hatchback with chilled AC, clean interiors, and full insurance. Book self-drive or with Ramesh as your local driver.",
    "item",
    1500,
    2500,
    2000,
    "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80",
    0.0012,
    0.0015,
    4.9,
    7
  ),
  makeListing(
    "demo-2",
    "karthik",
    1,
    "JBL PartyBox 310 Bluetooth Speaker",
    "240W booming bass speaker with LED party ring, wireless mic included, 18-hour battery. Ideal for birthdays, sangeet, and house gatherings.",
    "item",
    700,
    1500,
    1000,
    "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80",
    -0.0021,
    0.0034,
    4.8,
    5
  ),
  makeListing(
    "demo-3",
    "priya",
    2,
    "Canon EOS DSLR Camera with Tripod",
    "24MP DSLR with 18-55mm + 50mm portrait lens, sturdy tripod, spare battery, and 64GB SD card. Add Priya for full event photography.",
    "item",
    900,
    2400,
    2000,
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
    0.0042,
    -0.0038,
    4.9,
    6
  ),
  makeListing(
    "demo-4",
    "imran",
    3,
    "16ft Aluminium Extension Ladder",
    "Heavy-duty anti-slip extension ladder for painting, roof repairs, and festival lighting setup.",
    "item",
    250,
    null,
    400,
    "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80",
    -0.0052,
    -0.0061,
    4.6,
    3
  ),
  makeListing(
    "demo-5",
    "imran",
    3,
    "Bosch Power Drill & Bit Set",
    "Cordless hammer drill with 40 masonry, wood, and steel bits plus carrying case.",
    "item",
    350,
    750,
    600,
    "https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=900&q=80",
    -0.0045,
    -0.0052,
    4.7,
    4
  ),
  makeListing(
    "demo-6",
    "divya",
    4,
    "10x10 Outdoor Canopy Tent",
    "Waterproof white canopy tent for family functions, puja, or roadside stalls. Choose setup option for full installation.",
    "item",
    800,
    1400,
    1000,
    "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=900&q=80",
    0.0091,
    0.0112,
    4.8,
    3
  ),
  makeListing(
    "demo-7",
    "venkat",
    5,
    "Honda Activa 6G Scooter",
    "Smooth city scooter with helmet included. Great for daily errands around Koratla and Jagtial.",
    "item",
    400,
    null,
    700,
    "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80",
    0.014,
    0.0185,
    4.5,
    2
  ),
  makeListing(
    "demo-8",
    "karthik",
    4,
    "Full HD Projector & 100-inch Screen",
    "Bright 3800-lumen projector for cricket match screenings, family movie nights, and haldi slideshows.",
    "item",
    950,
    1550,
    1500,
    "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80",
    -0.0028,
    0.0046,
    4.8,
    4
  ),
  makeListing(
    "demo-9",
    "divya",
    4,
    "Balloon Arch & Backdrop Decoration Set",
    "Gold ring stand, fairy lights, electric balloon pump, and floral drapes. Book with Divya for complete home decoration.",
    "item",
    600,
    1800,
    700,
    "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80",
    0.0096,
    0.0124,
    5.0,
    5
  ),
  makeListing(
    "demo-10",
    "lakshmi",
    3,
    "Heavy-Duty Commercial Mixer Grinder",
    "1400W stainless steel catering mixer with 3 large jars for masala, batter, and chutney prep.",
    "item",
    300,
    null,
    500,
    "https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=900&q=80",
    0.0029,
    0.0064,
    4.7,
    2
  ),
  makeListing(
    "demo-11",
    "venkat",
    3,
    "2.5kVA Portable Silent Generator",
    "Reliable backup power for outdoor functions, lighting, and sound systems.",
    "item",
    1200,
    1800,
    1500,
    "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=80",
    0.0148,
    0.0192,
    4.6,
    3
  ),
  makeListing(
    "demo-12",
    "lakshmi",
    4,
    "Set of 25 Steel Folding Chairs",
    "Clean, cushioned folding chairs ideal for home functions, poojas, and community meetings.",
    "item",
    500,
    null,
    600,
    "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80",
    0.0031,
    0.0069,
    4.9,
    4
  ),
  makeListing(
    "demo-13",
    "priya",
    6,
    "Event & Portrait Photographer",
    "Candid & traditional coverage for birthdays, engagements, and family portraits. 100+ edited photos within 48 hours.",
    "skill",
    2200,
    null,
    0,
    "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?auto=format&fit=crop&w=900&q=80",
    0.0046,
    -0.0041,
    4.9,
    8
  ),
  makeListing(
    "demo-14",
    "ramesh",
    7,
    "Experienced Highway & Local Driver",
    "10+ years safe driving across Telangana (Hyderabad, Karimnagar, Warangal). Polite and punctual.",
    "skill",
    900,
    null,
    0,
    "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=80",
    0.0018,
    0.0021,
    4.9,
    6
  ),
  makeListing(
    "demo-15",
    "divya",
    8,
    "Birthday & Haldi Event Decorator",
    "Custom balloon garlands, floral backdrop, and LED warm lighting setup for home celebrations.",
    "skill",
    1600,
    null,
    0,
    "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80",
    0.0101,
    0.0128,
    5.0,
    5
  ),
  makeListing(
    "demo-16",
    "lakshmi",
    9,
    "Home Cook — Hyderabadi Biryani for 30",
    "Authentic Telangana & Hyderabadi dum biryani, mirchi ka salan, and double ka meetha cooked fresh.",
    "skill",
    1800,
    null,
    0,
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80",
    0.0033,
    0.0072,
    5.0,
    9
  ),
  makeListing(
    "demo-17",
    "imran",
    10,
    "Licensed Home Electrician",
    "Inverter wiring, fan & geyser installation, MCB trips, and festival decorative lighting troubleshooting.",
    "skill",
    650,
    null,
    0,
    "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
    -0.0058,
    -0.0067,
    4.7,
    4
  ),
  makeListing(
    "demo-18",
    "venkat",
    10,
    "Doorstep Mobile & Laptop Repair",
    "Screen replacement, battery swap, charging port fix, and software tune-ups right at your home.",
    "skill",
    550,
    null,
    0,
    "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=900&q=80",
    0.0135,
    0.0178,
    4.6,
    3
  ),
  makeListing(
    "demo-19",
    "divya",
    11,
    "Class 6–10 Maths & Science Home Tutor",
    "Patient concept-first tutoring for SSC & CBSE students with weekly practice worksheets.",
    "skill",
    450,
    null,
    0,
    "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80",
    0.0088,
    0.0119,
    4.9,
    4
  ),
  makeListing(
    "demo-20",
    "karthik",
    6,
    "Party DJ & Sound Mixing",
    "Telugu, Bollywood & folk beats with wireless mic hosting for weddings, birthdays, and college fests.",
    "skill",
    2000,
    null,
    0,
    "https://images.unsplash.com/photo-1571266028243-d220c6a8d08e?auto=format&fit=crop&w=900&q=80",
    -0.0025,
    0.0041,
    4.8,
    5
  ),
  makeListing(
    "demo-21",
    "priya",
    8,
    "Bridal & Festive Mehendi Artist",
    "Natural organic henna cones with intricate bridal, Arabic, and Rajasthani patterns.",
    "skill",
    1200,
    null,
    0,
    "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=900&q=80",
    0.0048,
    -0.0045,
    4.9,
    4
  ),
  makeListing(
    "demo-22",
    "suresh",
    2,
    "DJI Gimbal Smartphone Stabilizer",
    "3-axis gimbal for silky-smooth reels, wedding teasers, and YouTube vlogs.",
    "item",
    350,
    null,
    500,
    "https://images.unsplash.com/photo-1589872307379-0ffdf9829123?auto=format&fit=crop&w=900&q=80",
    -0.0014,
    -0.0022,
    4.8,
    3
  ),
  makeListing(
    "demo-23",
    "ramesh",
    5,
    "7-Seater Ertiga Family MPV",
    "Spacious 7-seater with roof carrier for temple trips, weddings, and airport drops.",
    "item",
    2200,
    3200,
    3000,
    "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80",
    0.0016,
    0.0019,
    4.9,
    4
  ),
  makeListing(
    "demo-24",
    "karthik",
    1,
    "Dual Wireless Karaoke Mic & Mixer",
    "Crisp UHF dual cordless mics with echo mixer — plugs straight into any speaker.",
    "item",
    400,
    null,
    600,
    "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=900&q=80",
    -0.0029,
    0.0049,
    4.7,
    2
  ),
];

export const DEMO_REVIEWS: Record<string, Review[]> = {
  "demo-1": [
    {
      id: "rev-1",
      booking_item_id: "demo-bi-1",
      reviewer_id: "demo-user-suresh",
      reviewee_id: "demo-user-ramesh",
      rating: 5,
      comment:
        "Ramesh arrived 10 minutes early and drove smoothly. Trust Shield deposit refunded right on return!",
      created_at: nowIso,
      reviewer: DEMO_PROFILES.suresh,
    },
    {
      id: "rev-2",
      booking_item_id: "demo-bi-1",
      reviewer_id: "demo-user-karthik",
      reviewee_id: "demo-user-ramesh",
      rating: 5,
      comment: "Very clean Swift car, AC works great.",
      created_at: nowIso,
      reviewer: DEMO_PROFILES.karthik,
    },
  ],
  "demo-2": [
    {
      id: "rev-3",
      booking_item_id: "demo-bi-2",
      reviewer_id: "demo-user-suresh",
      reviewee_id: "demo-user-karthik",
      rating: 5,
      comment: "JBL PartyBox rocked our terrace party! Zero distortion.",
      created_at: nowIso,
      reviewer: DEMO_PROFILES.suresh,
    },
  ],
};

const DEMO_LISTINGS_STORAGE = "earnit_demo_custom_listings";
const DEMO_BOOKINGS_STORAGE = "earnit_demo_bookings";

export function getAllDemoListings(lat: number, lng: number): EnrichedListing[] {
  let custom: EnrichedListing[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(DEMO_LISTINGS_STORAGE);
      if (raw) custom = JSON.parse(raw);
    } catch {
      custom = [];
    }
  }
  return [...custom, ...DEMO_LISTINGS].map((l) => ({
    ...l,
    distance_km:
      l.lat && l.lng ? haversineKm(lat, lng, l.lat, l.lng) : 1.2,
  }));
}

export function saveDemoListing(listing: EnrichedListing) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(DEMO_LISTINGS_STORAGE);
    const existing: EnrichedListing[] = raw ? JSON.parse(raw) : [];
    localStorage.setItem(
      DEMO_LISTINGS_STORAGE,
      JSON.stringify([listing, ...existing])
    );
  } catch {
    // Ignore storage error
  }
}

export function toggleDemoListingActive(listingId: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(DEMO_LISTINGS_STORAGE);
    const existing: EnrichedListing[] = raw ? JSON.parse(raw) : [];
    const updated = existing.map((l) =>
      l.id === listingId ? { ...l, is_active: !l.is_active } : l
    );
    localStorage.setItem(DEMO_LISTINGS_STORAGE, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

function getInitialDemoBookings(): EnrichedBooking[] {
  const car = DEMO_LISTINGS[0];
  const camera = DEMO_LISTINGS[2];
  const speaker = DEMO_LISTINGS[1];

  return [
    {
      id: "demo-booking-1",
      customer_id: DEMO_PROFILES.suresh.id,
      start_date: "2026-12-01",
      end_date: "2026-12-01",
      total_amount: 4625,
      deposit_total: 2000,
      status: "completed",
      created_at: "2026-12-01T08:00:00.000Z",
      customer: DEMO_PROFILES.suresh,
      booking_items: [
        {
          id: "demo-bi-completed",
          booking_id: "demo-booking-1",
          listing_id: car.id,
          owner_id: car.owner_id,
          option: "item_with_owner",
          price: 2500,
          deposit: 2000,
          status: "returned",
          listing: car,
          owner: DEMO_PROFILES.ramesh,
          condition_photos: [
            {
              id: "cp-1",
              booking_item_id: "demo-bi-completed",
              stage: "handover",
              photo_url: car.photo_url!,
              uploaded_by: DEMO_PROFILES.ramesh.id,
              created_at: "2026-12-01T09:00:00.000Z",
            },
            {
              id: "cp-2",
              booking_item_id: "demo-bi-completed",
              stage: "return",
              photo_url: car.photo_url!,
              uploaded_by: DEMO_PROFILES.ramesh.id,
              created_at: "2026-12-01T20:00:00.000Z",
            },
          ],
          reviews: [],
        },
      ],
    },
    {
      id: "demo-booking-2",
      customer_id: DEMO_PROFILES.suresh.id,
      start_date: "2026-12-12",
      end_date: "2026-12-13",
      total_amount: 5525,
      deposit_total: 3000,
      status: "in_use",
      created_at: "2026-12-11T10:00:00.000Z",
      customer: DEMO_PROFILES.suresh,
      booking_items: [
        {
          id: "demo-bi-inuse",
          booking_id: "demo-booking-2",
          listing_id: camera.id,
          owner_id: camera.owner_id,
          option: "item_only",
          price: 1800,
          deposit: 2000,
          status: "handed_over",
          listing: camera,
          owner: DEMO_PROFILES.priya,
          condition_photos: [
            {
              id: "cp-3",
              booking_item_id: "demo-bi-inuse",
              stage: "handover",
              photo_url: camera.photo_url!,
              uploaded_by: DEMO_PROFILES.priya.id,
              created_at: "2026-12-12T08:00:00.000Z",
            },
          ],
          reviews: [],
        },
        {
          id: "demo-bi-accepted",
          booking_id: "demo-booking-2",
          listing_id: speaker.id,
          owner_id: speaker.owner_id,
          option: "item_only",
          price: 700,
          deposit: 1000,
          status: "accepted",
          listing: speaker,
          owner: DEMO_PROFILES.karthik,
          condition_photos: [],
          reviews: [],
        },
      ],
    },
  ];
}

export function getDemoBookings(): EnrichedBooking[] {
  if (typeof window === "undefined") return getInitialDemoBookings();
  try {
    const raw = localStorage.getItem(DEMO_BOOKINGS_STORAGE);
    if (raw) return JSON.parse(raw);
    const initial = getInitialDemoBookings();
    localStorage.setItem(DEMO_BOOKINGS_STORAGE, JSON.stringify(initial));
    return initial;
  } catch {
    return getInitialDemoBookings();
  }
}

export function saveDemoBookings(bookings: EnrichedBooking[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_BOOKINGS_STORAGE, JSON.stringify(bookings));
    window.dispatchEvent(new Event("earnit-demo-bookings-updated"));
  } catch {
    // Ignore
  }
}

export function createDemoBooking(params: {
  customer: Profile;
  startDate: string;
  endDate: string;
  days: number;
  items: Array<{
    listing_id: string;
    option: BookingOption;
  }>;
}) {
  const allListings = getAllDemoListings(18.8167, 78.7167);
  const listingMap = new Map(allListings.map((l) => [l.id, l]));
  const bookingId = `demo-booking-${Date.now()}`;

  let rentalTotal = 0;
  let depositTotal = 0;

  const bookingItems = params.items.map((req, idx) => {
    const listing = listingMap.get(req.listing_id);
    const unitPrice =
      req.option === "item_with_owner" && listing?.price_with_owner
        ? Number(listing.price_with_owner)
        : Number(listing?.price_per_day || 500);
    const linePrice = unitPrice * params.days;
    const deposit = Number(listing?.deposit || 0);
    rentalTotal += linePrice;
    depositTotal += deposit;

    return {
      id: `demo-bi-${Date.now()}-${idx}`,
      booking_id: bookingId,
      listing_id: req.listing_id,
      owner_id: listing?.owner_id || DEMO_PROFILES.ramesh.id,
      option: req.option,
      price: linePrice,
      deposit,
      status: "pending" as BookingItemStatus,
      listing: listing ?? null,
      owner: listing?.owner ?? DEMO_PROFILES.ramesh,
      condition_photos: [] as ConditionPhoto[],
      reviews: [] as Review[],
    };
  });

  const fee = Math.round(rentalTotal * 0.05);
  const newBooking: EnrichedBooking = {
    id: bookingId,
    customer_id: params.customer.id,
    start_date: params.startDate,
    end_date: params.endDate,
    total_amount: rentalTotal + depositTotal + fee,
    deposit_total: depositTotal,
    status: "pending",
    created_at: new Date().toISOString(),
    customer: params.customer,
    booking_items: bookingItems,
  };

  const current = getDemoBookings();
  saveDemoBookings([newBooking, ...current]);
  return newBooking;
}

export function updateDemoBookingAction(
  itemId: string,
  action: "accept" | "decline" | "handover" | "return",
  photoUrl?: string
) {
  const bookings = getDemoBookings();
  const nextStatus: BookingItemStatus =
    action === "accept"
      ? "accepted"
      : action === "decline"
      ? "declined"
      : action === "handover"
      ? "handed_over"
      : "returned";

  const updated = bookings.map((b) => {
    const hasItem = b.booking_items.some((i) => i.id === itemId);
    if (!hasItem) return b;

    const nextItems = b.booking_items.map((item) => {
      if (item.id !== itemId) return item;
      const photos = [...(item.condition_photos || [])];
      if ((action === "handover" || action === "return") && photoUrl) {
        photos.push({
          id: `cp-${Date.now()}`,
          booking_item_id: itemId,
          stage: action === "handover" ? "handover" : "return",
          photo_url: photoUrl,
          uploaded_by: item.owner_id,
          created_at: new Date().toISOString(),
        });
      }
      return { ...item, status: nextStatus, condition_photos: photos };
    });

    const allReturned = nextItems.every(
      (i) => i.status === "returned" || i.status === "declined"
    );
    const anyInUse = nextItems.some((i) => i.status === "handed_over");
    const anyAccepted = nextItems.some((i) => i.status === "accepted");

    return {
      ...b,
      status: allReturned
        ? ("completed" as const)
        : anyInUse
        ? ("in_use" as const)
        : anyAccepted
        ? ("confirmed" as const)
        : b.status,
      booking_items: nextItems,
    };
  });

  saveDemoBookings(updated);
}

export function addDemoReview(
  bookingItemId: string,
  reviewer: Profile,
  revieweeId: string,
  rating: number,
  comment: string
) {
  const bookings = getDemoBookings();
  const updated = bookings.map((b) => ({
    ...b,
    booking_items: b.booking_items.map((item) => {
      if (item.id !== bookingItemId) return item;
      return {
        ...item,
        reviews: [
          ...(item.reviews || []),
          {
            id: `rev-${Date.now()}`,
            booking_item_id: bookingItemId,
            reviewer_id: reviewer.id,
            reviewee_id: revieweeId,
            rating,
            comment,
            created_at: new Date().toISOString(),
            reviewer,
          },
        ],
      };
    }),
  }));
  saveDemoBookings(updated);
}
