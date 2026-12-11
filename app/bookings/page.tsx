"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Camera,
  Check,
  Radio,
  RotateCcw,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ReviewModal } from "@/components/ReviewModal";
import { SkeletonBookings } from "@/components/SkeletonCard";
import { TrustTimeline } from "@/components/TrustTimeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import { formatRs } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  Booking,
  BookingItem,
  BookingItemStatus,
  ConditionPhoto,
  EnrichedBooking,
  EnrichedBookingItem,
  Listing,
  Profile,
  Review,
} from "@/types/database";

interface OwnerRequestRow extends EnrichedBookingItem {
  booking?: Booking & { customer?: Profile | null };
}

function statusBadge(status: BookingItemStatus) {
  switch (status) {
    case "pending":
      return <Badge variant="amber">Pending approval</Badge>;
    case "accepted":
      return <Badge variant="default">Accepted · Ready for handover</Badge>;
    case "handed_over":
      return <Badge variant="solidGreen">In Use · Handover Verified</Badge>;
    case "returned":
      return <Badge variant="solidGreen">Returned · Deposit Refunded</Badge>;
    case "declined":
      return <Badge variant="danger">Declined</Badge>;
    case "cancelled":
      return <Badge variant="neutral">Cancelled</Badge>;
  }
}

export default function BookingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"customer" | "owner">("customer");
  const [customerBookings, setCustomerBookings] = useState<EnrichedBooking[]>(
    []
  );
  const [ownerRequests, setOwnerRequests] = useState<OwnerRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<{
    bookingItemId: string;
    revieweeId: string;
    listingTitle: string;
    ownerName: string;
  } | null>(null);

  const loadAllBookings = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await Promise.resolve();
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    try {
      // 1. Customer bookings + Owner booking_items
      const [{ data: myBookings }, { data: myOwnerItems }] = await Promise.all([
        supabase
          .from("bookings")
          .select("*")
          .eq("customer_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("booking_items")
          .select("*")
          .eq("owner_id", user.id),
      ]);

      const bookingRows = (myBookings as Booking[]) || [];
      const myBookingIds = bookingRows.map((b) => b.id);

      const { data: customerItems } =
        myBookingIds.length > 0
          ? await supabase
              .from("booking_items")
              .select("*")
              .in("booking_id", myBookingIds)
          : { data: [] };

      const cItems = (customerItems as BookingItem[]) || [];
      const oItems = (myOwnerItems as BookingItem[]) || [];

      const allItems = [...cItems, ...oItems];
      const allItemIds = Array.from(new Set(allItems.map((i) => i.id)));
      const allListingIds = Array.from(
        new Set(allItems.map((i) => i.listing_id))
      );
      const ownerBookingIds = Array.from(
        new Set(oItems.map((i) => i.booking_id))
      );

      const { data: ownerBookingsData } =
        ownerBookingIds.length > 0
          ? await supabase
              .from("bookings")
              .select("*")
              .in("id", ownerBookingIds)
          : { data: [] };

      const ownerBookingsList = (ownerBookingsData as Booking[]) || [];
      const profileIds = Array.from(
        new Set([
          ...cItems.map((i) => i.owner_id),
          ...ownerBookingsList.map((b) => b.customer_id),
        ])
      );

      const [
        { data: listingsData },
        { data: profilesData },
        { data: photosData },
        { data: reviewsData },
      ] = await Promise.all([
        allListingIds.length > 0
          ? supabase.from("listings").select("*").in("id", allListingIds)
          : Promise.resolve({ data: [] }),
        profileIds.length > 0
          ? supabase.from("profiles").select("*").in("id", profileIds)
          : Promise.resolve({ data: [] }),
        allItemIds.length > 0
          ? supabase
              .from("condition_photos")
              .select("*")
              .in("booking_item_id", allItemIds)
              .order("created_at", { ascending: true })
          : Promise.resolve({ data: [] }),
        allItemIds.length > 0
          ? supabase
              .from("reviews")
              .select("*")
              .in("booking_item_id", allItemIds)
          : Promise.resolve({ data: [] }),
      ]);

      const listingMap = new Map(
        ((listingsData as Listing[]) || []).map((l) => [l.id, l])
      );
      const profileMap = new Map(
        ((profilesData as Profile[]) || []).map((p) => [p.id, p])
      );

      const photosByItem = new Map<string, ConditionPhoto[]>();
      for (const p of (photosData as ConditionPhoto[]) || []) {
        const list = photosByItem.get(p.booking_item_id) || [];
        list.push(p);
        photosByItem.set(p.booking_item_id, list);
      }

      const reviewsByItem = new Map<string, Review[]>();
      for (const r of (reviewsData as Review[]) || []) {
        const list = reviewsByItem.get(r.booking_item_id) || [];
        list.push(r);
        reviewsByItem.set(r.booking_item_id, list);
      }

      const enrichItem = (bi: BookingItem): EnrichedBookingItem => ({
        ...bi,
        listing: listingMap.get(bi.listing_id) ?? null,
        owner: profileMap.get(bi.owner_id) ?? null,
        condition_photos: photosByItem.get(bi.id) || [],
        reviews: reviewsByItem.get(bi.id) || [],
      });

      const enrichedCustomerBookings: EnrichedBooking[] = bookingRows.map(
        (b) => ({
          ...b,
          booking_items: cItems
            .filter((i) => i.booking_id === b.id)
            .map(enrichItem),
        })
      );

      const ownerBookingMap = new Map(
        ownerBookingsList.map((b) => [
          b.id,
          { ...b, customer: profileMap.get(b.customer_id) ?? null },
        ])
      );

      const enrichedOwnerRequests: OwnerRequestRow[] = oItems
        .map((i) => ({
          ...enrichItem(i),
          booking: ownerBookingMap.get(i.booking_id),
        }))
        .sort((a, b) =>
          (b.booking?.created_at || "").localeCompare(
            a.booking?.created_at || ""
          )
        );

      setCustomerBookings(enrichedCustomerBookings);
      setOwnerRequests(enrichedOwnerRequests);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    const t = setTimeout(() => {
      void loadAllBookings();
    }, 0);
    return () => clearTimeout(t);
  }, [authLoading, loadAllBookings]);

  // Supabase Realtime for instant two-phone updates
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    const channel = supabase
      .channel(`earnit-bookings-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        () => loadAllBookings()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "booking_items" },
        () => loadAllBookings()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "condition_photos" },
        () => loadAllBookings()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadAllBookings, user]);

  const handleOwnerDecision = async (
    itemId: string,
    action: "accept" | "decline"
  ) => {
    setBusyItemId(itemId);
    try {
      const res = await fetch(`/api/bookings/${itemId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      showToast(
        action === "accept"
          ? "Request accepted! Ready for handover photo."
          : "Request declined.",
        action === "accept" ? "success" : "info"
      );
      await loadAllBookings();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update status",
        "error"
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const handleConditionPhoto = async (
    itemId: string,
    stage: "handover" | "return",
    file: File
  ) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    setBusyItemId(itemId);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `condition/${itemId}-${stage}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error(`Photo upload failed: ${uploadError.message}`);
      }

      const { data: pubData } = supabase.storage
        .from("photos")
        .getPublicUrl(filePath);

      const res = await fetch(`/api/bookings/${itemId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: stage,
          photo_url: pubData.publicUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save photo");

      showToast(
        stage === "handover"
          ? "Handover photo saved! Rental is now In Use."
          : "Return photo verified! Deposit refunded & booking completed.",
        "success"
      );
      await loadAllBookings();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload photo",
        "error"
      );
    } finally {
      setBusyItemId(null);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <EmptyState
          title="Sign in to view your bookings"
          description="Track your Trust Shield deposit timeline, upload handover photos, and review neighbors."
          ctaLabel="Sign In"
          ctaHref="/login"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">My Bookings</h1>
          <p className="text-xs text-[#6B7280]">
            Trust Shield protects every pickup, return, and deposit
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F7EF] px-3 py-1 text-xs font-semibold text-[#0B8047]">
          <Radio className="h-3.5 w-3.5 animate-pulse text-[#0F9D58]" />
          Live updates on
        </span>
      </div>

      {/* As Customer vs As Owner Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setTab("customer")}
          className={`rounded-xl py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            tab === "customer"
              ? "bg-[#0F9D58] text-white shadow-xs"
              : "text-[#6B7280] hover:text-[#1F2937]"
          }`}
        >
          As Customer ({customerBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("owner")}
          className={`rounded-xl py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            tab === "owner"
              ? "bg-[#0F9D58] text-white shadow-xs"
              : "text-[#6B7280] hover:text-[#1F2937]"
          }`}
        >
          As Owner ({ownerRequests.length})
        </button>
      </div>

      {loading ? (
        <SkeletonBookings count={3} />
      ) : tab === "customer" ? (
        customerBookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Find a nearby car, camera, party speaker, or local pro in Koratla to get started."
            ctaLabel="Browse Listings"
            ctaHref="/"
          />
        ) : (
          <div className="space-y-4">
            {customerBookings.map((booking) => (
              <Card key={booking.id}>
                <CardContent className="space-y-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
                      <Calendar className="h-4 w-4 text-[#0F9D58]" />
                      <span>
                        {booking.start_date} → {booking.end_date}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#1F2937]">
                        Total {formatRs(booking.total_amount)}
                      </span>
                      <Badge
                        variant={
                          booking.status === "completed"
                            ? "solidGreen"
                            : booking.status === "cancelled"
                            ? "danger"
                            : "amber"
                        }
                      >
                        {booking.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {booking.booking_items.map((item) => {
                      const alreadyReviewed = (item.reviews || []).some(
                        (r) => r.reviewer_id === user?.id
                      );

                      return (
                        <div key={item.id} className="space-y-3">
                          <div className="flex items-start gap-3">
                            <Link
                              href={`/listings/${item.listing_id}`}
                              className="shrink-0"
                            >
                              <img
                                src={
                                  item.listing?.photo_url ||
                                  FALLBACK_LISTING_IMAGE
                                }
                                alt={item.listing?.title || "Booked item"}
                                className="h-16 w-16 rounded-xl object-cover"
                              />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                  href={`/listings/${item.listing_id}`}
                                  className="truncate text-sm font-bold text-[#1F2937] hover:text-[#0F9D58]"
                                >
                                  {item.listing?.title || "Listing"}
                                </Link>
                                {statusBadge(item.status)}
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                                <span>
                                  Owner:{" "}
                                  <strong className="text-[#1F2937]">
                                    {item.owner?.full_name || "Neighbor"}
                                  </strong>
                                </span>
                                {item.option === "item_with_owner" && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7E0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6700]">
                                    <UserCheck className="h-3 w-3" />
                                    With owner
                                  </span>
                                )}
                                <span className="font-semibold text-[#0F9D58]">
                                  {formatRs(item.price)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <TrustTimeline
                            status={item.status}
                            deposit={Number(item.deposit || 0)}
                            photos={item.condition_photos || []}
                          />

                          {item.status === "returned" && (
                            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-3.5 py-2.5">
                              <span className="text-xs font-medium text-[#6B7280]">
                                {alreadyReviewed
                                  ? "You rated this booking"
                                  : "Trip completed! How was your experience?"}
                              </span>
                              {alreadyReviewed ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F9D58]">
                                  <Star className="h-3.5 w-3.5 fill-[#FFB300] text-[#FFB300]" />
                                  Reviewed
                                </span>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="accent"
                                  onClick={() =>
                                    setReviewTarget({
                                      bookingItemId: item.id,
                                      revieweeId: item.owner_id,
                                      listingTitle:
                                        item.listing?.title || "Booking",
                                      ownerName:
                                        item.owner?.full_name || "Owner",
                                    })
                                  }
                                >
                                  <Star className="h-3.5 w-3.5" />
                                  Leave Review
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : ownerRequests.length === 0 ? (
        <EmptyState
          title="No incoming booking requests yet"
          description="List an item or skill in Koratla to start receiving local bookings."
          ctaLabel="Add a Listing"
          ctaHref="/add"
        />
      ) : (
        <div className="space-y-4">
          {ownerRequests.map((req) => {
            const isBusy = busyItemId === req.id;
            return (
              <Card key={req.id}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <img
                      src={req.listing?.photo_url || FALLBACK_LISTING_IMAGE}
                      alt={req.listing?.title || "Listing"}
                      className="h-16 w-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-bold text-[#1F2937]">
                          {req.listing?.title || "Your Listing"}
                        </h3>
                        {statusBadge(req.status)}
                      </div>

                      <p className="mt-1 text-xs text-[#6B7280]">
                        Customer:{" "}
                        <strong className="text-[#1F2937]">
                          {req.booking?.customer?.full_name || "Local Neighbor"}
                        </strong>{" "}
                        {req.booking?.start_date
                          ? `· ${req.booking.start_date} to ${req.booking.end_date}`
                          : ""}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#0F9D58]">
                          Earn {formatRs(req.price)}
                        </span>
                        {req.option === "item_with_owner" && (
                          <span className="rounded-full bg-[#FFF7E0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6700]">
                            With Owner selected
                          </span>
                        )}
                        {Number(req.deposit) > 0 && (
                          <span className="text-[#6B7280]">
                            · Deposit {formatRs(req.deposit)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <TrustTimeline
                    status={req.status}
                    deposit={Number(req.deposit || 0)}
                    photos={req.condition_photos || []}
                    compact
                  />

                  {/* Owner Action Controls */}
                  {req.status === "pending" && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleOwnerDecision(req.id, "decline")}
                      >
                        <X className="h-4 w-4 text-[#DC2626]" />
                        Decline
                      </Button>
                      <Button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOwnerDecision(req.id, "accept")}
                      >
                        <Check className="h-4 w-4" />
                        {isBusy ? "Updating..." : "Accept Request"}
                      </Button>
                    </div>
                  )}

                  {req.status === "accepted" && (
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0F9D58] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0B8047] pressable">
                      <Camera className="h-4 w-4" />
                      {isBusy
                        ? "Uploading handover photo..."
                        : "Take handover photo"}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        disabled={isBusy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file)
                            handleConditionPhoto(req.id, "handover", file);
                        }}
                        className="hidden"
                      />
                    </label>
                  )}

                  {req.status === "handed_over" && (
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#FFB300] px-5 py-3 text-sm font-bold text-[#1F2937] shadow-sm hover:bg-[#e5a100] pressable">
                      <RotateCcw className="h-4 w-4" />
                      {isBusy
                        ? "Uploading return photo..."
                        : "Take return photo & complete"}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        disabled={isBusy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleConditionPhoto(req.id, "return", file);
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {reviewTarget && (
        <ReviewModal
          open={Boolean(reviewTarget)}
          bookingItemId={reviewTarget.bookingItemId}
          revieweeId={reviewTarget.revieweeId}
          listingTitle={reviewTarget.listingTitle}
          ownerName={reviewTarget.ownerName}
          onClose={() => setReviewTarget(null)}
          onSubmitted={loadAllBookings}
        />
      )}
    </div>
  );
}
