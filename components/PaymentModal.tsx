"use client";

import { useState } from "react";
import {
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRs } from "@/lib/format";

interface PaymentModalProps {
  open: boolean;
  amount: number;
  depositTotal: number;
  razorpayKeyId?: string | null;
  customerName?: string;
  customerEmail?: string;
  onClose: () => void;
  onConfirmPayment: (paymentRef: string) => Promise<void>;
}

type PaymentMethod = "upi" | "card" | "wallet";

export function PaymentModal({
  open,
  amount,
  depositTotal,
  razorpayKeyId,
  customerName,
  customerEmail,
  onClose,
  onConfirmPayment,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  if (!open) return null;

  const handlePay = async () => {
    setProcessing(true);

    // If Razorpay script & test key are configured, invoke Razorpay checkout
    if (razorpayKeyId && typeof window !== "undefined") {
      try {
        const res = await fetch("/api/checkout/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount }),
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
            amount: Math.round(amount * 100),
            currency: "INR",
            name: "EarnIt",
            description: "Local rental & skill booking (Trust Shield)",
            order_id: orderData.orderId,
            prefill: {
              name: customerName || "EarnIt Neighbor",
              email: customerEmail || "",
            },
            theme: { color: "#0F9D58" },
            handler: async (response: { razorpay_payment_id: string }) => {
              await onConfirmPayment(
                response.razorpay_payment_id || `rzp_${Date.now()}`
              );
              setSucceeded(true);
              setProcessing(false);
            },
            modal: {
              ondismiss: () => setProcessing(false),
            },
          });
          rzp.open();
          return;
        }
      } catch {
        // Fall through cleanly to realistic simulation
      }
    }

    // Realistic payment simulation
    await new Promise((r) => setTimeout(r, 950));
    try {
      await onConfirmPayment(`SIM-${method.toUpperCase()}-${Date.now()}`);
      setSucceeded(true);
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
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl animate-fade-up">
        {succeeded ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#E8F7EF]">
              <svg viewBox="0 0 52 52" className="h-12 w-12" fill="none">
                <circle
                  cx="26"
                  cy="26"
                  r="23"
                  stroke="#0F9D58"
                  strokeWidth="3"
                  fill="#0F9D58"
                  fillOpacity="0.12"
                />
                <path
                  d="M15 27l7 7 15-16"
                  stroke="#0F9D58"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-check-draw"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-[#1F2937]">
              Booking Confirmed!
            </h3>
            <p className="mt-1.5 text-sm text-[#6B7280]">
              Paid {formatRs(amount)}.{" "}
              {depositTotal > 0
                ? `${formatRs(depositTotal)} deposit is held safely by Trust Shield.`
                : "Your booking request has been sent to the owner."}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E8F7EF] px-3.5 py-1.5 text-xs font-semibold text-[#0B8047]">
              <ShieldCheck className="h-4 w-4" />
              Trust Shield Active · Deposit Held Safely
            </div>
            <Button
              size="lg"
              className="mt-6 w-full"
              onClick={onClose}
            >
              View My Bookings
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h2
                  id="payment-modal-title"
                  className="text-lg font-bold text-[#1F2937]"
                >
                  EarnIt Safe Checkout
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {razorpayKeyId
                    ? "Razorpay Test Mode"
                    : "Trust Shield Escrow · Instant Confirmation"}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={processing}
                aria-label="Close payment modal"
                className="rounded-xl p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl bg-[#FAFAF7] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#6B7280]">Total payable</span>
                <span className="text-2xl font-bold text-[#0F9D58]">
                  {formatRs(amount)}
                </span>
              </div>
              {depositTotal > 0 && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#0B8047]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Includes {formatRs(depositTotal)} refundable Trust Shield deposit
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                Select Payment Method
              </p>
              {(
                [
                  {
                    id: "upi",
                    label: "UPI (PhonePe, GPay, Paytm)",
                    sub: "Instant & zero fee",
                    icon: Smartphone,
                  },
                  {
                    id: "card",
                    label: "Debit / Credit Card",
                    sub: "Visa, Mastercard, RuPay",
                    icon: CreditCard,
                  },
                  {
                    id: "wallet",
                    label: "Wallets & NetBanking",
                    sub: "SBI, HDFC, ICICI & more",
                    icon: Wallet,
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#0F9D58] bg-[#E8F7EF]/50"
                        : "border-gray-200 bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        active
                          ? "bg-[#0F9D58] text-white"
                          : "bg-gray-100 text-[#6B7280]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#1F2937]">
                        {opt.label}
                      </p>
                      <p className="text-xs text-[#6B7280]">{opt.sub}</p>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#0F9D58]" />}
                  </button>
                );
              })}
            </div>

            <Button
              size="lg"
              className="mt-5 w-full"
              onClick={handlePay}
              disabled={processing}
            >
              <Lock className="h-4 w-4" />
              {processing ? "Processing safely..." : `Pay Now ${formatRs(amount)}`}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
