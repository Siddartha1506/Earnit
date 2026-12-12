import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const DEFAULT_CONFIG = {
  base_fee: 35,
  per_km_rate: 12,
  min_fee: 35,
  agent_payout_ratio: 0.85,
};

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ config: DEFAULT_CONFIG, source: "default" });
  }

  const { data, error } = await supabase
    .from("delivery_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ config: DEFAULT_CONFIG, source: "default" });
  }

  return NextResponse.json({
    config: {
      base_fee: Number(data.base_fee),
      per_km_rate: Number(data.per_km_rate),
      min_fee: Number(data.min_fee),
      agent_payout_ratio: Number(data.agent_payout_ratio),
    },
    source: "supabase",
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const base_fee = Number(body.base_fee);
    const per_km_rate = Number(body.per_km_rate);
    const min_fee = Number(body.min_fee);
    const agent_payout_ratio = Number(body.agent_payout_ratio);

    if (
      Number.isNaN(base_fee) ||
      Number.isNaN(per_km_rate) ||
      Number.isNaN(min_fee) ||
      base_fee < 0 ||
      per_km_rate < 0 ||
      agent_payout_ratio <= 0 ||
      agent_payout_ratio > 1
    ) {
      return NextResponse.json(
        { error: "Invalid delivery pricing parameters" },
        { status: 400 }
      );
    }

    const supabase = await getSupabaseServerClient();
    if (supabase) {
      await supabase.from("delivery_settings").upsert(
        {
          id: 1,
          base_fee,
          per_km_rate,
          min_fee,
          agent_payout_ratio,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
    }

    return NextResponse.json({
      config: { base_fee, per_km_rate, min_fee, agent_payout_ratio },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update pricing" },
      { status: 400 }
    );
  }
}
