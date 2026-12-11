import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { BookingItemStatus, BookingStatus } from "@/types/database";

type ActionType = "accept" | "decline" | "handover" | "return";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookingItemId } = await context.params;
    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const action = body.action as ActionType;
    const photoUrl = body.photo_url ? String(body.photo_url) : null;

    const { data: item, error: itemError } = await supabase
      .from("booking_items")
      .select("*")
      .eq("id", bookingItemId)
      .maybeSingle();

    if (itemError || !item) {
      return NextResponse.json(
        { error: "Booking item not found" },
        { status: 404 }
      );
    }

    if (item.owner_id !== user.id) {
      return NextResponse.json(
        { error: "Only the owner can update this booking item" },
        { status: 403 }
      );
    }

    let nextItemStatus: BookingItemStatus;
    if (action === "accept") nextItemStatus = "accepted";
    else if (action === "decline") nextItemStatus = "declined";
    else if (action === "handover") nextItemStatus = "handed_over";
    else if (action === "return") nextItemStatus = "returned";
    else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    if ((action === "handover" || action === "return") && !photoUrl) {
      return NextResponse.json(
        { error: "Condition photo is required for Trust Shield verification" },
        { status: 400 }
      );
    }

    if (action === "handover" || action === "return") {
      const stage = action === "handover" ? "handover" : "return";
      const { error: photoErr } = await supabase.from("condition_photos").insert({
        booking_item_id: bookingItemId,
        stage,
        photo_url: photoUrl,
        uploaded_by: user.id,
      });

      if (photoErr) {
        return NextResponse.json(
          { error: photoErr.message },
          { status: 500 }
        );
      }
    }

    const { error: updateError } = await supabase
      .from("booking_items")
      .update({ status: nextItemStatus })
      .eq("id", bookingItemId);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    // Recompute parent booking status based on all sibling items
    const { data: siblings } = await supabase
      .from("booking_items")
      .select("status")
      .eq("booking_id", item.booking_id);

    const statuses = ((siblings as Array<{ status: BookingItemStatus }>) || []).map(
      (s) => s.status
    );

    let nextBookingStatus: BookingStatus = "pending";
    if (statuses.length > 0) {
      if (statuses.every((s) => s === "declined" || s === "cancelled")) {
        nextBookingStatus = "cancelled";
      } else if (
        statuses.every(
          (s) => s === "returned" || s === "declined" || s === "cancelled"
        )
      ) {
        nextBookingStatus = "completed";
      } else if (statuses.some((s) => s === "handed_over")) {
        nextBookingStatus = "in_use";
      } else if (statuses.some((s) => s === "returned")) {
        nextBookingStatus = "returned";
      } else if (statuses.some((s) => s === "accepted")) {
        nextBookingStatus = "confirmed";
      }
    }

    await supabase
      .from("bookings")
      .update({ status: nextBookingStatus })
      .eq("id", item.booking_id);

    return NextResponse.json({
      status: nextItemStatus,
      bookingStatus: nextBookingStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 }
    );
  }
}
