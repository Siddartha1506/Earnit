import { DEMO_PROFILES } from "@/lib/demo-data";
import { emitEcosystemUpdate, pushNotification } from "@/lib/ecosystem";
import type {
  PropertyCategoryKey,
  PropertyDocumentItem,
  PropertyListing,
  PropertyVerificationSubmission,
  VerificationStatus,
} from "@/types/database";

const PROP_KEY = "nearnest_properties_spaces_v1";
const VERIF_KEY = "nearnest_property_verifications_v1";

export interface PropertyCategoryMeta {
  key: PropertyCategoryKey;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  subcategories: string[];
}

export const PROPERTY_CATEGORIES: PropertyCategoryMeta[] = [
  {
    key: "residential",
    code: "A",
    title: "Residential Properties",
    shortTitle: "Residential",
    description: "Apartments, independent houses, villas, PGs & shared rooms",
    subcategories: [
      "Apartments for rent",
      "Apartments for sale",
      "Independent houses",
      "Villas",
      "PG accommodations",
      "Individual rooms",
      "Shared accommodations",
    ],
  },
  {
    key: "commercial",
    code: "B",
    title: "Commercial Properties",
    shortTitle: "Commercial",
    description: "Commercial buildings, shops, offices, warehouses & land",
    subcategories: [
      "Commercial buildings for rent",
      "Commercial buildings for sale",
      "Shops",
      "Office spaces",
      "Warehouses",
      "Commercial land",
    ],
  },
  {
    key: "farmhouses",
    code: "C",
    title: "Farmhouses",
    shortTitle: "Farmhouses",
    description: "Weekend retreats, pool villas, party & group farmhouses",
    subcategories: [
      "Farmhouses for rent",
      "Weekend farmhouses",
      "Party farmhouses",
      "Swimming pool farmhouses",
      "Family vacation farmhouses",
      "Group accommodation farmhouses",
    ],
  },
  {
    key: "agricultural",
    code: "D",
    title: "Agricultural Farm Lands",
    shortTitle: "Farm Lands",
    description: "Irrigated, dry, organic lands, orchards & seasonal farming",
    subcategories: [
      "Farm lands for rent",
      "Farm lands for sale",
      "Seasonal farming lands",
      "Irrigated lands",
      "Dry lands",
      "Organic farming lands",
      "Orchards and plantations",
    ],
  },
  {
    key: "function_halls",
    code: "E",
    title: "Function Halls & Event Venues",
    shortTitle: "Function Halls",
    description: "Marriage halls, convention centres, banquet & outdoor spaces",
    subcategories: [
      "Marriage halls",
      "Convention centres",
      "Birthday party halls",
      "Engagement halls",
      "Banquet halls",
      "Conference halls",
      "Outdoor event spaces",
    ],
  },
  {
    key: "schools",
    code: "F",
    title: "Schools & Institutional Buildings",
    shortTitle: "Schools & Inst.",
    description: "Schools, colleges, hostels, training centres & campuses",
    subcategories: [
      "Schools for sale",
      "School buildings for rent",
      "College buildings",
      "Hostels",
      "Training centres",
      "Educational institutions",
      "Institutional lands",
    ],
  },
  {
    key: "bachelor_rooms",
    code: "G",
    title: "Bachelor Room Sharing",
    shortTitle: "Bachelor Rooms",
    description: "Boys/Girls hostels, 1–4 sharing, flats & roommate matching",
    subcategories: [
      "Boys' accommodation",
      "Girls' accommodation",
      "Single sharing",
      "Double sharing",
      "Triple sharing",
      "Four-person sharing",
      "Flat sharing",
      "Roommate matching",
    ],
  },
];

