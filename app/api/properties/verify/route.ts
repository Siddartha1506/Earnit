import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const propertyId = String(body.property_id || "");
    const documents = Array.isArray(body.documents) ? body.documents : [];

    if (!propertyId || documents.length === 0) {
      return NextResponse.json(
        { error: "Property ID and at least one verification document are required" },
        { status: 400 }
      );
    }

    // Documents remain private to owner & admin; status starts as 'pending'
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from("property_verifications")
          .insert({
            property_id: propertyId,
            owner_id: user.id,
            documents,
            status: "pending",
          })
          .select("id, property_id, status, submitted_at")
          .single();

        if (!error && data) {
          await supabase
            .from("properties_spaces")
            .update({ verification_status: "pending" })
            .eq("id", propertyId);
          return NextResponse.json({ submission: data, source: "supabase" });
        }
      }
    }

    return NextResponse.json({
      submission: {
        property_id: propertyId,
        status: "pending",
      },
      source: "local",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to submit property documents" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const submissionId = String(body.submission_id || "");
    const propertyId = String(body.property_id || "");
    const decision = String(body.decision || "");
    const adminNote = String(body.admin_note || "");

    if (
      !["approved", "rejected", "more_docs_requested"].includes(decision)
    ) {
      return NextResponse.json(
        { error: "Invalid verification decision" },
        { status: 400 }
      );
    }

    const supabase = await getSupabaseServerClient();
    if (supabase && submissionId && propertyId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await supabase
          .from("property_verifications")
          .update({
            status: decision,
            admin_note: adminNote || null,
            reviewed_at: new Date().toISOString(),
          })
          .eq("id", submissionId);

        await supabase
          .from("properties_spaces")
          .update({ verification_status: decision })
          .eq("id", propertyId);
      }
    }

    return NextResponse.json({ status: decision });
  } catch {
    return NextResponse.json(
      { error: "Could not review verification submission" },
      { status: 400 }
    );
  }
}
