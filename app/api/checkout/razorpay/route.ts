import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null;
  const keySecret = process.env.RAZORPAY_KEY_SECRET || null;
  return NextResponse.json({
    enabled: Boolean(keyId && keySecret),
    keyId: keyId && keySecret ? keyId : null,
  });
}

export async function POST(request: NextRequest) {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  try {
    const body = await request.json();
    const amountInRupees = Number(body.amount || 0);
    if (amountInRupees <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    if (!keyId || !keySecret) {
      return NextResponse.json({
        mode: "simulation",
        orderId: `sim_order_${Date.now()}`,
        amount: Math.round(amountInRupees * 100),
        currency: "INR",
      });
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(amountInRupees * 100),
        currency: "INR",
        receipt: `earnit_${Date.now()}`,
      }),
    });

    if (!rzpRes.ok) {
      return NextResponse.json({
        mode: "simulation",
        orderId: null,
      });
    }

    const order = await rzpRes.json();
    return NextResponse.json({
      mode: "razorpay_test",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch {
    return NextResponse.json({ mode: "simulation", orderId: null });
  }
}
