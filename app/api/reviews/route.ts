import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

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
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const bookingItemId = String(body.booking_item_id || "");
    const revieweeId = String(body.reviewee_id || "");
    const rating = Number(body.rating);
    const comment = body.comment ? String(body.comment).trim() : null;

    if (!bookingItemId || !revieweeId) {
      return NextResponse.json(
        { error: "Booking item and owner are required" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("reviews")
      .select("id")
      .eq("booking_item_id", bookingItemId)
      .eq("reviewer_id", user.id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "You have already reviewed this booking" },
        { status: 409 }
      );
    }

    const { data: review, error } = await supabase
      .from("reviews")
      .insert({
        booking_item_id: bookingItemId,
        reviewer_id: user.id,
        reviewee_id: revieweeId,
        rating,
        comment,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ review });
  } catch {
    return NextResponse.json(
      { error: "Could not save review" },
      { status: 500 }
    );
  }
}
