import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { KORATLA_COORDS } from "@/lib/constants";
import { haversineKm } from "@/lib/format";

export async function GET() {
  return NextResponse.json({
    enabled: Boolean(process.env.ANTHROPIC_API_KEY),
  });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Smart search is not configured" },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const query = String(body.query || "").trim();
    const userLat = Number(body.lat ?? KORATLA_COORDS.lat);
    const userLng = Number(body.lng ?? KORATLA_COORDS.lng);

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Database not configured" },
        { status: 500 }
      );
    }

    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, type");

    const categoryNames = (categories || []).map((c) => c.name);

    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-haiku-latest",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: `You help users search a local rental & skill marketplace called Rent tree.
Available categories: ${categoryNames.join(", ")}.
User request: "${query}"
Return ONLY valid JSON with:
{"keywords": ["short search words"], "categories": ["exact matching category names from list"], "summary": "short 1-line explanation"}`,
          },
        ],
      }),
    });

    if (!anthropicRes.ok) {
      return NextResponse.json(
        { error: "Smart search request failed" },
        { status: 502 }
      );
    }

    const aiJson = await anthropicRes.json();
    const textContent = aiJson?.content?.[0]?.text || "{}";
    const jsonMatch = textContent.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    const matchedCategoryNames: string[] = Array.isArray(parsed.categories)
      ? parsed.categories
      : [];
    const keywords: string[] = Array.isArray(parsed.keywords)
      ? parsed.keywords
      : [query];

    const matchedCategoryIds = (categories || [])
      .filter((c) => matchedCategoryNames.includes(c.name))
      .map((c) => c.id);

    const { data: allListings } = await supabase
      .from("listings")
      .select("*")
      .eq("is_active", true);

    const lowerKeywords = keywords.map((k) => k.toLowerCase());
    const matchedListings = (allListings || [])
      .filter((item) => {
        const inCategory =
          item.category_id && matchedCategoryIds.includes(item.category_id);
        const text = `${item.title} ${item.description || ""}`.toLowerCase();
        const matchesKeyword = lowerKeywords.some((kw) => text.includes(kw));
        return inCategory || matchesKeyword;
      })
      .map((item) => ({
        ...item,
        distance_km:
          item.lat && item.lng
            ? haversineKm(userLat, userLng, item.lat, item.lng)
            : 1.5,
      }))
      .sort((a, b) => a.distance_km - b.distance_km);

    return NextResponse.json({
      summary:
        parsed.summary ||
        `Matched ${matchedListings.length} local items & skills for "${query}"`,
      categories: matchedCategoryNames,
      keywords,
      listings: matchedListings,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not process smart search" },
      { status: 500 }
    );
  }
}