function getInitialProperties(): PropertyListing[] {
  return [
    // A. Residential
    {
      id: "prop-res-1",
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      category: "residential",
      subcategory: "Apartments for rent",
      purpose: "rent",
      title: "3 BHK Sunlit Apartment near Jubilee Hills Checkpost",
      description:
        "Spacious 3 BHK family apartment with modular kitchen, lift, covered car parking, and 24x7 Manjeera water.",
      location: "Jubilee Hills, Hyderabad",
      city: "Hyderabad",
      lat: 17.4326,
      lng: 78.4071,
      price: 34000,
      price_unit: "month",
      deposit: 68000,
      size_label: "1,650 sq.ft",
      size_sqft: 1650,
      bedrooms: 3,
      furnishing: "Semi-Furnished",
      photo_url:
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-15",
      verification_status: "approved",
      verified_at: "2026-12-01T10:00:00.000Z",
      rating: 4.9,
      review_count: 6,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "prop-res-2",
      owner_id: DEMO_PROFILES.priya.id,
      owner_name: DEMO_PROFILES.priya.full_name!,
      category: "residential",
      subcategory: "Independent houses",
      purpose: "sale",
      title: "2 BHK Independent Duplex House in Vidya Nagar, Koratla",
      description:
        "East-facing newly built duplex house with compound wall, borewell, and car parking.",
      location: "Vidya Nagar, Koratla",
      city: "Koratla",
      lat: 18.8211,
      lng: 78.7118,
      price: 4800000,
      price_unit: "total",
      deposit: 100000,
      size_label: "1,400 sq.ft (180 sq.yd)",
      size_sqft: 1400,
      bedrooms: 2,
      furnishing: "Unfurnished",
      photo_url:
        "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "pending",
      rating: 4.7,
      review_count: 2,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-05T10:00:00.000Z",
    },

    // B. Commercial
    {
      id: "prop-com-1",
      owner_id: DEMO_PROFILES.karthik.id,
      owner_name: DEMO_PROFILES.karthik.full_name!,
      category: "commercial",
      subcategory: "Office spaces",
      purpose: "rent",
      title: "Plug & Play 18-Seat Office Space in Madhapur",
      description:
        "Furnished glass-partition cabin, conference room, high-speed fiber internet, and 2-wheeler/car parking.",
      location: "Madhapur, Hyderabad",
      city: "Hyderabad",
      lat: 17.4486,
      lng: 78.3908,
      price: 55000,
      price_unit: "month",
      deposit: 110000,
      size_label: "1,850 sq.ft",
      size_sqft: 1850,
      furnishing: "Furnished",
      photo_url:
        "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-14",
      verification_status: "approved",
      verified_at: "2026-12-02T10:00:00.000Z",
      rating: 4.8,
      review_count: 4,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-02T10:00:00.000Z",
    },
    {
      id: "prop-com-2",
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      category: "commercial",
      subcategory: "Shops",
      purpose: "rent",
      title: "Main Road Corner Retail Shop near Bus Stand, Koratla",
      description:
        "High-footfall ground-floor corner shutter ideal for pharmacy, electronics, or boutique.",
      location: "Bus Stand Road, Koratla",
      city: "Koratla",
      lat: 18.8191,
      lng: 78.722,
      price: 18000,
      price_unit: "month",
      deposit: 36000,
      size_label: "480 sq.ft",
      size_sqft: 480,
      photo_url:
        "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-03T10:00:00.000Z",
      rating: 4.9,
      review_count: 5,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-03T10:00:00.000Z",
    },

    // C. Farmhouses (includes 20+ guest capacity near Hyderabad for voice query!)
    {
      id: "prop-farm-1",
      owner_id: DEMO_PROFILES.karthik.id,
      owner_name: DEMO_PROFILES.karthik.full_name!,
      category: "farmhouses",
      subcategory: "Swimming pool farmhouses",
      purpose: "rent",
      title: "Palm Grove Pool Farmhouse for 25 Guests in Moinabad",
      description:
        "Lush 1-acre private lawn, crystal swimming pool, 4 AC bedrooms, BBQ gazebo, and party sound setup for 20–30 people near Hyderabad.",
      location: "Moinabad, Near Hyderabad",
      city: "Hyderabad",
      lat: 17.3264,
      lng: 78.2738,
      price: 14500,
      price_unit: "day",
      deposit: 5000,
      size_label: "1 Acre · Sleeps 25",
      size_sqft: 43560,
      bedrooms: 4,
      guest_capacity: 25,
      has_pool: true,
      furnishing: "Furnished",
      photo_url:
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-04T10:00:00.000Z",
      rating: 4.9,
      review_count: 11,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-04T10:00:00.000Z",
    },
    {
      id: "prop-farm-2",
      owner_id: DEMO_PROFILES.suresh.id,
      owner_name: DEMO_PROFILES.suresh.full_name!,
      category: "farmhouses",
      subcategory: "Group accommodation farmhouses",
      purpose: "rent",
      title: "Shamshabad Mango Orchard Group Farmhouse (20–30 People)",
      description:
        "Spacious weekend & birthday getaway 20 mins from Hyderabad Airport. Includes projector lawn, bonfire pit, and kitchen.",
      location: "Shamshabad, Hyderabad",
      city: "Hyderabad",
      lat: 17.2403,
      lng: 78.4294,
      price: 11500,
      price_unit: "day",
      deposit: 4000,
      size_label: "0.75 Acre · 24 Guests",
      size_sqft: 32670,
      bedrooms: 3,
      guest_capacity: 24,
      has_pool: false,
      furnishing: "Furnished",
      photo_url:
        "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-13",
      verification_status: "approved",
      verified_at: "2026-12-06T10:00:00.000Z",
      rating: 4.8,
      review_count: 7,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-06T10:00:00.000Z",
    },

    // D. Agricultural Farm Lands
    {
      id: "prop-agri-1",
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      category: "agricultural",
      subcategory: "Irrigated lands",
      purpose: "sale",
      title: "4.5 Acres Fertile Black Soil Irrigated Farm Land, Koratla",
      description:
        "Double-crop paddy & turmeric irrigated land with 2 active borewells, 3-phase free agricultural electricity, and 30ft BT road frontage.",
      location: "Chintakunta Road, Koratla",
      city: "Koratla",
      lat: 18.8295,
      lng: 78.731,
      price: 2200000,
      price_unit: "acre",
      deposit: 100000,
      size_label: "4.5 Acres",
      acres: 4.5,
      price_per_acre: 2200000,
      soil_type: "Fertile Black Cotton Soil",
      water_availability: "Borewell",
      has_borewell: true,
      has_electricity: true,
      road_access: "30ft BT Blacktop Road",
      ownership_info: "Clear Pattadar Passbook & Dharani Record",
      photo_url:
        "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-01T12:00:00.000Z",
      rating: 5.0,
      review_count: 3,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-01T12:00:00.000Z",
    },
    {
      id: "prop-agri-2",
      owner_id: DEMO_PROFILES.venkat.id,
      owner_name: DEMO_PROFILES.venkat.full_name!,
      category: "agricultural",
      subcategory: "Organic farming lands",
      purpose: "rent",
      title: "3 Acres Organic Vegetable & Mango Orchard Land for Lease",
      description:
        "Drip-irrigated organic parcel with fencing, 1 borewell, 24hr electricity, and farm storage shed.",
      location: "Jagtial Highway, Koratla",
      city: "Koratla",
      lat: 18.834,
      lng: 78.741,
      price: 28000,
      price_unit: "acre",
      deposit: 20000,
      size_label: "3 Acres",
      acres: 3,
      price_per_acre: 28000,
      soil_type: "Red Loamy Organic Soil",
      water_availability: "Organic Drip",
      has_borewell: true,
      has_electricity: true,
      road_access: "20ft Gravel Farm Road",
      ownership_info: "Single Owner · 15-Year Clear Title",
      photo_url:
        "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "pending",
      rating: 4.6,
      review_count: 2,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-07T10:00:00.000Z",
    },

    // E. Function Halls & Event Venues
    {
      id: "prop-hall-1",
      owner_id: DEMO_PROFILES.lakshmi.id,
      owner_name: DEMO_PROFILES.lakshmi.full_name!,
      category: "function_halls",
      subcategory: "Marriage halls",
      purpose: "rent",
      title: "Sri Lakshmi AC Convention & Marriage Hall (650 Seating)",
      description:
        "Grand pillar-less AC banquet hall with 450-plate dining area, 80-car valet parking, in-house catering, and floral stage decoration.",
      location: "Bypass Road, Koratla",
      city: "Koratla",
      lat: 18.8145,
      lng: 78.725,
      price: 65000,
      price_unit: "event",
      deposit: 15000,
      size_label: "12,000 sq.ft · 650 Seats",
      size_sqft: 12000,
      seating_capacity: 650,
      has_parking: true,
      catering_available: true,
      decoration_available: true,
      has_ac: true,
      booked_dates: ["2026-12-20", "2026-12-25"],
      photo_url:
        "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-02T12:00:00.000Z",
      rating: 4.9,
      review_count: 14,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-02T12:00:00.000Z",
    },
    {
      id: "prop-hall-2",
      owner_id: DEMO_PROFILES.divya.id,
      owner_name: DEMO_PROFILES.divya.full_name!,
      category: "function_halls",
      subcategory: "Birthday party halls",
      purpose: "rent",
      title: "Rosewood Banquet & Engagement Hall in Banjara Hills",
      description:
        "Elegant AC boutique hall for engagements, corporate conferences, and birthdays up to 220 guests.",
      location: "Banjara Hills, Hyderabad",
      city: "Hyderabad",
      lat: 17.4156,
      lng: 78.4347,
      price: 42000,
      price_unit: "event",
      deposit: 10000,
      size_label: "4,500 sq.ft · 220 Seats",
      size_sqft: 4500,
      seating_capacity: 220,
      has_parking: true,
      catering_available: true,
      decoration_available: true,
      has_ac: true,
      photo_url:
        "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-05T12:00:00.000Z",
      rating: 4.8,
      review_count: 8,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-05T12:00:00.000Z",
    },

    // F. Schools & Institutional Buildings
    {
      id: "prop-sch-1",
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      category: "schools",
      subcategory: "School buildings for rent",
      purpose: "rent",
      title: "G+2 Institutional School & Training Campus (24 Classrooms)",
      description:
        "Purpose-built educational campus with 24 spacious classrooms, science lab, computer room, playground, and RO drinking water plant.",
      location: "Subhash Nagar, Koratla",
      city: "Koratla",
      lat: 18.8125,
      lng: 78.7201,
      price: 135000,
      price_unit: "month",
      deposit: 400000,
      size_label: "18,000 sq.ft · 3 Floors",
      size_sqft: 18000,
      classrooms: 24,
      floors: 3,
      facilities: ["Playground", "Computer Lab", "RO Water", "Bus Bay", "CCTV"],
      photo_url:
        "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-15",
      verification_status: "approved",
      verified_at: "2026-12-03T15:00:00.000Z",
      rating: 4.9,
      review_count: 3,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-03T15:00:00.000Z",
    },
    {
      id: "prop-sch-2",
      owner_id: DEMO_PROFILES.karthik.id,
      owner_name: DEMO_PROFILES.karthik.full_name!,
      category: "schools",
      subcategory: "Training centres",
      purpose: "sale",
      title: "4-Floor Coaching Institute & Hostel Building in Ameerpet",
      description:
        "Running 16-classroom coaching & hostel building near Metro Station, complete with elevator and fire NOC.",
      location: "Ameerpet, Hyderabad",
      city: "Hyderabad",
      lat: 17.4375,
      lng: 78.4483,
      price: 38500000,
      price_unit: "total",
      deposit: 500000,
      size_label: "11,200 sq.ft · 4 Floors",
      size_sqft: 11200,
      classrooms: 16,
      floors: 4,
      facilities: ["Elevator", "Metro 200m", "Power Backup", "Fire NOC"],
      photo_url:
        "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "more_docs_requested",
      rating: 4.7,
      review_count: 2,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-08T10:00:00.000Z",
    },

    // G. Bachelor Room Sharing
    {
      id: "prop-bach-1",
      owner_id: DEMO_PROFILES.suresh.id,
      owner_name: DEMO_PROFILES.suresh.full_name!,
      category: "bachelor_rooms",
      subcategory: "Double sharing",
      purpose: "rent",
      title: "IT Boys Double-Sharing Room in Gachibowli (Food & Wi-Fi)",
      description:
        "Clean twin-sharing room with homestyle 3-time Andhra/Telangana meals, 200 Mbps Wi-Fi, washing machine, and electricity included.",
      location: "Gachibowli, Hyderabad",
      city: "Hyderabad",
      lat: 17.4401,
      lng: 78.3489,
      price: 8500,
      price_unit: "person_month",
      deposit: 8500,
      size_label: "2 Beds Available",
      gender_preference: "Boys",
      sharing_type: "Double",
      food_included: true,
      has_wifi: true,
      electricity_included: true,
      available_beds: 2,
      roommate_preferences: "Working professionals or IT trainees, non-smoking",
      photo_url:
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-04T14:00:00.000Z",
      rating: 4.8,
      review_count: 9,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-04T14:00:00.000Z",
    },
    {
      id: "prop-bach-2",
      owner_id: DEMO_PROFILES.divya.id,
      owner_name: DEMO_PROFILES.divya.full_name!,
      category: "bachelor_rooms",
      subcategory: "Girls' accommodation",
      purpose: "rent",
      title: "Girls Safe Triple-Sharing Hostel & Flat in Kukatpally",
      description:
        "Biometric entry, warden on-site, Wi-Fi, home food, geyser, and study desk.",
      location: "KPHB Colony, Hyderabad",
      city: "Hyderabad",
      lat: 17.4948,
      lng: 78.3996,
      price: 7200,
      price_unit: "person_month",
      deposit: 7000,
      size_label: "3 Beds Available",
      gender_preference: "Girls",
      sharing_type: "Triple",
      food_included: true,
      has_wifi: true,
      electricity_included: true,
      available_beds: 3,
      roommate_preferences: "College students or working women",
      photo_url:
        "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
      available_from: "2026-12-12",
      verification_status: "approved",
      verified_at: "2026-12-06T12:00:00.000Z",
      rating: 4.9,
      review_count: 10,
      supports_advance_booking: true,
      supports_offline_arrangement: true,
      created_at: "2026-12-06T12:00:00.000Z",
    },
  ];
}

