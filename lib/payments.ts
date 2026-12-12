import { DEMO_PROFILES } from "@/lib/demo-data";
import { emitEcosystemUpdate, pushNotification } from "@/lib/ecosystem";
import type {
  PaymentMethodChoice,
  PaymentPlanChoice,
  PaymentTransaction,
} from "@/types/database";

const PAYMENT_KEY = "nearnest_payment_transactions_v1";

function getInitialTransactions(): PaymentTransaction[] {
  return [
    {
      id: "pay-1",
      receipt_number: "RCPT-RT-849201",
      booking_id: "demo-booking-1",
      customer_id: DEMO_PROFILES.suresh.id,
      customer_name: DEMO_PROFILES.suresh.full_name!,
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      item_title: "Maruti Swift Hatchback Car (Car + Driver)",
      booking_kind: "rental",
      payment_method: "gpay_upi",
      payment_plan: "full",
      total_booking_amount: 4625,
      paid_amount: 4625,
      remaining_balance: 0,
      security_deposit: 2000,
      owner_approved_offline: false,
      gateway_ref: "GPAY-UPI-849201",
      verified_on_server: true,
      status: "paid",
      created_at: "2026-12-01T08:05:00.000Z",
    },
    {
      id: "pay-2",
      receipt_number: "RCPT-RT-912045",
      booking_id: "prop-booking-hall-1",
      customer_id: DEMO_PROFILES.suresh.id,
      customer_name: DEMO_PROFILES.suresh.full_name!,
      owner_id: DEMO_PROFILES.lakshmi.id,
      owner_name: DEMO_PROFILES.lakshmi.full_name!,
      item_title: "Sri Lakshmi AC Convention & Marriage Hall",
      booking_kind: "property_space",
      payment_method: "phonepe_upi",
      payment_plan: "advance",
      total_booking_amount: 80000,
      paid_amount: 24000,
      remaining_balance: 56000,
      security_deposit: 15000,
      owner_approved_offline: true,
      gateway_ref: "PHONEPE-UPI-912045",
      verified_on_server: true,
      status: "partial_advance",
      created_at: "2026-12-10T11:30:00.000Z",
    },
  ];
}

export function getPaymentTransactions(): PaymentTransaction[] {
  if (typeof window === "undefined") return getInitialTransactions();
  try {
    const raw = localStorage.getItem(PAYMENT_KEY);
    if (raw) return JSON.parse(raw) as PaymentTransaction[];
    const init = getInitialTransactions();
    localStorage.setItem(PAYMENT_KEY, JSON.stringify(init));
    return init;
  } catch {
    return getInitialTransactions();
  }
}

export function recordPaymentTransaction(params: {
  bookingId: string;
  customerId: string;
  customerName: string;
  ownerId: string;
  ownerName: string;
  itemTitle: string;
  bookingKind: "rental" | "property_space";
  paymentMethod: PaymentMethodChoice;
  paymentPlan: PaymentPlanChoice;
  totalBookingAmount: number;
  paidAmount: number;
  remainingBalance: number;
  securityDeposit: number;
  ownerApprovedOffline: boolean;
  gatewayRef: string;
  receiptNumber: string;
}): PaymentTransaction {
  const status: PaymentTransaction["status"] =
    params.paymentMethod === "cash_cod" && params.paidAmount === 0
      ? "cash_due"
      : params.remainingBalance > 0
      ? "partial_advance"
      : "paid";

  const txn: PaymentTransaction = {
    id: `pay-${Date.now()}`,
    receipt_number: params.receiptNumber,
    booking_id: params.bookingId,
    customer_id: params.customerId,
    customer_name: params.customerName,
    owner_id: params.ownerId,
    owner_name: params.ownerName,
    item_title: params.itemTitle,
    booking_kind: params.bookingKind,
    payment_method: params.paymentMethod,
    payment_plan: params.paymentPlan,
    total_booking_amount: params.totalBookingAmount,
    paid_amount: params.paidAmount,
    remaining_balance: params.remainingBalance,
    security_deposit: params.securityDeposit,
    owner_approved_offline: params.ownerApprovedOffline,
    gateway_ref: params.gatewayRef,
    verified_on_server: true,
    status,
    created_at: new Date().toISOString(),
  };

  const current = getPaymentTransactions();
  if (typeof window !== "undefined") {
    localStorage.setItem(PAYMENT_KEY, JSON.stringify([txn, ...current]));
    emitEcosystemUpdate();
  }

  pushNotification({
    user_id: params.customerId,
    role_target: "customer",
    title: `Payment Receipt ${params.receiptNumber}`,
    message:
      status === "cash_due"
        ? `Cash payment of ₹${params.totalBookingAmount.toLocaleString("en-IN")} scheduled on delivery/handover.`
        : `Paid ₹${params.paidAmount.toLocaleString("en-IN")}${
            params.remainingBalance > 0
              ? ` (Balance ₹${params.remainingBalance.toLocaleString("en-IN")})`
              : ""
          }.`,
    link: "/bookings",
  });

  return txn;
}

export function settleRemainingBalance(transactionId: string, gatewayRef: string) {
  const all = getPaymentTransactions();
  const updated = all.map((t) =>
    t.id === transactionId
      ? {
          ...t,
          paid_amount: t.total_booking_amount,
          remaining_balance: 0,
          status: "paid" as const,
          gateway_ref: gatewayRef,
        }
      : t
  );
  if (typeof window !== "undefined") {
    localStorage.setItem(PAYMENT_KEY, JSON.stringify(updated));
    emitEcosystemUpdate();
  }
}

export function formatPaymentMethodLabel(method: PaymentMethodChoice): string {
  switch (method) {
    case "gpay_upi":
      return "Google Pay / UPI";
    case "phonepe_upi":
      return "PhonePe / UPI";
    case "razorpay_card":
      return "Card / NetBanking";
    case "cash_cod":
      return "Cash / Pay on Delivery";
  }
}
