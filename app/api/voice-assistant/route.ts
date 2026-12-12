import { NextRequest, NextResponse } from "next/server";
import { DEMO_LISTINGS } from "@/lib/demo-data";
import { formatRs } from "@/lib/format";
import { getProperties } from "@/lib/properties-data";
import { getSupabaseServerClient } from "@/lib/supabase/server";

interface VoiceResultItem {
  kind: "listing" | "property";
  id: string;
  title: string;
  subtitle: string;
  priceText: string;
  location: string;
  href: string;
  verified?: boolean;
  capacity?: number;
}

function parseNaturalQuery(rawQuery: string) {
  const q = rawQuery.toLowerCase();

  // Extract capacity e.g. "20 people", "300 guests", "25 members"
  const capMatch = q.match(/(\d+)\s*(people|guests|members|persons|seats|seating|మంది|लोग)/);
  const minCapacity = capMatch ? Number(capMatch[1]) : 0;

  // Extract location hint
  const knownCities = [
    "hyderabad",
    "koratla",
    "moinabad",
    "shamshabad",
    "jubilee hills",
    "madhapur",
    "gachibowli",
    "banjara hills",
    "kukatpally",
    "ameerpet",
    "jagtial",
    "karimnagar",
  ];
  const matchedLocation = knownCities.find((c) => q.includes(c)) || "";

  // Navigation intent
  let navigateTo: string | null = null;
  if (
    q.includes("open properties") ||
    q.includes("go to properties") ||
    q.includes("show spaces") ||
    q.includes("open spaces")
  ) {
    navigateTo = "/properties";
  } else if (q.includes("open cart") || q.includes("go to cart") || q.includes("checkout")) {
    navigateTo = "/cart";
  } else if (q.includes("open booking") || q.includes("my booking") || q.includes("track delivery")) {
    navigateTo = "/bookings";
  } else if (q.includes("ikshana") || q.includes("delivery dashboard") || q.includes("delivery agent")) {
    navigateTo = "/delivery";
  } else if (q.includes("reverse") || q.includes("post a need")) {
    navigateTo = "/requests";
  } else if (q.includes("owner hub") || q.includes("dashboard")) {
    navigateTo = "/dashboard";
  } else if (q.includes("go home") || q.includes("open home")) {
    navigateTo = "/";
  }

  // Booking intent
  const wantsBooking =
    q.includes("book") ||
    q.includes("reserve") ||
    q.includes("add to cart") ||
    q.includes("బుక్") ||
    q.includes("बुक");

  // Category / keyword mapping (including Telugu & Hindi common terms)
  const keywordAliases: Array<[string[], string[]]> = [
    [["farmhouse", "farm house", "ఫామ్‌హౌస్", "ఫామ్ హౌస్", "फार्महाउस"], ["farmhouse", "farmhouses"]],
    [["land", "acre", "farmland", "farm land", "పొలం", "భూమి", "खेत", "जमीन"], ["agricultural", "land", "acre"]],
    [["hall", "marriage", "wedding", "banquet", "convention", "function", "ఫంక్షన్ హాల్", "కళ్యాణ", "हॉल", "शादी"], ["function_halls", "hall", "banquet"]],
    [["school", "college", "hostel", "training", "coaching", "స్కూల్", "स्कूल"], ["schools", "school", "coaching", "classrooms"]],
    [["bachelor", "sharing", "roommate", "pg", "boys", "girls", "రూమ్", "कमरा"], ["bachelor_rooms", "sharing", "room"]],
    [["apartment", "flat", "villa", "house", "అపార్ట్మెంట్", "ఇల్లు", "फ्लैट", "घर"], ["residential", "apartment", "house"]],
    [["shop", "office", "warehouse", "commercial", "షాప్", "ఆఫీస్", "दुकान", "ऑफिस"], ["commercial", "shop", "office"]],
    [["car", "swift", "ertiga", "driver", "కారు", "कार"], ["car", "swift", "ertiga", "driver"]],
    [["camera", "dslr", "photographer", "కెమెరా", "कैमरा"], ["camera", "dslr", "photographer"]],
    [["speaker", "jbl", "dj", "sound", "స్పీకర్", "स्पीकर"], ["speaker", "jbl", "dj"]],
    [["projector", "ప్రొజెక్టర్", "प्रोजेक्टर"], ["projector"]],
    [["cook", "biryani", "వంట", "रसोइया"], ["cook", "biryani"]],
  ];

  const expandedTerms: string[] = [];
  for (const [triggers, targets] of keywordAliases) {
    if (triggers.some((t) => q.includes(t))) {
      expandedTerms.push(...targets);
    }
  }

  const rawWords = q
    .split(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F]+/)
    .filter(
      (w) =>
        w.length >= 2 &&
        ![
          "find",
          "show",
          "need",
          "want",
          "near",
          "with",
          "for",
          "the",
          "and",
          "people",
          "guests",
          "me",
          "a",
          "an",
          "in",
          "book",
          "please",
        ].includes(w)
    );

  return {
    minCapacity,
    matchedLocation,
    navigateTo,
    wantsBooking,
    searchTerms: Array.from(new Set([...expandedTerms, ...rawWords])),
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const query = String(body.query || "").trim();
    const language = String(body.language || "en") as "en" | "te" | "hi";

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    let parsed = parseNaturalQuery(query);
    let aiPowered = false;

    // Optional Claude NLP enhancement if ANTHROPIC_API_KEY is set on server
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (apiKey) {
      try {
        const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: "claude-3-5-haiku-latest",
            max_tokens: 260,
            messages: [
              {
                role: "user",
                content: `Extract search intent for Rent tree (rentals, skills, and 7 property/space categories: residential, commercial, farmhouses, agricultural, function_halls, schools, bachelor_rooms).
User query (${language}): "${query}"
Return ONLY JSON: {"terms":["keywords"],"location":"city or empty","minCapacity":0,"navigateTo":null}`,
              },
            ],
          }),
        });
        if (aiRes.ok) {
          const aiData = await aiRes.json();
          const txt = aiData?.content?.[0]?.text || "{}";
          const m = txt.match(/\{[\s\S]*\}/);
          if (m) {
            const j = JSON.parse(m[0]);
            if (Array.isArray(j.terms) && j.terms.length > 0) {
              parsed = {
                ...parsed,
                searchTerms: Array.from(
                  new Set([
                    ...parsed.searchTerms,
                    ...j.terms.map((t: string) => t.toLowerCase()),
                  ])
                ),
                matchedLocation:
                  (j.location && String(j.location).toLowerCase()) ||
                  parsed.matchedLocation,
                minCapacity: Number(j.minCapacity || parsed.minCapacity || 0),
                navigateTo: j.navigateTo || parsed.navigateTo,
              };
              aiPowered = true;
            }
          }
        }
      } catch {
        // Fallback gracefully to deterministic parser
      }
    }

    // Query Supabase listings + properties if configured, else use live catalog
    const supabase = await getSupabaseServerClient();
    let dbListings = DEMO_LISTINGS;
    let dbProperties = getProperties();

    if (supabase) {
      const [{ data: supaListings }, { data: supaProps }] = await Promise.all([
        supabase.from("listings").select("*").eq("is_active", true),
        supabase.from("properties_spaces").select("*"),
      ]);
      if (supaListings && supaListings.length > 0) {
        dbListings = supaListings as typeof DEMO_LISTINGS;
      }
      if (supaProps && supaProps.length > 0) {
        dbProperties = supaProps as typeof dbProperties;
      }
    }

    const results: VoiceResultItem[] = [];

    // Match Properties & Spaces
    for (const p of dbProperties) {
      const haystack = `${p.title} ${p.category} ${p.subcategory} ${p.location} ${p.city} ${p.description}`.toLowerCase();
      const matchesTerm =
        parsed.searchTerms.length === 0 ||
        parsed.searchTerms.some((t) => haystack.includes(t));
      const matchesLoc =
        !parsed.matchedLocation ||
        haystack.includes(parsed.matchedLocation);
      const cap = p.guest_capacity || p.seating_capacity || 0;
      const matchesCap = parsed.minCapacity === 0 || cap >= parsed.minCapacity;

      if (matchesTerm && matchesLoc && matchesCap) {
        results.push({
          kind: "property",
          id: p.id,
          title: p.title,
          subtitle: p.subcategory,
          priceText: `${formatRs(p.price)}/${p.price_unit.replace("_", " ")}`,
          location: p.location,
          href: `/properties/${p.id}`,
          verified: p.verification_status === "approved",
          capacity: cap || undefined,
        });
      }
    }

    // Match Rental Items & Skills
    for (const l of dbListings) {
      const haystack = `${l.title} ${l.description || ""} ${l.area || ""} ${l.type}`.toLowerCase();
      const matchesTerm =
        parsed.searchTerms.length === 0 ||
        parsed.searchTerms.some((t) => haystack.includes(t));
      const matchesLoc =
        !parsed.matchedLocation ||
        haystack.includes(parsed.matchedLocation);

      if (matchesTerm && matchesLoc && parsed.minCapacity === 0) {
        results.push({
          kind: "listing",
          id: l.id,
          title: l.title,
          subtitle: l.type === "skill" ? "Skill" : "Rental Item",
          priceText: `${formatRs(l.price_per_day)}/day`,
          location: l.area || "Koratla",
          href: `/listings/${l.id}`,
        });
      }
    }

    const topResults = results.slice(0, 6);

    let reply = "";
    if (parsed.navigateTo && topResults.length === 0) {
      reply =
        language === "te"
          ? `మీరు కోరిన పేజీని తెరుస్తున్నాను.`
          : language === "hi"
          ? `आपके लिए संबंधित पेज खोल रहा हूँ।`
          : `Opening that section for you now.`;
    } else if (topResults.length === 0) {
      reply =
        language === "te"
          ? `"${query}" కోసం సరిపోయే ఫలితాలు దొరకలేదు. దయచేసి వేరే పదాలతో ప్రయత్నించండి.`
          : language === "hi"
          ? `"${query}" के लिए कोई परिणाम नहीं मिला। कृपया दूसरा कीवर्ड आज़माएँ।`
          : `I couldn't find an exact match for "${query}". Try searching Properties & Spaces or posting a Reverse Availability request.`;
    } else {
      const first = topResults[0];
      if (language === "te") {
        reply = `${topResults.length} ఫలితాలు దొరికాయి. మొదటిది: ${first.title} (${first.location}), ధర ${first.priceText}.`;
      } else if (language === "hi") {
        reply = `${topResults.length} परिणाम मिले। पहला विकल्प: ${first.title} (${first.location}), किराया ${first.priceText}।`;
      } else {
        reply = `Found ${topResults.length} match${
          topResults.length > 1 ? "es" : ""
        }. Top result: ${first.title} in ${first.location} at ${first.priceText}.${
          parsed.wantsBooking ? " Tap Book Now on any match below to proceed." : ""
        }`;
      }
    }

    return NextResponse.json({
      reply,
      spokenText: reply,
      navigateTo: parsed.navigateTo,
      wantsBooking: parsed.wantsBooking,
      results: topResults,
      aiPowered,
    });
  } catch {
    return NextResponse.json(
      { error: "Voice assistant could not process query" },
      { status: 500 }
    );
  }
}
