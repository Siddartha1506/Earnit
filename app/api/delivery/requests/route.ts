import { NextRequest, NextResponse } from "next/server";
import { KORATLA_COORDS } from "@/lib/constants";
import { calculateDeliveryCharge, maskPhone } from "@/lib/ecosystem";
import { haversineKm } from "@/lib/format";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const dropoffAddress = String(body.dropoff_address || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const pickupLat = Number(body.pickup_lat ?? KORATLA_COORDS.lat);
    const pickupLng = Number(body.pickup_lng ?? KORATLA_COORDS.lng);
    const dropoffLat = Number(body.dropoff_lat ?? KORATLA_COORDS.lat);
    const dropoffLng = Number(body.dropoff_lng ?? KORATLA_COORDS.lng);

    if (dropoffAddress.length < 5) {
      return NextResponse.json(
        { error: "Please enter a complete delivery address" },
        { status: 400 }
      );
    }

    const phoneDigits = customerPhone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number for delivery" },
        { status: 400 }
      );
    }

    const distanceKm = Number(
      Math.max(
        0.4,
        haversineKm(pickupLat, pickupLng, dropoffLat, dropoffLng)
      ).toFixed(1)
    );
    const { fee, agentPayout } = calculateDeliveryCharge(distanceKm);
    const otpCode = String(Math.floor(1000 + Math.random() * 9000));

    const supabase = await getSupabaseServerClient();
    if (supabase && body.booking_id) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from("delivery_requests")
          .insert({
            booking_id: body.booking_id,
            customer_id: user.id,
            owner_id: body.owner_id,
            item_summary: body.item_summary || "Rent tree Rental",
            pickup_area: body.pickup_area || KORATLA_COORDS.area,
            pickup_lat: pickupLat,
            pickup_lng: pickupLng,
            dropoff_address: dropoffAddress,
            dropoff_landmark: body.dropoff_landmark || null,
            dropoff_lat: dropoffLat,
            dropoff_lng: dropoffLng,
            customer_phone: customerPhone,
            distance_km: distanceKm,
            delivery_fee: fee,
            agent_payout: agentPayout,
            stage: "finding_agents",
            otp_code: otpCode,
          })
          .select("*")
          .single();

        if (!error && data) {
          return NextResponse.json({
            delivery: {
              ...data,
              customer_phone_masked: maskPhone(data.customer_phone),
              customer_phone: undefined,
            },
            source: "supabase",
          });
        }
      }
    }

    return NextResponse.json({
      delivery: {
        distance_km: distanceKm,
        delivery_fee: fee,
        agent_payout: agentPayout,
        customer_phone_masked: maskPhone(customerPhone),
        otp_code: otpCode,
        stage: "finding_agents",
      },
      source: "local",
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid delivery request payload" },
      { status: 400 }
    );
  }
}
