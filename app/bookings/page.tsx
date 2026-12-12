"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Camera,
  Check,
  KeyRound,
  MessageSquareWarning,
  Radio,
  Receipt,
  RotateCcw,
  Star,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import { DeliveryTracker } from "@/components/DeliveryTracker";
import { EmptyState } from "@/components/EmptyState";
import { ReviewModal } from "@/components/ReviewModal";
import { SkeletonBookings } from "@/components/SkeletonCard";
import { TrustTimeline } from "@/components/TrustTimeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import { getDemoBookings, updateDemoBookingAction } from "@/lib/demo-data";
import {
  cancelDeliveryRequest,
  getDeliveryRequests,
  ownerConfirmDeliveryHandover,
  submitDeliveryComplaint,
  submitDeliveryReview,
} from "@/lib/ecosystem";
import { formatRs } from "@/lib/format";
import {
  formatPaymentMethodLabel,
  getPaymentTransactions,
  settleRemainingBalance,
} from "@/lib/payments";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  Booking,
  BookingItem,
  BookingItemStatus,
  ConditionPhoto,
  DeliveryRequest,
  EnrichedBooking,
  EnrichedBookingItem,
  Listing,
  PaymentTransaction,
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
  const { user, profile, isDemoMode, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"customer" | "owner">("customer");
  const [customerBookings, setCustomerBookings] = useState<EnrichedBooking[]>(
    []
  );
  const [ownerRequests, setOwnerRequests] = useState<OwnerRequestRow[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryRequest[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [agentRatings, setAgentRatings] = useState<Record<string, number>>({});
  const [agentComments, setAgentComments] = useState<Record<string, string>>({});
  const [reviewedDeliveries, setReviewedDeliveries] = useState<Record<string, boolean>>({});
  const [complaintOpenId, setComplaintOpenId] = useState<string | null>(null);
  const [complaintText, setComplaintText] = useState("");

  const [reviewTarget, setReviewTarget] = useState<{
    bookingItemId: string;
    revieweeId: string;
    listingTitle: string;
    ownerName: string;
  } | null>(null);

  const loadAllBookings = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await Promise.resolve();
    if (!user) {
      setLoading(false);
      return;
    }

    const loadDemoState = () => {
      const allDemo = getDemoBookings();
      setCustomerBookings(allDemo.filter((b) => b.customer_id === user.id));
      const ownerRows: OwnerRequestRow[] = [];
      for (const b of allDemo) {
        for (const item of b.booking_items) {
          if (item.owner_id === user.id) {
            ownerRows.push({ ...item, booking: b });
          }
        }
      }
      setOwnerRequests(ownerRows);
      setDeliveries(getDeliveryRequests());
      setTransactions(
        getPaymentTransactions().filter(
          (t) => t.customer_id === user.id || t.owner_id === user.id
        )
      );
      setLoading(false);
    };

    if (isDemoMode || !supabase) {
      loadDemoState();
      return;
    }

    try {
      // 1. Customer bookings + Owner booking_items
      const [{ data: myBookings, error: bErr }, { data: myOwnerItems }] =
        await Promise.all([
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

      if (bErr) {
        loadDemoState();
        return;
      }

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
      setDeliveries(getDeliveryRequests());
      setTransactions(
        getPaymentTransactions().filter(
          (t) => t.customer_id === user.id || t.owner_id === user.id
        )
      );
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

  // Supabase Realtime + local demo storage listener for instant updates
  useEffect(() => {
    const handleDemoSync = () => {
      void loadAllBookings();
    };
    window.addEventListener("storage", handleDemoSync);
    window.addEventListener("earnit-demo-bookings-updated", handleDemoSync);
    window.addEventListener("earnit-ecosystem-updated", handleDemoSync);

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || isDemoMode) {
      return () => {
        window.removeEventListener("storage", handleDemoSync);
        window.removeEventListener("earnit-demo-bookings-updated", handleDemoSync);
        window.removeEventListener("earnit-ecosystem-updated", handleDemoSync);
      };
    }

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
      window.removeEventListener("storage", handleDemoSync);
      window.removeEventListener("earnit-demo-bookings-updated", handleDemoSync);
      supabase.removeChannel(channel);
    };
  }, [isDemoMode, loadAllBookings, user]);

  const handleOwnerDecision = async (
    itemId: string,
    action: "accept" | "decline"
  ) => {
    setBusyItemId(itemId);
    try {
      if (isDemoMode || itemId.startsWith("demo-")) {
        updateDemoBookingAction(itemId, action);
        showToast(
          action === "accept"
            ? "Request accepted! Ready for handover photo."
            : "Request declined.",
          action === "accept" ? "success" : "info"
        );
        await loadAllBookings();
        return;
      }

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
    if (!user) return;

    setBusyItemId(itemId);
    try {
      if (isDemoMode || itemId.startsWith("demo-") || !supabase) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => resolve(FALLBACK_LISTING_IMAGE);
          reader.readAsDataURL(file);
        });
        updateDemoBookingAction(itemId, stage, dataUrl);
        showToast(
          stage === "handover"
            ? "Handover photo saved! Rental is now In Use."
            : "Return photo verified! Deposit refunded & booking completed.",
          "success"
        );
        await loadAllBookings();
        return;
      }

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
          <h1 className="text-2xl font-bold text-[#2B2B2B]">My Bookings</h1>
          <p className="text-xs text-[#5C5558]">
            Trust Shield protects every pickup, return, and deposit
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE6EE] px-3 py-1 text-xs font-semibold text-[#8B1E3F]">
          <Radio className="h-3.5 w-3.5 animate-pulse text-[#8B1E3F]" />
          Live updates on
        </span>
      </div>

      {/* As Customer vs As Owner Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#F48FB1]/40 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setTab("customer")}
          className={`rounded-xl py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            tab === "customer"
              ? "bg-[#8B1E3F] text-white shadow-xs"
              : "text-[#5C5558] hover:text-[#2B2B2B]"
          }`}
        >
          As Customer ({customerBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("owner")}
          className={`rounded-xl py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            tab === "owner"
              ? "bg-[#8B1E3F] text-white shadow-xs"
              : "text-[#5C5558] hover:text-[#2B2B2B]"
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
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FFE6EE] pb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5C5558]">
                      <Calendar className="h-4 w-4 text-[#8B1E3F]" />
                      <span>
                        {booking.start_date} → {booking.end_date}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#2B2B2B]">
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
                                  className="truncate text-sm font-bold text-[#2B2B2B] hover:text-[#8B1E3F]"
                                >
                                  {item.listing?.title || "Listing"}
                                </Link>
                                {statusBadge(item.status)}
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5C5558]">
                                <span>
                                  Owner:{" "}
                                  <strong className="text-[#2B2B2B]">
                                    {item.owner?.full_name || "Neighbor"}
                                  </strong>
                                </span>
                                {item.option === "item_with_owner" && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[11px] font-semibold text-[#8B1E3F]">
                                    <UserCheck className="h-3 w-3" />
                                    With owner
                                  </span>
                                )}
                                <span className="font-semibold text-[#8B1E3F]">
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
                              <span className="text-xs font-medium text-[#5C5558]">
                                {alreadyReviewed
                                  ? "You rated this booking"
                                  : "Trip completed! How was your experience?"}
                              </span>
                              {alreadyReviewed ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#8B1E3F]">
                                  <Star className="h-3.5 w-3.5 fill-[#F48FB1] text-[#F48FB1]" />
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

                  {/* Ikshana Go Customer Delivery Section */}
                  {(() => {
                    const del = deliveries.find(
                      (d) => d.booking_id === booking.id
                    );
                    if (!del) return null;
                    const canCancel = [
                      "delivery_requested",
                      "finding_agents",
                      "agent_accepted",
                      "owner_notified",
                    ].includes(del.stage);

                    return (
                      <div className="space-y-3 border-t border-[#FFE6EE] pt-3">
                        <DeliveryTracker stage={del.stage} />

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFF8FA] p-3 text-xs">
                          <div>
                            <p className="font-semibold text-[#2B2B2B]">
                              Drop-off: {del.dropoff_address}
                            </p>
                            {del.assigned_agent ? (
                              <p className="mt-0.5 text-[#5C5558]">
                                Agent:{" "}
                                <strong>{del.assigned_agent.full_name}</strong>{" "}
                                ({del.assigned_agent.vehicle_type}) · ★{" "}
                                {del.assigned_agent.rating} ·{" "}
                                {del.assigned_agent.masked_phone}
                              </p>
                            ) : (
                              <p className="mt-0.5 text-[#5C5558]">
                                Finding a nearby Ikshana Go agent...
                              </p>
                            )}
                          </div>

                          {del.stage !== "completed" &&
                            del.stage !== "cancelled" && (
                              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFE6EE] px-3 py-1.5 font-bold text-[#8B1E3F]">
                                <KeyRound className="h-3.5 w-3.5" />
                                Delivery OTP: {del.otp_code}
                              </div>
                            )}
                        </div>

                        {del.delivery_proof_photo_url && (
                          <div className="flex items-center gap-2 rounded-xl bg-[#FFE6EE]/60 p-2 text-xs font-semibold text-[#8B1E3F]">
                            <img
                              src={del.delivery_proof_photo_url}
                              alt="Delivery proof"
                              className="h-10 w-10 rounded-lg object-cover"
                            />
                            Delivery proof photo captured
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {canCancel && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const res = cancelDeliveryRequest(
                                  del.id,
                                  "Cancelled by customer"
                                );
                                if (!res.ok) showToast(res.error!, "error");
                                else showToast("Delivery cancelled.", "info");
                                void loadAllBookings();
                              }}
                            >
                              <X className="h-3.5 w-3.5 text-[#DC2626]" />
                              Cancel Delivery
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setComplaintOpenId(
                                complaintOpenId === del.id ? null : del.id
                              )
                            }
                          >
                            <MessageSquareWarning className="h-3.5 w-3.5" />
                            Report Issue
                          </Button>
                        </div>

                        {complaintOpenId === del.id && (
                          <div className="flex gap-2">
                            <Input
                              value={complaintText}
                              onChange={(e) => setComplaintText(e.target.value)}
                              placeholder="Describe delivery issue for Admin..."
                            />
                            <Button
                              size="sm"
                              onClick={() => {
                                if (!complaintText.trim()) return;
                                submitDeliveryComplaint({
                                  deliveryRequestId: del.id,
                                  reporterId: user?.id || "customer",
                                  reporterName:
                                    profile?.full_name || "Customer",
                                  subject: "Customer delivery complaint",
                                  description: complaintText.trim(),
                                });
                                setComplaintText("");
                                setComplaintOpenId(null);
                                showToast(
                                  "Complaint sent to Ikshana Go Admin.",
                                  "success"
                                );
                              }}
                            >
                              Send
                            </Button>
                          </div>
                        )}

                        {del.stage === "completed" &&
                          del.assigned_agent &&
                          !reviewedDeliveries[del.id] && (
                            <div className="space-y-2 rounded-2xl border border-[#F48FB1]/45 bg-[#FFE6EE]/45 p-3">
                              <p className="text-xs font-bold text-[#2B2B2B]">
                                Rate Ikshana Go Agent ({del.assigned_agent.full_name})
                              </p>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() =>
                                      setAgentRatings((p) => ({
                                        ...p,
                                        [del.id]: s,
                                      }))
                                    }
                                    className="p-1 cursor-pointer"
                                  >
                                    <Star
                                      className={`h-5 w-5 ${
                                        s <= (agentRatings[del.id] ?? 5)
                                          ? "fill-[#F48FB1] text-[#F48FB1]"
                                          : "text-gray-300"
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                              <div className="flex gap-2">
                                <Input
                                  value={agentComments[del.id] || ""}
                                  onChange={(e) =>
                                    setAgentComments((p) => ({
                                      ...p,
                                      [del.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Quick feedback on delivery..."
                                />
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    submitDeliveryReview({
                                      deliveryRequestId: del.id,
                                      agentId: del.assigned_agent!.id,
                                      reviewerId: user?.id || "customer",
                                      reviewerName:
                                        profile?.full_name || "Customer",
                                      rating: agentRatings[del.id] ?? 5,
                                      comment: agentComments[del.id] || "",
                                    });
                                    setReviewedDeliveries((p) => ({
                                      ...p,
                                      [del.id]: true,
                                    }));
                                    showToast(
                                      "Thanks for rating your Ikshana Go agent!",
                                      "success"
                                    );
                                  }}
                                >
                                  Submit
                                </Button>
                              </div>
                            </div>
                          )}
                      </div>
                    );
                  })()}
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
                        <h3 className="truncate text-sm font-bold text-[#2B2B2B]">
                          {req.listing?.title || "Your Listing"}
                        </h3>
                        {statusBadge(req.status)}
                      </div>

                      <p className="mt-1 text-xs text-[#5C5558]">
                        Customer:{" "}
                        <strong className="text-[#2B2B2B]">
                          {req.booking?.customer?.full_name || "Local Neighbor"}
                        </strong>{" "}
                        {req.booking?.start_date
                          ? `· ${req.booking.start_date} to ${req.booking.end_date}`
                          : ""}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#8B1E3F]">
                          Earn {formatRs(req.price)}
                        </span>
                        {req.option === "item_with_owner" && (
                          <span className="rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[11px] font-semibold text-[#8B1E3F]">
                            With Owner selected
                          </span>
                        )}
                        {Number(req.deposit) > 0 && (
                          <span className="text-[#5C5558]">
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

                  {/* Owner Ikshana Go Delivery Pickup Integration */}
                  {(() => {
                    const del = deliveries.find(
                      (d) => d.booking_id === req.booking_id
                    );
                    if (!del) return null;
                    return (
                      <div className="space-y-2.5 rounded-2xl border border-[#F48FB1]/40 bg-[#FFE6EE]/45 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B1E3F]">
                            <Truck className="h-4 w-4 text-[#8B1E3F]" />
                            Ikshana Go Delivery Requested
                          </span>
                          <Badge variant="default">
                            {del.stage.replace(/_/g, " ")}
                          </Badge>
                        </div>

                        {del.assigned_agent ? (
                          <p className="text-xs text-[#2B2B2B]">
                            Assigned Agent:{" "}
                            <strong>{del.assigned_agent.full_name}</strong> (
                            {del.assigned_agent.vehicle_type} · ★{" "}
                            {del.assigned_agent.rating} ·{" "}
                            {del.assigned_agent.masked_phone})
                          </p>
                        ) : (
                          <p className="text-xs text-[#5C5558]">
                            Finding nearby approved delivery agent...
                          </p>
                        )}

                        <DeliveryTracker stage={del.stage} compact />

                        {del.assigned_agent &&
                          !del.owner_handover_confirmed &&
                          del.stage !== "cancelled" && (
                            <Button
                              size="sm"
                              className="w-full"
                              onClick={() => {
                                ownerConfirmDeliveryHandover(del.id);
                                showToast(
                                  "Item handover to Ikshana Go agent confirmed!",
                                  "success"
                                );
                                void loadAllBookings();
                              }}
                            >
                              <Check className="h-4 w-4" />
                              Confirm Item Handover to Agent
                            </Button>
                          )}
                      </div>
                    );
                  })()}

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
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#8B1E3F] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#6E1631] pressable">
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
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F48FB1] px-5 py-3 text-sm font-bold text-[#8B1E3F] shadow-sm hover:bg-[#ee7aa1] pressable">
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

      {/* Booking Payment History & Receipts */}
      {transactions.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#2B2B2B]">
            <Receipt className="h-4 w-4 text-[#8B1E3F]" />
            Booking Payment History &amp; Receipts ({transactions.length})
          </h2>

          <div className="space-y-2.5">
            {transactions.map((txn) => (
              <Card key={txn.id}>
                <CardContent className="space-y-2 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FFE6EE] pb-2">
                    <div>
                      <span className="font-bold text-[#8B1E3F]">
                        {txn.receipt_number}
                      </span>{" "}
                      ·{" "}
                      <span className="font-semibold text-[#2B2B2B]">
                        {txn.item_title}
                      </span>
                    </div>
                    <Badge
                      variant={
                        txn.status === "paid"
                          ? "solidGreen"
                          : txn.status === "cash_due"
                          ? "neutral"
                          : "amber"
                      }
                    >
                      {txn.status.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div>
                      <span className="text-[#5C5558]">Method:</span>{" "}
                      <strong className="text-[#2B2B2B]">
                        {formatPaymentMethodLabel(txn.payment_method)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#5C5558]">Paid:</span>{" "}
                      <strong className="text-[#8B1E3F]">
                        {formatRs(txn.paid_amount)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#5C5558]">Balance:</span>{" "}
                      <strong className="text-[#2B2B2B]">
                        {formatRs(txn.remaining_balance)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#5C5558]">Deposit:</span>{" "}
                      <strong className="text-[#2B2B2B]">
                        {formatRs(txn.security_deposit)}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-[11px] text-[#5C5558]">
                      Ref: {txn.gateway_ref}
                      {txn.owner_approved_offline
                        ? " · Owner-approved arrangement"
                        : ""}
                    </span>

                    {txn.remaining_balance > 0 && (
                      <Button
                        size="sm"
                        variant="soft"
                        onClick={async () => {
                          const res = await fetch("/api/payments", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              booking_id: txn.booking_id,
                              owner_id: txn.owner_id,
                              item_title: `${txn.item_title} (Balance Settlement)`,
                              booking_kind: txn.booking_kind,
                              payment_method: "gpay_upi",
                              payment_plan: "full",
                              total_booking_amount: txn.remaining_balance,
                              security_deposit: 0,
                            }),
                          });
                          const data = await res.json();
                          if (res.ok) {
                            settleRemainingBalance(
                              txn.id,
                              data.gateway_ref || `BAL-${Date.now()}`
                            );
                            showToast(
                              `Remaining balance ${formatRs(
                                txn.remaining_balance
                              )} settled!`,
                              "success"
                            );
                            void loadAllBookings();
                          }
                        }}
                      >
                        Pay Balance {formatRs(txn.remaining_balance)}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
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
