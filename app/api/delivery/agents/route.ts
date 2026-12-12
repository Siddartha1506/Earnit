import { NextRequest, NextResponse } from "next/server";
import { maskGovId, maskPhone } from "@/lib/ecosystem";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ agents: [], source: "local" });
  }

  const { data, error } = await supabase
    .from("delivery_agents")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return NextResponse.json({ agents: [], source: "local" });
  }

  // Mask sensitive fields in API response
  const sanitized = data.map((a) => ({
    ...a,
    phone_masked: maskPhone(a.phone),
    phone: undefined,
    email: undefined,
  }));

  return NextResponse.json({ agents: sanitized, source: "supabase" });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const fullName = String(body.full_name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim();
    const area = String(body.area || "").trim();
    const vehicleType = String(body.vehicle_type || "").trim();
    const govIdType = String(body.gov_id_type || "").trim();
    const govIdNumber = String(body.gov_id_number || "").trim();
    const serviceAreas = Array.isArray(body.service_areas)
      ? body.service_areas
      : [];

    if (!fullName || !phone || !email || !area || !vehicleType || !govIdNumber) {
      return NextResponse.json(
        { error: "All required delivery agent registration fields must be filled" },
        { status: 400 }
      );
    }

    if (!/^[0-9+\-\s]{10,15}$/.test(phone)) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit mobile number" },
        { status: 400 }
      );
    }

    if (govIdNumber.replace(/\s+/g, "").length < 6) {
      return NextResponse.json(
        { error: "Please enter a valid Government ID number for verification" },
        { status: 400 }
      );
    }

    const gov_id_masked = maskGovId(govIdNumber);
    const supabase = await getSupabaseServerClient();

    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data, error } = await supabase
          .from("delivery_agents")
          .insert({
            user_id: user.id,
            full_name: fullName,
            phone,
            email,
            photo_url: body.photo_url || null,
            area,
            lat: Number(body.lat ?? 18.8167),
            lng: Number(body.lng ?? 78.7167),
            service_areas: serviceAreas,
            availability_status:
              body.availability_status === "unavailable"
                ? "unavailable"
                : "available",
            vehicle_type: vehicleType,
            gov_id_type: govIdType || "Aadhaar ID",
            gov_id_masked,
            gov_id_verified: true,
            approval_status: "pending",
          })
          .select("*")
          .single();

        if (!error && data) {
          return NextResponse.json({
            agent: { ...data, phone: undefined, email: undefined },
            source: "supabase",
          });
        }
      }
    }

    return NextResponse.json({
      agent: {
        full_name: fullName,
        gov_id_masked,
        approval_status: "pending",
      },
      source: "local",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to register delivery agent" },
      { status: 400 }
    );
  }
}
