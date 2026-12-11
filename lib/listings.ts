import { KORATLA_COORDS } from "@/lib/constants";
import { haversineKm } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  Category,
  EnrichedListing,
  Listing,
  ListingType,
  NearbyListingRPC,
  Profile,
} from "@/types/database";

export interface FetchListingsParams {
  lat: number;
  lng: number;
  radiusKm: number;
  search?: string;
  typeFilter?: "all" | ListingType;
  categoryId?: number | null;
}

export async function fetchCategories(): Promise<Category[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("id", { ascending: true });

  if (error || !data) return [];
  return data as Category[];
}

export async function fetchNearbyListings({
  lat,
  lng,
  radiusKm,
  search = "",
  typeFilter = "all",
  categoryId = null,
}: FetchListingsParams): Promise<EnrichedListing[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const userLat = lat || KORATLA_COORDS.lat;
  const userLng = lng || KORATLA_COORDS.lng;
  const cleanSearch = search.trim();

  // 1. Query Supabase nearby_listings RPC
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "nearby_listings",
    {
      user_lat: userLat,
      user_lng: userLng,
      radius_km: radiusKm,
      search: cleanSearch || null,
    }
  );

  let baseRows: Array<Partial<Listing> & { id: string; distance_km?: number }> =
    [];

  if (!rpcError && Array.isArray(rpcData)) {
    baseRows = (rpcData as NearbyListingRPC[]).map((row) => ({
      id: row.id,
      title: row.title,
      type: row.type,
      price_per_day: Number(row.price_per_day),
      price_with_owner:
        row.price_with_owner !== null ? Number(row.price_with_owner) : null,
      photo_url: row.photo_url,
      distance_km: Number(row.distance_km),
    }));
  } else {
    // Fallback query if RPC signature differs or search param needs client filtering
    const { data: fallbackData } = await supabase
      .from("listings")
      .select("*")
      .eq("is_active", true);

    baseRows = ((fallbackData as Listing[]) || [])
      .map((item) => ({
        ...item,
        distance_km:
          item.lat && item.lng
            ? haversineKm(userLat, userLng, item.lat, item.lng)
            : 1.5,
      }))
      .filter((item) => (item.distance_km ?? 0) <= radiusKm);
  }

  if (baseRows.length === 0) return [];

  const ids = baseRows.map((r) => r.id);

  // 2. Hydrate full listing metadata + owners + reviews for ratings
  const [{ data: fullListings }, { data: categories }] = await Promise.all([
    supabase.from("listings").select("*").in("id", ids).eq("is_active", true),
    supabase.from("categories").select("*"),
  ]);

  const listingMap = new Map<string, Listing>(
    ((fullListings as Listing[]) || []).map((l) => [l.id, l])
  );
  const categoryMap = new Map<number, Category>(
    ((categories as Category[]) || []).map((c) => [c.id, c])
  );

  const ownerIds = Array.from(
    new Set(
      ((fullListings as Listing[]) || [])
        .map((l) => l.owner_id)
        .filter(Boolean)
    )
  );

  const [{ data: profiles }, { data: reviews }] = await Promise.all([
    ownerIds.length > 0
      ? supabase.from("profiles").select("*").in("id", ownerIds)
      : Promise.resolve({ data: [] }),
    ownerIds.length > 0
      ? supabase
          .from("reviews")
          .select("reviewee_id, rating")
          .in("reviewee_id", ownerIds)
      : Promise.resolve({ data: [] }),
  ]);

  const profileMap = new Map<string, Profile>(
    ((profiles as Profile[]) || []).map((p) => [p.id, p])
  );

  const ratingStats = new Map<string, { sum: number; count: number }>();
  for (const rev of (reviews as Array<{ reviewee_id: string; rating: number }>) || []) {
    const prev = ratingStats.get(rev.reviewee_id) || { sum: 0, count: 0 };
    ratingStats.set(rev.reviewee_id, {
      sum: prev.sum + Number(rev.rating),
      count: prev.count + 1,
    });
  }

  const enriched: EnrichedListing[] = [];
  for (const row of baseRows) {
    const full = listingMap.get(row.id);
    if (!full) continue;

    if (typeFilter !== "all" && full.type !== typeFilter) continue;
    if (categoryId !== null && full.category_id !== categoryId) continue;

    if (cleanSearch) {
      const hay = `${full.title} ${full.description || ""} ${
        full.area || ""
      }`.toLowerCase();
      if (!hay.includes(cleanSearch.toLowerCase()) && rpcError) continue;
    }

    const stat = ratingStats.get(full.owner_id);
    enriched.push({
      ...full,
      price_per_day: Number(full.price_per_day),
      price_with_owner:
        full.price_with_owner !== null ? Number(full.price_with_owner) : null,
      deposit: Number(full.deposit || 0),
      distance_km: row.distance_km,
      category: full.category_id ? categoryMap.get(full.category_id) ?? null : null,
      owner: profileMap.get(full.owner_id) ?? null,
      avg_rating: stat ? stat.sum / stat.count : undefined,
      review_count: stat ? stat.count : 0,
    });
  }

  return enriched.sort(
    (a, b) => (a.distance_km ?? 99) - (b.distance_km ?? 99)
  );
}
