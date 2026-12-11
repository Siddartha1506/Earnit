"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck,
  Calendar,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";
import { CartItemCard } from "@/components/CartItemCard";
import { EmptyState } from "@/components/EmptyState";
import { PaymentModal } from "@/components/PaymentModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/useToast";
import { formatRs, getTodayISO } from "@/lib/format";

export default function CartPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const {
    items,
    startDate,
    endDate,
    days,
    setStartDate,
    setEndDate,
    removeItem,
    updateOption,
    clearCart,
    groupedByOwner,
    rentalTotal,
    depositTotal,
    platformFee,
    grandTotal,
  } = useCart();
  const { showToast } = useToast();

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [razorpayKeyId, setRazorpayKeyId] = useState<string | null>(null);
  const [bookingCreated, setBookingCreated] = useState(false);

  useEffect(() => {
    fetch("/api/checkout/razorpay")
      .then((r) => r.json())
      .then((data) => {
        if (data?.enabled && data?.keyId) setRazorpayKeyId(data.keyId);
      })
      .catch(() => {});
  }, []);

  const handleCheckoutClick = () => {
    if (!user) {
      showToast("Please sign in to complete your booking.", "info");
      router.push("/login");
      return;
    }
    if (items.length === 0) return;
    setPaymentOpen(true);
  };

  const handleConfirmPayment = async () => {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        start_date: startDate,
        end_date: endDate,
        items: items.map((i) => ({
          listing_id: i.listing_id,
          option: i.option,
        })),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Booking failed. Please try again.", "error");
      throw new Error(data.error || "Booking failed");
    }

    clearCart();
    setBookingCreated(true);
    showToast("Booking confirmed! Deposit held safely.", "success");
  };

  if (items.length === 0 && !paymentOpen) {
    return (
      <div className="mx-auto max-w-xl py-8 animate-fade-up">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your EarnIt cart is empty"
          description="Add a car, camera, party speaker, or local skill — even from different owners — and pay once."
          ctaLabel="Explore Koratla"
          ctaHref="/"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-8 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">Your Cart</h1>
          <p className="text-xs text-[#6B7280]">
            {items.length} {items.length === 1 ? "item" : "items"} from{" "}
            {groupedByOwner.length}{" "}
            {groupedByOwner.length === 1 ? "owner" : "different owners"} · One
            safe checkout
          </p>
        </div>

        {groupedByOwner.length > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7E0] px-3 py-1 text-xs font-bold text-[#9A6700]">
            <Users className="h-3.5 w-3.5" />
            Multi-owner cart
          </span>
        )}
      </div>

      {/* Date Range Picker */}
      <Card>
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F2937]">
              <Calendar className="h-4 w-4 text-[#0F9D58]" />
              Booking Dates
            </span>
            <span className="rounded-full bg-[#E8F7EF] px-2.5 py-0.5 text-xs font-bold text-[#0B8047]">
              {days} {days === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cart-start-date"
                className="mb-1 block text-xs font-semibold text-[#6B7280]"
              >
                Start date
              </label>
              <input
                id="cart-start-date"
                type="date"
                min={getTodayISO()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-11 w-full rounded-2xl border border-gray-200 bg-[#FAFAF7] px-3 text-sm font-medium text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#0F9D58]"
              />
            </div>
            <div>
              <label
                htmlFor="cart-end-date"
                className="mb-1 block text-xs font-semibold text-[#6B7280]"
              >
                End date
              </label>
              <input
                id="cart-end-date"
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-11 w-full rounded-2xl border border-gray-200 bg-[#FAFAF7] px-3 text-sm font-medium text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#0F9D58]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items Grouped by Owner */}
      <div className="space-y-4">
        {groupedByOwner.map((group) => (
          <Card key={group.owner_id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F9D58] text-xs font-bold text-white">
                    {group.owner_name[0].toUpperCase()}
                  </span>
                  <span className="text-sm font-bold text-[#1F2937]">
                    Owner: {group.owner_name}
                  </span>
                  {group.owner_verified && (
                    <BadgeCheck className="h-4 w-4 text-[#0F9D58]" />
                  )}
                </div>
                <span className="text-xs font-medium text-[#6B7280]">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "booking" : "bookings"}
                </span>
              </div>

              <div className="space-y-2.5">
                {group.items.map((item) => (
                  <CartItemCard
                    key={item.listing_id}
                    item={item}
                    days={days}
                    onRemove={removeItem}
                    onUpdateOption={updateOption}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Price Summary */}
      <Card className="border-[#0F9D58]/25">
        <CardContent className="space-y-3 p-5">
          <h2 className="text-base font-bold text-[#1F2937]">Price Summary</h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#6B7280]">
              <span>
                Rental ({days} {days === 1 ? "day" : "days"})
              </span>
              <span className="font-semibold text-[#1F2937]">
                {formatRs(rentalTotal)}
              </span>
            </div>

            <div className="flex justify-between text-[#6B7280]">
              <span className="inline-flex items-center gap-1">
                Deposit{" "}
                <span className="rounded-full bg-[#E8F7EF] px-2 py-0.5 text-[11px] font-semibold text-[#0B8047]">
                  Refundable
                </span>
              </span>
              <span className="font-semibold text-[#1F2937]">
                {formatRs(depositTotal)}
              </span>
            </div>

            <div className="flex justify-between text-[#6B7280]">
              <span>Platform fee (5%)</span>
              <span className="font-semibold text-[#1F2937]">
                {formatRs(platformFee)}
              </span>
            </div>

            <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-bold text-[#1F2937]">
              <span>Total</span>
              <span className="text-xl text-[#0F9D58]">
                {formatRs(grandTotal)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-[#E8F7EF]/70 p-3 text-xs font-medium text-[#0B8047]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F9D58]" />
            <span>
              Your {formatRs(depositTotal)} deposit is held safely by EarnIt
              Trust Shield and refunded automatically once the return photo is
              uploaded.
            </span>
          </div>

          <Button
            size="lg"
            className="w-full text-base"
            onClick={handleCheckoutClick}
          >
            Checkout &amp; Pay {formatRs(grandTotal)}
          </Button>

          <div className="text-center">
            <Link
              href="/search"
              className="text-xs font-semibold text-[#0F9D58] hover:underline"
            >
              + Add another item or skill from a neighbor
            </Link>
          </div>
        </CardContent>
      </Card>

      <PaymentModal
        open={paymentOpen}
        amount={grandTotal}
        depositTotal={depositTotal}
        razorpayKeyId={razorpayKeyId}
        customerName={profile?.full_name || undefined}
        customerEmail={user?.email || undefined}
        onClose={() => {
          setPaymentOpen(false);
          if (bookingCreated) {
            router.push("/bookings");
          }
        }}
        onConfirmPayment={handleConfirmPayment}
      />
    </div>
  );
}
