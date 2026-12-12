import { NextRequest, NextResponse } from "next/server";
import { getProperties } from "@/lib/properties-data";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "all";
  const purpose = searchParams.get("purpose") || "all";
  const location = (searchParams.get("location") || "").toLowerCase();

  const supabase = await getSupabaseServerClient();
  if (supabase) {
    let query = supabase.from("properties_spaces").select("*");
    if (category !== "all") query = query.eq("category", category);
    if (purpose !== "all") query = query.eq("purpose", purpose);
    const { data, error } = await query.order("created_at", {
      ascending: false,
    });
    if (!error && data && data.length > 0) {
      return NextResponse.json({ properties: data, source: "supabase" });
    }
  }

  const fallback = getProperties().filter((p) => {
    if (category !== "all" && p.category !== category) return false;
    if (purpose !== "all" && p.purpose !== purpose) return false;
    if (
      location &&
      !`${p.location} ${p.city}`.toLowerCase().includes(location)
    ) {
      return false;
    }
    return true;
  });

  return NextResponse.json({ properties: fallback, source: "catalog" });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const location = String(body.location || "").trim();
    const price = Number(body.price || 0);

    if (title.length < 4 || !location || price <= 0) {
      return NextResponse.json(
        { error: "Title, location, and valid price are required" },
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
          .from("properties_spaces")
          .insert({
            owner_id: user.id,
            category: body.category,
            subcategory: body.subcategory,
            purpose: body.purpose || "rent",
            title,
            description: body.description || "",
            location,
            city: body.city || "Koratla",
            lat: Number(body.lat ?? 18.8167),
            lng: Number(body.lng ?? 78.7167),
            price,
            price_unit: body.price_unit || "month",
            deposit: Number(body.deposit || 0),
            size_label: body.size_label || "",
            photo_url: body.photo_url || null,
            available_from: body.available_from || null,
            verification_status: "unverified",
            metadata: body.metadata || {},
          })
          .select("*")
          .single();

        if (!error && data) {
          return NextResponse.json({ property: data, source: "supabase" });
        }
      }
    }

    return NextResponse.json({ ok: true, source: "local" });
  } catch {
    return NextResponse.json(
      { error: "Invalid property submission" },
      { status: 400 }
    );
  }
}