function getInitialVerifications(): PropertyVerificationSubmission[] {
  return [
    {
      id: "pver-1",
      property_id: "prop-res-2",
      property_title: "2 BHK Independent Duplex House in Vidya Nagar, Koratla",
      owner_id: DEMO_PROFILES.priya.id,
      owner_name: DEMO_PROFILES.priya.full_name!,
      documents: [
        {
          doc_type: "sale_deed",
          label: "Registered Sale Deed",
          file_name: "sale_deed_vidyanagar_2022.pdf",
          reference_masked: "DOC-****-4418",
          uploaded_at: "2026-12-05T10:15:00.000Z",
        },
        {
          doc_type: "encumbrance_certificate",
          label: "Encumbrance Certificate (EC)",
          file_name: "ec_koratla_sro.pdf",
          reference_masked: "EC-****-9021",
          uploaded_at: "2026-12-05T10:16:00.000Z",
        },
        {
          doc_type: "property_tax_receipt",
          label: "Municipality Property Tax Receipt",
          file_name: "koratla_tax_2026.pdf",
          reference_masked: "TAX-****-7730",
          uploaded_at: "2026-12-05T10:17:00.000Z",
        },
      ],
      status: "pending",
      admin_note: null,
      submitted_at: "2026-12-05T10:17:00.000Z",
      reviewed_at: null,
    },
    {
      id: "pver-2",
      property_id: "prop-agri-2",
      property_title: "3 Acres Organic Vegetable & Mango Orchard Land for Lease",
      owner_id: DEMO_PROFILES.venkat.id,
      owner_name: DEMO_PROFILES.venkat.full_name!,
      documents: [
        {
          doc_type: "land_record",
          label: "Dharani Land Record / Passbook",
          file_name: "pattadar_passbook_jagtial.pdf",
          reference_masked: "PPB-****-3182",
          uploaded_at: "2026-12-07T10:10:00.000Z",
        },
        {
          doc_type: "ownership_doc",
          label: "Owner Aadhaar & Title Link",
          file_name: "owner_title_doc.pdf",
          reference_masked: "OWN-****-5120",
          uploaded_at: "2026-12-07T10:12:00.000Z",
        },
      ],
      status: "pending",
      admin_note: null,
      submitted_at: "2026-12-07T10:12:00.000Z",
      reviewed_at: null,
    },
    {
      id: "pver-3",
      property_id: "prop-sch-2",
      property_title: "4-Floor Coaching Institute & Hostel Building in Ameerpet",
      owner_id: DEMO_PROFILES.karthik.id,
      owner_name: DEMO_PROFILES.karthik.full_name!,
      documents: [
        {
          doc_type: "sale_deed",
          label: "Registered Sale Deed",
          file_name: "ameerpet_deed.pdf",
          reference_masked: "DOC-****-8824",
          uploaded_at: "2026-12-08T10:05:00.000Z",
        },
      ],
      status: "more_docs_requested",
      admin_note:
        "Please upload latest GHMC Property Tax Receipt and Encumbrance Certificate (EC).",
      submitted_at: "2026-12-08T10:05:00.000Z",
      reviewed_at: "2026-12-09T11:00:00.000Z",
    },
  ];
}

