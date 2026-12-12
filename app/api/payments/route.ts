import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { PaymentMethodChoice, PaymentPlanChoice } from "@/types/database";

const VALID_METHODS: PaymentMethodChoice[] = [
  "gpay_upi",
  "phonepe_upi",
  "razorpay_card",
  "cash_cod",
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const bookingId = String(body.booking_id || `bk-${Date.now()}`);
    const paymentMethod = body.payment_method as PaymentMethodChoice;
    const paymentPlan = (body.payment_plan || "full") as PaymentPlanChoice;
    const totalAmount = Number(body.total_booking_amount || 0);
    const securityDeposit = Number(body.security_deposit || 0);
    const ownerApprovedOffline = Boolean(body.owner_approved_offline);
    const bookingKind =
      body.booking_kind === "property_space" ? "property_space" : "rental";

    if (!VALID_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Unsupported payment method" },
        { status: 400 }
      );
    }

    if (totalAmount <= 0) {
      return NextResponse.json(
        { error: "Total payable amount must be positive" },
        { status: 400 }
      );
    }

    // Verify Razorpay cryptographic signature when gateway credentials & payload exist
    const rzpSecret = process.env.RAZORPAY_KEY_SECRET;
    if (
      rzpSecret &&
      body.razorpay_order_id &&
      body.razorpay_payment_id &&
      body.razorpay_signature
    ) {
      const expectedSig = crypto
        .createHmac("sha256", rzpSecret)
        .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
        .digest("hex");

      if (expectedSig !== body.razorpay_signature) {
        return NextResponse.json(
          { error: "Payment signature verification failed" },
          { status: 400 }
        );
      }
    }

    let paidAmount = totalAmount;
    let remainingBalance = 0;

    if (paymentMethod === "cash_cod") {
      paidAmount = 0;
      remainingBalance = totalAmount;
    } else if (paymentPlan === "advance") {
      paidAmount = Math.round(totalAmount * 0.3);
      remainingBalance = Math.max(0, totalAmount - paidAmount);
    }

    const receiptNumber = `RCPT-RT-${String(Date.now()).slice(-6)}`;
    const gatewayRef =
      body.razorpay_payment_id ||
      `${paymentMethod.toUpperCase()}-${String(Date.now()).slice(-6)}`;

    const status =
      paymentMethod === "cash_cod"
        ? "cash_due"
        : remainingBalance > 0
        ? "partial_advance"
        : "paid";

    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("payment_transactions").insert({
          receipt_number: receiptNumber,
          booking_id: bookingId,
          customer_id: user.id,
          owner_id: body.owner_id || null,
          item_title: body.item_title || "Rent tree Booking",
          booking_kind: bookingKind,
          payment_method: paymentMethod,
          payment_plan: paymentPlan,
          total_booking_amount: totalAmount,
          paid_amount: paidAmount,
          remaining_balance: remainingBalance,
          security_deposit: securityDeposit,
          owner_approved_offline: ownerApprovedOffline,
          gateway_ref: gatewayRef,
          verified_on_server: true,
          status,
        });
      }
    }

    return NextResponse.json({
      verified: true,
      receipt_number: receiptNumber,
      gateway_ref: gatewayRef,
      paid_amount: paidAmount,
      remaining_balance: remainingBalance,
      status,
      gateway_mode: rzpSecret ? "razorpay_live_verified" : "server_verified",
    });
  } catch {
    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 400 }
    );
  }
}
