export type ListingType = "item" | "skill";
export type BookingOption = "item_only" | "item_with_owner";
export type BookingStatus =
  | "pending"
  | "confirmed"
  | "in_use"
  | "returned"
  | "completed"
  | "cancelled";
export type BookingItemStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "handed_over"
  | "returned"
  | "cancelled";
export type ConditionStage = "handover" | "return";

export type UserRole = "customer" | "owner" | "agent" | "admin";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  area: string | null;
  lat: number | null;
  lng: number | null;
  is_verified: boolean;
  role?: UserRole;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  type: ListingType;
}

export interface Listing {
  id: string;
  owner_id: string;
  category_id: number | null;
  title: string;
  description: string | null;
  type: ListingType;
  price_per_day: number;
  price_with_owner: number | null;
  deposit: number;
  photo_url: string | null;
  area: string | null;
  lat: number | null;
  lng: number | null;
  is_active: boolean;
  last_rented_at?: string | null;
  created_at: string;
}

export interface NearbyListingRPC {
  id: string;
  title: string;
  type: ListingType;
  price_per_day: number;
  price_with_owner: number | null;
  photo_url: string | null;
  distance_km: number;
}

export interface EnrichedListing extends Listing {
  distance_km?: number;
  category?: Category | null;
  owner?: Profile | null;
  avg_rating?: number;
  review_count?: number;
}

export interface Booking {
  id: string;
  customer_id: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  deposit_total: number;
  delivery_mode?: DeliveryPreference;
  delivery_fee?: number;
  status: BookingStatus;
  created_at: string;
}

export interface BookingItem {
  id: string;
  booking_id: string;
  listing_id: string;
  owner_id: string;
  option: BookingOption;
  price: number;
  deposit: number;
  status: BookingItemStatus;
}

export interface ConditionPhoto {
  id: string;
  booking_item_id: string;
  stage: ConditionStage;
  photo_url: string;
  uploaded_by: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  booking_item_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: Pick<Profile, "id" | "full_name" | "area" | "is_verified"> | null;
}

export interface EnrichedBookingItem extends BookingItem {
  listing?: Listing | null;
  owner?: Profile | null;
  condition_photos?: ConditionPhoto[];
  reviews?: Review[];
}

export interface EnrichedBooking extends Booking {
  customer?: Profile | null;
  booking_items: EnrichedBookingItem[];
}

export interface CartItem {
  listing_id: string;
  owner_id: string;
  owner_name: string;
  owner_verified: boolean;
  title: string;
  type: ListingType;
  photo_url: string | null;
  area: string | null;
  lat?: number | null;
  lng?: number | null;
  option: BookingOption;
  price_per_day: number;
  price_with_owner: number | null;
  deposit: number;
}

// ======================================================
// Reverse Availability Search & Sleeping Inventory
// ======================================================

export interface OwnedInventoryItem {
  id: string;
  owner_id: string;
  owner_name: string;
  owner_area: string;
  lat: number;
  lng: number;
  title: string;
  category_name: string;
  description: string;
  estimated_daily_price: number;
  photo_url: string | null;
  is_public_listing: boolean;
  linked_listing_id?: string | null;
  last_used_or_rented_at: string; // ISO date to compute sleeping days
  idle_days: number;
}

export interface ReversePingResponse {
  id: string;
  request_id: string;
  owner_id: string;
  owner_name: string;
  owner_area: string;
  distance_km: number;
  item_title: string;
  suggested_price: number;
  is_unlisted_inventory: boolean;
  status: "matched" | "pinged" | "owner_accepted" | "owner_declined";
  owner_note?: string | null;
}

export interface ReverseRequest {
  id: string;
  customer_id: string;
  customer_name: string;
  item_query: string;
  needed_date: string;
  max_budget_per_day: number;
  notes: string | null;
  area: string;
  lat: number;
  lng: number;
  status: "open" | "matched" | "fulfilled" | "closed";
  matches: ReversePingResponse[];
  created_at: string;
}

// ======================================================
// Ikshana Go: Optional On-Demand Delivery Agent System
// ======================================================

export type DeliveryPreference = "self_pickup" | "delivery";

export type DeliveryStage =
  | "delivery_requested"
  | "finding_agents"
  | "agent_accepted"
  | "owner_notified"
  | "item_collected"
  | "in_transit"
  | "reached_customer"
  | "otp_verified"
  | "completed"
  | "cancelled";

export type AgentApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export type AgentAvailability = "available" | "unavailable";

export type VehicleType = "Two-Wheeler" | "Auto / 3-Wheeler" | "Mini Van / Car";

export interface DeliveryAgent {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  email: string;
  photo_url: string | null;
  area: string;
  lat: number;
  lng: number;
  service_areas: string[];
  availability_status: AgentAvailability;
  vehicle_type: VehicleType;
  gov_id_type: string;
  gov_id_masked: string; // Securely stored last-4 masked ID only
  gov_id_verified: boolean;
  approval_status: AgentApprovalStatus;
  rating: number;
  review_count: number;
  completed_deliveries: number;
  total_earnings: number;
  created_at: string;
}

/** Public-safe view of a delivery agent shown to customers & owners */
export interface PublicAgentSummary {
  id: string;
  full_name: string;
  photo_url: string | null;
  vehicle_type: VehicleType;
  masked_phone: string;
  rating: number;
  completed_deliveries: number;
}

export interface DeliveryPricingConfig {
  base_fee: number;
  per_km_rate: number;
  min_fee: number;
  agent_payout_ratio: number; // e.g. 0.85 (85% goes to agent)
}