export function getProperties(): PropertyListing[] {
  if (typeof window === "undefined") return getInitialProperties();
  try {
    const raw = localStorage.getItem(PROP_KEY);
    if (raw) return JSON.parse(raw) as PropertyListing[];
    const init = getInitialProperties();
    localStorage.setItem(PROP_KEY, JSON.stringify(init));
    return init;
  } catch {
    return getInitialProperties();
  }
}

export function saveProperties(list: PropertyListing[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PROP_KEY, JSON.stringify(list));
    emitEcosystemUpdate();
  } catch {
    // Ignore
  }
}

export function getPropertyById(id: string): PropertyListing | undefined {
  return getProperties().find((p) => p.id === id);
}

export function addPropertyListing(
  listing: Omit<
    PropertyListing,
    | "id"
    | "verification_status"
    | "verified_at"
    | "rating"
    | "review_count"
    | "created_at"
  >
): PropertyListing {
  const created: PropertyListing = {
    ...listing,
    id: `prop-custom-${Date.now()}`,
    verification_status: "unverified",
    verified_at: null,
    rating: 5.0,
    review_count: 0,
    created_at: new Date().toISOString(),
  };
  const current = getProperties();
  saveProperties([created, ...current]);
  return created;
}

export function getVerificationSubmissions(): PropertyVerificationSubmission[] {
  if (typeof window === "undefined") return getInitialVerifications();
  try {
    const raw = localStorage.getItem(VERIF_KEY);
    if (raw) return JSON.parse(raw) as PropertyVerificationSubmission[];
    const init = getInitialVerifications();
    localStorage.setItem(VERIF_KEY, JSON.stringify(init));
    return init;
  } catch {
    return getInitialVerifications();
  }
}

