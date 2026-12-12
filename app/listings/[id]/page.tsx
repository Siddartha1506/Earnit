"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Star,
  Check,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { OptionSelector } from "@/components/OptionSelector";
import { SkeletonDetail } from "@/components/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/hooks/useCart";
import { useLocation } from "@/hooks/useLocation";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import { DEMO_REVIEWS, getAllDemoListings } from "@/lib/demo-data";
import { formatDistance, formatRs, haversineKm } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  BookingOption,
  Category,
  Listing,
  Profile,
  Review,
} from "@/types/database";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { lat, lng } = useLocation();
  const { addItem, items } = useCart();
  const { showToast } = useToast();

  const [listing, setListing] = useState<Listing | null>(null);
  const [owner, setOwner] = useState<Profile | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedOption, setSelectedOption] =
    useState<BookingOption>("item_only");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const id = params?.id;
    if (!id) {
      const t = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(t);
    }

    let active = true;

    async function load() {
      await Promise.resolve();
      setLoading(true);

      const loadDemoFallback = () => {
        const match = getAllDemoListings(lat, lng).find((d) => d.id === id);
        if (!match) {
          setListing(null);
          setLoading(false);
          return;
        }
        setListing(match);
        setOwner(match.owner ?? null);
        setCategory(match.category ?? null);
        setReviews(DEMO_REVIEWS[match.id] || []);
        setLoading(false);
      };

      if (!supabase || String(id).startsWith("demo-")) {
        loadDemoFallback();
        return;
      }

      const { data: listingRow, error: listingErr } = await supabase
        .from("listings")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!active) return;

      if (listingErr || !listingRow) {
        loadDemoFallback();
        return;
      }

      const l = listingRow as Listing;
      setListing(l);

      const [{ data: ownerRow }, { data: catRow }, { data: bookingItems }] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", l.owner_id).maybeSingle(),
          l.category_id
            ? supabase
                .from("categories")
                .select("*")
                .eq("id", l.category_id)
                .maybeSingle()
            : Promise.resolve({ data: null }),
          supabase
            .from("booking_items")
            .select("id")
            .eq("listing_id", l.id),
        ]);

      if (!active) return;
      setOwner((ownerRow as Profile) ?? null);
      setCategory((catRow as Category) ?? null);

      // Load reviews for this listing's booking_items or owner
      const itemIds = ((bookingItems as Array<{ id: string }>) || []).map(
        (b) => b.id
      );

      let reviewRows: Review[] = [];
      if (itemIds.length > 0) {
        const { data: revData } = await supabase
          .from("reviews")
          .select("*")
          .in("booking_item_id", itemIds)
          .order("created_at", { ascending: false });
        reviewRows = (revData as Review[]) || [];
      }

      if (reviewRows.length === 0) {
        const { data: ownerRevData } = await supabase
          .from("reviews")
          .select("*")
          .eq("reviewee_id", l.owner_id)
          .order("created_at", { ascending: false })
          .limit(6);
        reviewRows = (ownerRevData as Review[]) || [];
      }

      const reviewerIds = Array.from(
        new Set(reviewRows.map((r) => r.reviewer_id).filter(Boolean))
      );

      if (reviewerIds.length > 0) {
        const { data: reviewers } = await supabase
          .from("profiles")
          .select("id, full_name, area, is_verified")
          .in("id", reviewerIds);
        const reviewerMap = new Map(
          ((reviewers as Profile[]) || []).map((p) => [p.id, p])
        );
        reviewRows = reviewRows.map((r) => ({
          ...r,
          reviewer: reviewerMap.get(r.reviewer_id) ?? null,
        }));
      }

      if (active) {
        setReviews(reviewRows);
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [params?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl py-2">
        <SkeletonDetail />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          title="Listing not found"
          description="This item or skill may have been removed by its owner."
          ctaLabel="Back to Explore"
          ctaHref="/"
        />
      </div>
    );
  }

  const distanceKm =
    listing.lat && listing.lng
      ? haversineKm(lat, lng, listing.lat, listing.lng)
      : undefined;

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length
      : null;

  const isInCart = items.some((i) => i.listing_id === listing.id);

  const activeDailyPrice =
    selectedOption === "item_with_owner" && listing.price_with_owner
      ? Number(listing.price_with_owner)
      : Number(listing.price_per_day);

  const handleAddToCart = () => {
    addItem({
      listing_id: listing.id,
      owner_id: listing.owner_id,
      owner_name: owner?.full_name || "Local Neighbor",
      owner_verified: Boolean(owner?.is_verified),
      title: listing.title,
      type: listing.type,
      photo_url: listing.photo_url,
      area: listing.area || owner?.area || "Koratla",
      lat: listing.lat,
      lng: listing.lng,
      option: selectedOption,
      price_per_day: Number(listing.price_per_day),
      price_with_owner:
        listing.price_with_owner !== null
          ? Number(listing.price_with_owner)
          : null,
      deposit: Number(listing.deposit || 0),
    });
    showToast(`Added "${listing.title}" to your cart!`, "success");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-6 animate-fade-up">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-[#5C5558] hover:bg-black/5 hover:text-[#2B2B2B] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Listing Photo */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-gray-100 shadow-sm">
        <img
          src={listing.photo_url || FALLBACK_LISTING_IMAGE}
          alt={listing.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-2">
          <Badge variant="solidGreen" className="px-3 py-1">
            {listing.type === "skill" ? "Skill" : "Item"}
          </Badge>
          {category && (
            <Badge className="bg-white/95 text-[#2B2B2B] shadow-xs px-3 py-1">
              {category.name}
            </Badge>
          )}
        </div>
      </div>

      {/* Title, Distance, Owner */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            {listing.title}
          </h1>
          {avgRating !== null && (
            <div className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#FFE6EE] px-2.5 py-1 text-sm font-bold text-[#8B1E3F]">
              <Star className="h-4 w-4 fill-[#F48FB1] text-[#F48FB1]" />
              {avgRating.toFixed(1)}
              <span className="text-xs font-normal text-[#5C5558]">
                ({reviews.length})
              </span>
            </div>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[#5C5558]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-[#8B1E3F]" />
            {distanceKm !== undefined ? formatDistance(distanceKm) : "Nearby"} ·{" "}
            {listing.area || owner?.area || "Koratla"}
          </span>
        </div>
      </div>

      {/* Owner Card */}
      <Card>
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B1E3F] text-base font-bold text-white">
              {(owner?.full_name || "N")[0].toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-[#2B2B2B]">
                  {owner?.full_name || "Verified Neighbor"}
                </p>
                {owner?.is_verified && (
                  <span
                    title="Verified Rent tree Member"
                    className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[11px] font-semibold text-[#8B1E3F]"
                  >
                    <BadgeCheck className="h-3.5 w-3.5 text-[#8B1E3F]" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C5558]">
                {owner?.area || "Koratla, Telangana"}
                {avgRating !== null
                  ? ` · ★ ${avgRating.toFixed(1)} (${reviews.length} reviews)`
                  : ""}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Option Selector: Item only vs Item + Owner */}
      <OptionSelector
        type={listing.type}
        pricePerDay={Number(listing.price_per_day)}
        priceWithOwner={
          listing.price_with_owner !== null
            ? Number(listing.price_with_owner)
            : null
        }
        value={selectedOption}
        onChange={setSelectedOption}
        ownerName={owner?.full_name}
      />

      {/* Deposit & Trust Shield Box */}
      <div className="rounded-2xl border border-[#8B1E3F]/25 bg-[#FFE6EE]/60 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8B1E3F]" />
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">
                {Number(listing.deposit) > 0
                  ? `${formatRs(listing.deposit)} Refundable Deposit`
                  : "Trust Shield Protected"}
              </p>
              <p className="text-xs font-medium text-[#8B1E3F]">
                Refunded after safe return · Handover &amp; return photos verified
                in app
              </p>
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-[#8B1E3F]/15 pt-3 text-center text-[11px] font-semibold text-[#2B2B2B]">
          <div className="rounded-xl bg-white/80 px-1.5 py-2">
            1. Deposit held
          </div>
          <div className="rounded-xl bg-white/80 px-1.5 py-2">
            2. Handover photo
          </div>
          <div className="rounded-xl bg-white/80 px-1.5 py-2">
            3. Return photo
          </div>
          <div className="rounded-xl bg-white/80 px-1.5 py-2 text-[#8B1E3F]">
            4. Refunded
          </div>
        </div>
      </div>

      {/* Description */}
      {listing.description && (
        <Card>
          <CardContent className="p-4">
            <h2 className="text-sm font-bold text-[#2B2B2B]">
              About this {listing.type === "skill" ? "service" : "item"}
            </h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#5C5558]">
              {listing.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Add to Cart Action Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[#F48FB1]/40 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-[#5C5558]">Selected daily rate</p>
          <p className="text-xl font-bold text-[#8B1E3F]">
            {formatRs(activeDailyPrice)}
            <span className="text-xs font-normal text-[#5C5558]">/day</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="lg" className="flex-1 sm:flex-none" onClick={handleAddToCart}>
            {isInCart ? (
              <>
                <Check className="h-4 w-4" />
                Update Cart
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </>
            )}
          </Button>
          {isInCart && (
            <Link href="/cart">
              <Button size="lg" variant="accent">
                Go to Cart
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base font-bold text-[#2B2B2B]">
          Neighbor Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-[#FFE6EE] bg-white p-5 text-center text-sm text-[#5C5558]">
            No reviews yet. Be the first to book and share feedback!
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFE6EE] text-xs font-bold text-[#8B1E3F]">
                        {(review.reviewer?.full_name || "N")[0].toUpperCase()}
                      </span>
                      <span className="text-sm font-semibold text-[#2B2B2B]">
                        {review.reviewer?.full_name || "Koratla Neighbor"}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-[#FFE6EE] px-2 py-0.5 text-xs font-bold text-[#8B1E3F]">
                      <Star className="h-3 w-3 fill-[#F48FB1] text-[#F48FB1]" />
                      {review.rating}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="mt-2 text-sm text-[#5C5558]">
                      {review.comment}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
