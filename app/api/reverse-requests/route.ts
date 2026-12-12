import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const itemQuery = String(body.item_query || "").trim();
    const neededDate = String(body.needed_date || "").trim();
    const maxBudget = Number(body.max_budget_per_day || 0);

    if (itemQuery.length < 3) {
      return NextResponse.json(
        { error: "Describe the item you need (at least 3 characters)" },
        { status: 400 }
      );
    }

    if (!neededDate) {
      return NextResponse.json(
        { error: "Please select the date you need it" },
        { status: 400 }
      );
    }

    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from("reverse_requests")
          .insert({
            customer_id: user.id,
            item_query: itemQuery,
            needed_date: neededDate,
            max_budget_per_day: maxBudget || 1000,
            notes: body.notes || null,
            area: body.area || "Koratla",
            lat: Number(body.lat ?? 18.8167),
            lng: Number(body.lng ?? 78.7167),
            status: "open",
          })
          .select("*")
          .single();

        if (!error && data) {
          return NextResponse.json({ request: data, source: "supabase" });
        }
      }
    }

    return NextResponse.json({
      request: {
        item_query: itemQuery,
        needed_date: neededDate,
        max_budget_per_day: maxBudget,
      },
      source: "local",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not post reverse availability request" },
      { status: 400 }
    );
  }
}