export function submitPropertyVerification(params: {
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  ownerName: string;
  documents: PropertyDocumentItem[];
}) {
  const submissions = getVerificationSubmissions();
  const existing = submissions.find((s) => s.property_id === params.propertyId);

  const nextSub: PropertyVerificationSubmission = {
    id: existing?.id || `pver-${Date.now()}`,
    property_id: params.propertyId,
    property_title: params.propertyTitle,
    owner_id: params.ownerId,
    owner_name: params.ownerName,
    documents: existing
      ? [...existing.documents, ...params.documents]
      : params.documents,
    status: "pending",
    admin_note: null,
    submitted_at: new Date().toISOString(),
    reviewed_at: null,
  };

  const nextSubs = existing
    ? submissions.map((s) => (s.id === existing.id ? nextSub : s))
    : [nextSub, ...submissions];

  if (typeof window !== "undefined") {
    localStorage.setItem(VERIF_KEY, JSON.stringify(nextSubs));
  }

  // Update property verification_status to pending (NOT approved until Admin reviews)
  const props = getProperties();
  saveProperties(
    props.map((p) =>
      p.id === params.propertyId
        ? { ...p, verification_status: "pending" as VerificationStatus }
        : p
    )
  );

  pushNotification({
    user_id: "admin",
    role_target: "admin",
    title: "Property Verification Submitted",
    message: `${params.ownerName} uploaded ${params.documents.length} verification document(s) for "${params.propertyTitle}".`,
    link: "/admin/delivery",
  });

  return nextSub;
}