export interface DeliveryRequest {
  id: string;
  booking_id: string;
  customer_id: string;
  customer_name: string;
  owner_id: string;
  owner_name: string;
  item_summary: string;
  pickup_area: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_address: string;
  dropoff_landmark: string | null;
  dropoff_lat: number;
  dropoff_lng: number;
  customer_phone_masked: string;
  customer_phone?: string; // Retained for active assigned delivery only
  distance_km: number;
  delivery_fee: number;
  agent_payout: number;
  stage: DeliveryStage;
  assigned_agent_id: string | null;
  assigned_agent?: PublicAgentSummary | null;
  rejected_agent_ids: string[];
  otp_code: string;
  owner_handover_confirmed: boolean;
  pickup_photo_url: string | null;
  delivery_proof_photo_url: string | null;
  cancelled_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryReview {
  id: string;
  delivery_request_id: string;
  agent_id: string;
  reviewer_id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface DeliveryComplaint {
  id: string;
  delivery_request_id: string;
  reporter_id: string;
  reporter_name: string;
  subject: string;
  description: string;
  status: "open" | "resolved" | "dismissed";
  admin_note: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  role_target: "customer" | "owner" | "agent" | "admin";
  title: string;
  message: string;
  link: string;
  read: boolean;
  created_at: string;
}

// ======================================================
// Unified Properties & Spaces (7 Categories)
// ======================================================

export type PropertyCategoryKey =
  | "residential"
  | "commercial"
  | "farmhouses"
  | "agricultural"
  | "function_halls"
  | "schools"
  | "bachelor_rooms";

export type PropertyListingPurpose = "rent" | "sale";

export type VerificationStatus =
  | "unverified"
  | "pending"
  | "approved"
  | "rejected"
  | "more_docs_requested";

export interface PropertyListing {
  id: string;
  owner_id: string;
  owner_name: string;
  category: PropertyCategoryKey;
  subcategory: string;
  purpose: PropertyListingPurpose;
  title: string;
  description: string;
  location: string;
  city: string;
  lat: number;
  lng: number;
  price: number; // monthly rent, per-day/event rate, or sale price
  price_unit: "month" | "day" | "event" | "total" | "acre" | "person_month";
  deposit: number;
  size_label: string;
  size_sqft?: number;
  photo_url: string;
  available_from: string;
  booked_dates?: string[];
  verification_status: VerificationStatus;
  verified_at?: string | null;
  rating: number;
  review_count: number;
  supports_advance_booking: boolean;
  supports_offline_arrangement: boolean;
  created_at: string;

  // Residential / Commercial
  bedrooms?: number;
  furnishing?: "Furnished" | "Semi-Furnished" | "Unfurnished";

  // Farmhouses
  guest_capacity?: number;
  has_pool?: boolean;

  // Agricultural Farm Lands
  acres?: number;
  price_per_acre?: number;
  soil_type?: string;
  water_availability?: "Borewell" | "Canal" | "Irrigated" | "Dry / Rain-fed" | "Organic Drip";
  has_borewell?: boolean;
  has_electricity?: boolean;
  road_access?: string;
  ownership_info?: string;

  // Function Halls & Event Venues
  seating_capacity?: number;
  has_parking?: boolean;
  catering_available?: boolean;
  decoration_available?: boolean;
  has_ac?: boolean;

  // Schools & Institutional Buildings
  classrooms?: number;
  floors?: number;
  facilities?: string[];

  // Bachelor Room Sharing
  gender_preference?: "Boys" | "Girls" | "Co-ed";
  sharing_type?: "Single" | "Double" | "Triple" | "Four-Sharing" | "Flat Sharing";
  food_included?: boolean;
  has_wifi?: boolean;
  electricity_included?: boolean;
  available_beds?: number;
  roommate_preferences?: string;
}

export type PropertyDocType =
  | "ownership_doc"
  | "sale_deed"
  | "encumbrance_certificate"
  | "land_record"
  | "property_tax_receipt";

export interface PropertyDocumentItem {
  doc_type: PropertyDocType;
  label: string;
  file_name: string;
  reference_masked: string;
  uploaded_at: string;
}

/** Private owner verification submission — documents are protected from public view */
export interface PropertyVerificationSubmission {
  id: string;
  property_id: string;
  property_title: string;
  owner_id: string;
  owner_name: string;
  documents: PropertyDocumentItem[];
  status: VerificationStatus;
  admin_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

// ======================================================
// Enhanced Payment Integration & Receipts
// ======================================================

export type PaymentMethodChoice =
  | "gpay_upi"
  | "phonepe_upi"
  | "razorpay_card"
  | "cash_cod";

export type PaymentPlanChoice = "full" | "advance";

export type PaymentStatus =
  | "paid"
  | "partial_advance"
  | "cash_due"
  | "refunded";

export interface PaymentTransaction {
  id: string;
  receipt_number: string;
  booking_id: string;
  customer_id: string;
  customer_name: string;
  owner_id: string;
  owner_name: string;
  item_title: string;
  booking_kind: "rental" | "property_space";
  payment_method: PaymentMethodChoice;
  payment_plan: PaymentPlanChoice;
  total_booking_amount: number;
  paid_amount: number;
  remaining_balance: number;
  security_deposit: number;
  owner_approved_offline: boolean;
  gateway_ref: string;
  verified_on_server: boolean;
  status: PaymentStatus;
  created_at: string;
}
