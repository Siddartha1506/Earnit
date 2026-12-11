"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  IndianRupee,
  PackageCheck,
  Plus,
  Star,
} from "lucide-react";
import { EarningsEstimator } from "@/components/EarningsEstimator";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonBookings } from "@/components/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { formatRs } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Booking, BookingItem, Listing } from "@/types/database";

interface DashboardUpcoming extends BookingItem {
  listing?: Listing | null;
  booking?: Booking | null;
}

export default function OwnerDashboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [totalEarned, setTotalEarned] = useState(0);
  const [activeListingsCount, setActiveListingsCount] = useState(0);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [upcoming, setUpcoming] = useState<DashboardUpcoming[]>([]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      const t = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(t);
    }

    async function loadDashboard() {
      if (!supabase || !user) return;
      await Promise.resolve();
      setLoading(true);

      const [{ data: myListings }, { data: myItems }, { data: myReviews }] =
        await Promise.all([
          supabase.from("listings").select("*").eq("owner_id", user.id),
          supabase.from("booking_items").select("*").eq("owner_id", user.id),
          supabase
            .from("reviews")
            .select("rating")
            .eq("reviewee_id", user.id),
        ]);

      const listings = (myListings as Listing[]) || [];
      const items = (myItems as BookingItem[]) || [];
      const reviews = (myReviews as Array<{ rating: number }>) || [];

      setActiveListingsCount(listings.filter((l) => l.is_active).length);

      const earned = items
        .filter((i) =>
          ["accepted", "handed_over", "returned"].includes(i.status)
        )
        .reduce((sum, i) => sum + Number(i.price || 0), 0);
      setTotalEarned(earned);

      if (reviews.length > 0) {
        const avg =
          reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length;
        setAvgRating(avg);
      }

      const upcomingItems = items.filter((i) =>
        ["pending", "accepted", "handed_over"].includes(i.status)
      );

      const bookingIds = Array.from(
        new Set(upcomingItems.map((i) => i.booking_id))
      );
      const { data: bookingRows } =
        bookingIds.length > 0
          ? await supabase.from("bookings").select("*").in("id", bookingIds)
          : { data: [] };

      const listingMap = new Map(listings.map((l) => [l.id, l]));
      const bookingMap = new Map(
        ((bookingRows as Booking[]) || []).map((b) => [b.id, b])
      );

      setUpcoming(
        upcomingItems.map((i) => ({
          ...i,
          listing: listingMap.get(i.listing_id) ?? null,
          booking: bookingMap.get(i.booking_id) ?? null,
        }))
      );
      setLoading(false);
    }

    loadDashboard();
  }, [user]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <EmptyState
          title="Sign in to view your Owner Hub"
          description="Track your earnings, manage active listings, and estimate monthly income."
          ctaLabel="Sign In"
          ctaHref="/login"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">Owner Hub</h1>
          <p className="text-xs text-[#6B7280]">
            Welcome back, {profile?.full_name || "Neighbor"} ·{" "}
            {profile?.area || "Koratla"}
          </p>
        </div>
        <Link href="/add">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            Add Listing
          </Button>
        </Link>
      </div>

      {loading ? (
        <SkeletonBookings count={2} />
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="border-[#0F9D58]/20 bg-[#E8F7EF]/45">
              <CardContent className="p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B8047]">
                  <IndianRupee className="h-3.5 w-3.5" />
                  Total Earned
                </div>
                <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
                  {formatRs(totalEarned)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280]">
                  <PackageCheck className="h-3.5 w-3.5 text-[#0F9D58]" />
                  Active Listings
                </div>
                <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
                  {activeListingsCount}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280]">
                  <Star className="h-3.5 w-3.5 text-[#FFB300]" />
                  Owner Rating
                </div>
                <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
                  {avgRating ? avgRating.toFixed(1) : "New"}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Interactive Earnings Estimator */}
          <EarningsEstimator interactive />

          {/* Upcoming Bookings */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-base font-bold text-[#1F2937]">
                <CalendarClock className="h-4 w-4 text-[#0F9D58]" />
                Upcoming Bookings ({upcoming.length})
              </h2>
              <Link
                href="/bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D58] hover:underline"
              >
                Manage all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcoming.length === 0 ? (
              <EmptyState
                title="No upcoming bookings right now"
                description="Add another popular item or offer an Item + Owner option to boost bookings."
                ctaLabel="Add a Listing"
                ctaHref="/add"
              />
            ) : (
              <div className="space-y-2.5">
                {upcoming.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="flex items-center justify-between gap-3 p-4">
                      <div>
                        <p className="text-sm font-bold text-[#1F2937]">
                          {item.listing?.title || "Listing"}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {item.booking?.start_date} → {item.booking?.end_date} ·{" "}
                          {item.option === "item_with_owner"
                            ? "With Owner"
                            : "Item Only"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-[#0F9D58]">
                          {formatRs(item.price)}
                        </p>
                        <Badge
                          variant={
                            item.status === "pending" ? "amber" : "default"
                          }
                        >
                          {item.status.replace("_", " ")}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