export function adminReviewPropertyVerification(
  submissionId: string,
  decision: "approved" | "rejected" | "more_docs_requested",
  adminNote: string
) {
  const subs = getVerificationSubmissions();
  let targetSub: PropertyVerificationSubmission | undefined;

  const nextSubs = subs.map((s) => {
    if (s.id !== submissionId) return s;
    targetSub = {
      ...s,
      status: decision,
      admin_note: adminNote.trim() || null,
      reviewed_at: new Date().toISOString(),
    };
    return targetSub;
  });

  if (typeof window !== "undefined") {
    localStorage.setItem(VERIF_KEY, JSON.stringify(nextSubs));
  }

  if (targetSub) {
    const props = getProperties();
    saveProperties(
      props.map((p) =>
        p.id === targetSub!.property_id
          ? {
              ...p,
              verification_status: decision,
              verified_at:
                decision === "approved" ? new Date().toISOString() : null,
            }
          : p
      )
    );

    pushNotification({
      user_id: targetSub.owner_id,
      role_target: "owner",
      title: `Property Verification: ${decision.replace(/_/g, " ").toUpperCase()}`,
      message:
        decision === "approved"
          ? `Your property "${targetSub.property_title}" now displays the Verified badge!`
          : adminNote || `Admin updated verification status to ${decision}.`,
      link: `/properties/${targetSub.property_id}`,
    });
  }
}
