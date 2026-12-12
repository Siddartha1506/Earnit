"use client";

import { useState } from "react";
import {
  Banknote,
  Check,
  CreditCard,
  Lock,
  Receipt,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRs } from "@/lib/format";
import { formatPaymentMethodLabel } from "@/lib/payments";
import type { PaymentMethodChoice, PaymentPlanChoice } from "@/types/database";

export interface PaymentCompletionDetails {
  paymentMethod: PaymentMethodChoice;
  paymentPlan: PaymentPlanChoice;
  paidAmount: number;
  remainingBalance: number;
  gatewayRef: string;
  receiptNumber: string;
  ownerApprovedOffline: boolean;
}

interface PaymentModalProps {
  open: boolean;
  amount: number;
  depositTotal: number;
  razorpayKeyId?: string | null;
  customerName?: string;
  customerEmail?: string;
  allowAdvance?: boolean;
  allowCash?: boolean;
  bookingKind?: "rental" | "property_space";
  itemTitle?: string;
  ownerId?: string;
  onClose: () => void;
  onConfirmPayment?: (paymentRef: string) => Promise<void>;
  onConfirmPaymentWithDetails?: (
    details: PaymentCompletionDetails
  ) => Promise<void>;
}

export function PaymentModal({
  open,
  amount,
  depositTotal,
  razorpayKeyId,
  customerName,
  customerEmail,
  allowAdvance = true,
  allowCash = true,
  bookingKind = "rental",
  itemTitle = "Rent tree Booking",
  ownerId,
  onClose,
  onConfirmPayment,
  onConfirmPaymentWithDetails,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethodChoice>("gpay_upi");
  const [plan, setPlan] = useState<PaymentPlanChoice>("full");
  const [ownerApprovedOffline, setOwnerApprovedOffline] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<PaymentCompletionDetails | null>(null);

  if (!open) return null;

  const effectivePlan: PaymentPlanChoice =
    method === "cash_cod" ? "full" : plan;

  const payableNow =
    method === "cash_cod"
      ? 0
      : effectivePlan === "advance"
      ? Math.round(amount * 0.3)
      : amount;

  const remainingBalance =
    method === "cash_cod"
      ? amount
      : Math.max(0, amount - payableNow);

  const finalizeServerVerification = async (gatewayExtras?: {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  }) => {
    const verifyRes = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        booking_id: `bk-${Date.now()}`,
        owner_id: ownerId,
        item_title: itemTitle,
        booking_kind: bookingKind,
        payment_method: method,
        payment_plan: effectivePlan,
        total_booking_amount: amount,
        security_deposit: depositTotal,
        owner_approved_offline: ownerApprovedOffline,
        ...gatewayExtras,
      }),
    });

    const verified = await verifyRes.json();
    if (!verifyRes.ok) {
      throw new Error(verified.error || "Payment verification failed");
    }

    const details: PaymentCompletionDetails = {
      paymentMethod: method,
      paymentPlan: effectivePlan,
      paidAmount: verified.paid_amount,
      remainingBalance: verified.remaining_balance,
      gatewayRef: verified.gateway_ref,
      receiptNumber: verified.receipt_number,
      ownerApprovedOffline,
    };

    if (onConfirmPaymentWithDetails) {
      await onConfirmPaymentWithDetails(details);
    } else if (onConfirmPayment) {
      await onConfirmPayment(details.gatewayRef);
    }

    setReceipt(details);
  };

  const handlePay = async () => {
    setProcessing(true);

    if (method === "razorpay_card" && razorpayKeyId && typeof window !== "undefined") {
      try {
        const res = await fetch("/api/checkout/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: payableNow }),
        });
        const orderData = await res.json();

        const loaded = await new Promise<boolean>((resolve) => {
          if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
            resolve(true);
            return;
          }
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        });

        const RazorpayCtor = (
          window as unknown as {
            Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
          }
        ).Razorpay;

        if (loaded && RazorpayCtor && orderData.orderId) {
          const rzp = new RazorpayCtor({
            key: razorpayKeyId,
            amount: Math.round(payableNow * 100),
            currency: "INR",
            name: "Rent tree",
            description: itemTitle,
            order_id: orderData.orderId,
            prefill: {
              name: customerName || "Rent tree Neighbor",
              email: customerEmail || "",
            },
            theme: { color: "#8B1E3F" },
            handler: async (response: {
              razorpay_payment_id: string;
              razorpay_order_id?: string;
              razorpay_signature?: string;
            }) => {
              try {
                await finalizeServerVerification(response);
              } finally {
                setProcessing(false);
              }
            },
            modal: {
              ondismiss: () => setProcessing(false),
            },
          });
          rzp.open();
          return;
        }
      } catch {
        // Fall through cleanly to verified server flow
      }
    }

    await new Promise((r) => setTimeout(r, 650));
    try {
      await finalizeServerVerification();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl animate-fade-up">
        {receipt ? (
          <div className="flex flex-col items-center py-4 text-center">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFE6EE]">
              <svg viewBox="0 0 52 52" className="h-10 w-10" fill="none">
                <circle
                  cx="26"
                  cy="26"
                  r="23"
                  stroke="#8B1E3F"
                  strokeWidth="3"
                  fill="#8B1E3F"
                  fillOpacity="0.12"
                />
                <path
                  d="M15 27l7 7 15-16"
                  stroke="#8B1E3F"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-check-draw"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-[#2B2B2B]">
              Booking &amp; Payment Verified!
            </h3>

            {/* Official Payment Receipt Box */}
            <div className="mt-4 w-full space-y-2 rounded-2xl border border-[#F48FB1]/45 bg-[#FFF8FA] p-4 text-left text-xs">
              <div className="flex items-center justify-between border-b border-[#FFE6EE] pb-2">
                <span className="inline-flex items-center gap-1 font-bold text-[#8B1E3F]">
                  <Receipt className="h-4 w-4" />
                  Receipt {receipt.receiptNumber}
                </span>
                <span className="rounded-full bg-[#8B1E3F] px-2 py-0.5 text-[10px] font-bold text-white">
                  Server Verified
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C5558]">Method</span>
                <span className="font-semibold text-[#2B2B2B]">
                  {formatPaymentMethodLabel(receipt.paymentMethod)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C5558]">Paid Now</span>
                <span className="font-bold text-[#8B1E3F]">
                  {formatRs(receipt.paidAmount)}
                </span>
              </div>
              {receipt.remainingBalance > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#5C5558]">Remaining Balance</span>
                  <span className="font-bold text-[#2B2B2B]">
                    {formatRs(receipt.remainingBalance)}
                  </span>
                </div>
              )}
              {depositTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#5C5558]">Refundable Deposit</span>
                  <span className="font-semibold text-[#2B2B2B]">
                    {formatRs(depositTotal)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-[11px] text-[#5C5558]">
                <span>Gateway Ref</span>
                <span className="font-mono">{receipt.gatewayRef}</span>
              </div>
            </div>

            <Button
              size="lg"
              className="mt-5 w-full"
              onClick={() => {
                setReceipt(null);
                onClose();
              }}
            >
              Done · View My Bookings
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-[#FFE6EE] pb-3.5">
              <div>
                <h2
                  id="payment-modal-title"
                  className="text-lg font-bold text-[#2B2B2B]"
                >
                  Safe Checkout &amp; Receipts
                </h2>
                <p className="text-xs text-[#5C5558]">
                  {razorpayKeyId
                    ? "Razorpay & UPI Server-Verified"
                    : "UPI · Advance Booking · Cash on Delivery"}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={processing}
                aria-label="Close payment modal"
                className="rounded-xl p-1.5 text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Payment Plan Selector: Full vs Advance */}
            {allowAdvance && method !== "cash_cod" && (
              <div className="mt-4 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5C5558]">
                  Payment Plan
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPlan("full")}
                    className={`rounded-2xl border p-3 text-left text-xs cursor-pointer ${
                      plan === "full"
                        ? "border-[#8B1E3F] bg-[#FFE6EE]/60 text-[#8B1E3F]"
                        : "border-[#F48FB1]/35 bg-white text-[#2B2B2B]"
                    }`}
                  >
                    <p className="font-bold">Full Payment</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      Pay {formatRs(amount)} now
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlan("advance")}
                    className={`rounded-2xl border p-3 text-left text-xs cursor-pointer ${
                      plan === "advance"
                        ? "border-[#8B1E3F] bg-[#FFE6EE]/60 text-[#8B1E3F]"
                        : "border-[#F48FB1]/35 bg-white text-[#2B2B2B]"
                    }`}
                  >
                    <p className="font-bold">30% Advance Booking</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      Pay {formatRs(Math.round(amount * 0.3))} now
                    </p>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 rounded-2xl border border-[#F48FB1]/35 bg-[#FFF8FA] p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#5C5558]">
                  {method === "cash_cod"
                    ? "Cash due at handover"
                    : effectivePlan === "advance"
                    ? "Advance payable now"
                    : "Total payable now"}
                </span>
                <span className="text-2xl font-bold text-[#8B1E3F]">
                  {formatRs(payableNow)}
                </span>
              </div>
              {remainingBalance > 0 && (
                <p className="mt-1 text-xs font-medium text-[#5C5558]">
                  Remaining balance: <strong>{formatRs(remainingBalance)}</strong>{" "}
                  (settle anytime in Bookings)
                </p>
              )}
              {depositTotal > 0 && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#8B1E3F]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Includes {formatRs(depositTotal)} refundable security deposit
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5C5558]">
                Select Payment Method
              </p>
              {[
                {
                  id: "gpay_upi" as const,
                  label: "Google Pay / UPI",
                  sub: "Instant UPI intent & verified receipt",
                  icon: Smartphone,
                },
                {
                  id: "phonepe_upi" as const,
                  label: "PhonePe / UPI",
                  sub: "Fast UPI transfer & zero convenience fee",
                  icon: Smartphone,
                },
                {
                  id: "razorpay_card" as const,
                  label: "Card / NetBanking (Razorpay)",
                  sub: "Visa, Mastercard, RuPay & Banks",
                  icon: CreditCard,
                },
                ...(allowCash
                  ? [
                      {
                        id: "cash_cod" as const,
                        label:
                          bookingKind === "property_space"
                            ? "Cash / Owner-Approved Offline Arrangement"
                            : "Cash on Delivery / Handover",
                        sub:
                          bookingKind === "property_space"
                            ? "Pay directly with owner approval"
                            : "Pay cash when item or agent arrives",
                        icon: Banknote,
                      },
                    ]
                  : []),
              ].map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#8B1E3F] bg-[#FFE6EE]/55"
                        : "border-[#F48FB1]/35 bg-white hover:bg-[#FFF8FA]"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        active
                          ? "bg-[#8B1E3F] text-white"
                          : "bg-[#FFE6EE] text-[#8B1E3F]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#2B2B2B]">
                        {opt.label}
                      </p>
                      <p className="text-xs text-[#5C5558]">{opt.sub}</p>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#8B1E3F]" />}
                  </button>
                );
              })}
            </div>

            {bookingKind === "property_space" &&
              (effectivePlan === "advance" || method === "cash_cod") && (
                <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-xl bg-[#FFE6EE]/50 px-3 py-2 text-xs font-medium text-[#8B1E3F]">
                  <input
                    type="checkbox"
                    checked={ownerApprovedOffline}
                    onChange={(e) => setOwnerApprovedOffline(e.target.checked)}
                    className="accent-[#8B1E3F]"
                  />
                  Owner approved advance / offline balance arrangement
                </label>
              )}

            <Button
              size="lg"
              className="mt-4 w-full"
              onClick={handlePay}
              disabled={processing}
            >
              <Lock className="h-4 w-4" />
              {processing
                ? "Verifying transaction..."
                : method === "cash_cod"
                ? `Confirm Cash Booking (${formatRs(amount)})`
                : `Pay ${formatRs(payableNow)} Safely`}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
