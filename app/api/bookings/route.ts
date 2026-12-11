import { NextRequest, NextResponse } from "next/server";
import { PLATFORM_FEE_RATE } from "@/lib/constants";
import { calcDaysBetween } from "@/lib/format";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { BookingOption, Listing } from "@/types/database";

interface CartPayloadItem {
  listing_id: string;
  option: BookingOption;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to complete your booking" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const startDate = String(body.start_date || "");
    const endDate = String(body.end_date || "");
    const items = Array.isArray(body.items)
      ? (body.items as CartPayloadItem[])
      : [];

    if (!startDate || !endDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return NextResponse.json(
        { error: "Please select valid start and end dates" },
        { status: 400 }
      );
    }

    if (endDate < startDate) {
      return NextResponse.json(
        { error: "End date cannot be earlier than start date" },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty" },
        { status: 400 }
      );
    }

    const listingIds = Array.from(new Set(items.map((i) => i.listing_id)));
    const { data: dbListings, error: listingsError } = await supabase
      .from("listings")
      .select("*")
      .in("id", listingIds)
      .eq("is_active", true);

    if (listingsError || !dbListings) {
      return NextResponse.json(
        { error: "Could not verify listings" },
        { status: 500 }
      );
    }

    const listingMap = new Map<string, Listing>(
      (dbListings as Listing[]).map((l) => [l.id, l])
    );

    const days = calcDaysBetween(startDate, endDate);
    let rentalTotal = 0;
    let depositTotal = 0;

    const validatedItems: Array<{
      listing_id: string;
      owner_id: string;
      option: BookingOption;
      price: number;
      deposit: number;
      status: "pending";
    }> = [];

    for (const reqItem of items) {
      const listing = listingMap.get(reqItem.listing_id);
      if (!listing) {
        return NextResponse.json(
          { error: "One or more listings in your cart are unavailable" },
          { status: 400 }
        );
      }

      const requestedOption: BookingOption =
        reqItem.option === "item_with_owner" ? "item_with_owner" : "item_only";

      if (
        requestedOption === "item_with_owner" &&
        (listing.price_with_owner === null ||
          Number(listing.price_with_owner) <= 0)
      ) {
        return NextResponse.json(
          {
            error: `"With owner" option is not available for ${listing.title}`,
          },
          { status: 400 }
        );
      }

      const dailyRate =
        requestedOption === "item_with_owner"
          ? Number(listing.price_with_owner)
          : Number(listing.price_per_day);

      const lineRental = Math.round(dailyRate * days);
      const lineDeposit = Math.round(Number(listing.deposit || 0));

      rentalTotal += lineRental;
      depositTotal += lineDeposit;

      validatedItems.push({
        listing_id: listing.id,
        owner_id: listing.owner_id,
        option: requestedOption,
        price: lineRental,
        deposit: lineDeposit,
        status: "pending",
      });
    }

    const platformFee = Math.round(rentalTotal * PLATFORM_FEE_RATE);
    const totalAmount = rentalTotal + depositTotal + platformFee;

    const { data: bookingRow, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        customer_id: user.id,
        start_date: startDate,
        end_date: endDate,
        total_amount: totalAmount,
        deposit_total: depositTotal,
        status: "pending",
      })
      .select("*")
      .single();

    if (bookingError || !bookingRow) {
      return NextResponse.json(
        { error: bookingError?.message || "Failed to create booking" },
        { status: 500 }
      );
    }

    const { error: itemsError } = await supabase.from("booking_items").insert(
      validatedItems.map((vi) => ({
        ...vi,
        booking_id: bookingRow.id,
      }))
    );

    if (itemsError) {
      // Rollback parent booking if items insertion fails
      await supabase.from("bookings").delete().eq("id", bookingRow.id);
      return NextResponse.json(
        { error: itemsError.message || "Failed to save booking items" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      booking: bookingRow,
      summary: {
        days,
        rentalTotal,
        depositTotal,
        platformFee,
        totalAmount,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid booking request" },
      { status: 400 }
    );
  }
}
