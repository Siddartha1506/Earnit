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

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  area: string | null;
  lat: number | null;
  lng: number | null;
  is_verified: boolean;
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
  option: BookingOption;
  price_per_day: number;
  price_with_owner: number | null;
  deposit: number;
}
