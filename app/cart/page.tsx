"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
} from "lucide-react";
import { CartItemCard } from "@/components/CartItemCard";
import { EmptyState } from "@/components/EmptyState";
import { PaymentModal, type PaymentCompletionDetails } from "@/components/PaymentModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useLocation } from "@/hooks/useLocation";
import { useToast } from "@/hooks/useToast";
import { KORATLA_COORDS } from "@/lib/constants";
import { createDemoBooking } from "@/lib/demo-data";
import {
  calculateDeliveryCharge,
  createDeliveryRequest,
  getDeliveryPricing,
} from "@/lib/ecosystem";
import { formatRs, getTodayISO, haversineKm } from "@/lib/format";
import { recordPaymentTransaction } from "@/lib/payments";
import type { DeliveryPreference, DeliveryPricingConfig } from "@/types/database";

const DynamicPinPicker = dynamic(
  () => import("@/components/DeliveryPinPicker").then((m) => m.DeliveryPinPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-52 w-full animate-pulse rounded-2xl bg-gray-200" />
    ),
  }
);

export default function CartPage() {
  const router = useRouter();
  const { user, profile, isDemoMode } = useAuth();
  const { lat, lng, requestLocation, loading: locLoading } = useLocation();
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

  // Optional Ikshana Go Delivery Preference (default: self_pickup)
  const [deliveryMode, setDeliveryMode] =
    useState<DeliveryPreference>("self_pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryPhone, setDeliveryPhone] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pinLat, setPinLat] = useState<number>(lat || KORATLA_COORDS.lat);
  const [pinLng, setPinLng] = useState<number>(lng || KORATLA_COORDS.lng);
  const [deliveryConfirmed, setDeliveryConfirmed] = useState(false);
  const [deliveryErrors, setDeliveryErrors] = useState<{
    address?: string;
    phone?: string;
  }>({});
  const [pricingConfig, setPricingConfig] = useState<DeliveryPricingConfig>(() =>
    getDeliveryPricing()
  );

  useEffect(() => {
    fetch("/api/checkout/razorpay")
      .then((r) => r.json())
      .then((data) => {
        if (data?.enabled && data?.keyId) setRazorpayKeyId(data.keyId);
      })
      .catch(() => {});

    fetch("/api/delivery/pricing")
      .then((r) => r.json())
      .then((data) => {
        if (data?.config) setPricingConfig(getDeliveryPricing());
      })
      .catch(() => {});
  }, []);

  const primaryItem = items[0];
  const pickupLat = primaryItem?.lat ?? KORATLA_COORDS.lat;
  const pickupLng = primaryItem?.lng ?? KORATLA_COORDS.lng;

  const estimatedDistanceKm = useMemo(() => {
    return Number(
      Math.max(0.5, haversineKm(pickupLat, pickupLng, pinLat, pinLng)).toFixed(1)
    );
  }, [pickupLat, pickupLng, pinLat, pinLng]);

  const { fee: estimatedDeliveryFee } = useMemo(
    () => calculateDeliveryCharge(estimatedDistanceKm, pricingConfig),
    [estimatedDistanceKm, pricingConfig]
  );

  const finalDeliveryFee =
    deliveryMode === "delivery" ? estimatedDeliveryFee : 0;
  const finalPayableTotal = grandTotal + finalDeliveryFee;

  const validateDeliveryFields = (): boolean => {
    const errors: { address?: string; phone?: string } = {};
    if (deliveryAddress.trim().length < 5) {
      errors.address = "Please enter your house/street delivery address.";
    }
    const digits = deliveryPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      errors.phone = "Enter a valid 10-digit mobile number for the agent.";
    }
    setDeliveryErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleConfirmDeliveryRequest = () => {
    if (!validateDeliveryFields()) {
      showToast("Please complete valid delivery address & mobile number.", "error");
      return;
    }
    setDeliveryConfirmed(true);
    showToast(
      `Ikshana Go delivery confirmed (${formatRs(estimatedDeliveryFee)} for ${estimatedDistanceKm} km).`,
      "success"
    );
  };

  const handleUseGpsPin = async () => {
    const res = await requestLocation();
    setPinLat(res.lat);
    setPinLng(res.lng);
    setDeliveryConfirmed(false);
    showToast(
      res.isGps ? "Drop-off pin updated to your GPS location!" : "Using Koratla pin.",
      "info"
    );
  };

  const handleCheckoutClick = () => {
    if (!user) {
      showToast("Please sign in to complete your booking.", "info");
      router.push("/login");
      return;
    }
    if (items.length === 0) return;

    if (deliveryMode === "delivery") {
      if (!validateDeliveryFields()) {
        showToast("Please fill in your delivery address and mobile number.", "error");
        return;
      }
      if (!deliveryConfirmed) {
        showToast('Tap "Confirm Delivery Request" before paying.', "info");
        return;
      }
    }

    setPaymentOpen(true);
  };

  const handleConfirmPayment = async (details: PaymentCompletionDetails) => {
    const hasDemoItems = items.some((i) => i.listing_id.startsWith("demo-"));
    let createdBookingId = "";

    if (isDemoMode || hasDemoItems) {
      const created = createDemoBooking({
        customer: profile || {
          id: user?.id || "demo-user-suresh",
          full_name: "Suresh Reddy",
          phone: null,
          area: "Gandhi Nagar, Koratla",
          lat: 18.8154,
          lng: 78.7142,
          is_verified: true,
          created_at: new Date().toISOString(),
        },
        startDate,
        endDate,
        days,
        items: items.map((i) => ({
          listing_id: i.listing_id,
          option: i.option,
        })),
      });
      createdBookingId = created.id;
    } else {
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
      createdBookingId = data.booking.id;
    }

    if (primaryItem) {
      recordPaymentTransaction({
        bookingId: createdBookingId,
        customerId: user?.id || "demo-user-suresh",
        customerName: profile?.full_name || "Customer",
        ownerId: primaryItem.owner_id,
        ownerName: primaryItem.owner_name,
        itemTitle: items.map((i) => i.title).join(", "),
        bookingKind: "rental",
        paymentMethod: details.paymentMethod,
        paymentPlan: details.paymentPlan,
        totalBookingAmount: finalPayableTotal,
        paidAmount: details.paidAmount,
        remainingBalance: details.remainingBalance,
        securityDeposit: depositTotal,
        ownerApprovedOffline: details.ownerApprovedOffline,
        gatewayRef: details.gatewayRef,
        receiptNumber: details.receiptNumber,
      });
    }

    // If customer opted into Ikshana Go delivery, dispatch delivery request
    if (deliveryMode === "delivery" && primaryItem) {
      await fetch("/api/delivery/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: createdBookingId,
          owner_id: primaryItem.owner_id,
          item_summary: items.map((i) => i.title).join(", "),
          pickup_area: primaryItem.area || "Koratla",
          pickup_lat: pickupLat,
          pickup_lng: pickupLng,
          dropoff_address: deliveryAddress.trim(),
          dropoff_landmark: landmark.trim(),
          dropoff_lat: pinLat,
          dropoff_lng: pinLng,
          customer_phone: deliveryPhone.trim(),
        }),
      }).catch(() => null);

      createDeliveryRequest({
        bookingId: createdBookingId,
        customerId: user?.id || "demo-user-suresh",
        customerName: profile?.full_name || "Customer",
        ownerId: primaryItem.owner_id,
        ownerName: primaryItem.owner_name,
        itemSummary: items.map((i) => i.title).join(", "),
        pickupArea: primaryItem.area || "Koratla",
        pickupLat,
        pickupLng,
        dropoffAddress: deliveryAddress.trim(),
        dropoffLandmark: landmark.trim(),
        dropoffLat: pinLat,
        dropoffLng: pinLng,
        customerPhone: deliveryPhone.trim(),
      });
    }

    clearCart();
    setBookingCreated(true);
    showToast(
      deliveryMode === "delivery"
        ? "Booking confirmed & Ikshana Go agent requested!"
        : "Booking confirmed! Deposit held safely.",
      "success"
    );
  };

  if (items.length === 0 && !paymentOpen) {
    return (
      <div className="mx-auto max-w-xl py-8 animate-fade-up">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your Rent tree cart is empty"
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
          <h1 className="text-2xl font-bold text-[#2B2B2B]">Your Cart</h1>
          <p className="text-xs text-[#5C5558]">
            {items.length} {items.length === 1 ? "item" : "items"} from{" "}
            {groupedByOwner.length}{" "}
            {groupedByOwner.length === 1 ? "owner" : "different owners"} · One
            safe checkout
          </p>
        </div>

        {groupedByOwner.length > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE6EE] px-3 py-1 text-xs font-bold text-[#8B1E3F]">
            <Users className="h-3.5 w-3.5" />
            Multi-owner cart
          </span>
        )}
      </div>

      {/* Date Range Picker */}
      <Card>
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2B2B2B]">
              <Calendar className="h-4 w-4 text-[#8B1E3F]" />
              Booking Dates
            </span>
            <span className="rounded-full bg-[#FFE6EE] px-2.5 py-0.5 text-xs font-bold text-[#8B1E3F]">
              {days} {days === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cart-start-date"
                className="mb-1 block text-xs font-semibold text-[#5C5558]"
              >
                Start date
              </label>
              <input
                id="cart-start-date"
                type="date"
                min={getTodayISO()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-[#FFF8FA] px-3 text-sm font-medium text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
              />
            </div>
            <div>
              <label
                htmlFor="cart-end-date"
                className="mb-1 block text-xs font-semibold text-[#5C5558]"
              >
                End date
              </label>
              <input
                id="cart-end-date"
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-[#FFF8FA] px-3 text-sm font-medium text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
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
              <div className="flex items-center justify-between border-b border-[#FFE6EE] pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B1E3F] text-xs font-bold text-white">
                    {group.owner_name[0].toUpperCase()}
                  </span>
                  <span className="text-sm font-bold text-[#2B2B2B]">
                    Owner: {group.owner_name}
                  </span>
                  {group.owner_verified && (
                    <BadgeCheck className="h-4 w-4 text-[#8B1E3F]" />
                  )}
                </div>
                <span className="text-xs font-medium text-[#5C5558]">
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

      {/* Optional Ikshana Go Delivery Preference */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="text-base font-bold text-[#2B2B2B]">
              How would you like to receive your item?
            </h2>
            <p className="text-xs text-[#5C5558]">
              Delivery is completely optional — pick up yourself or book an
              Ikshana Go agent.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setDeliveryMode("self_pickup");
                setDeliveryConfirmed(false);
                setDeliveryErrors({});
              }}
              className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors cursor-pointer ${
                deliveryMode === "self_pickup"
                  ? "border-[#8B1E3F] bg-[#FFE6EE]/60"
                  : "border-[#F48FB1]/40 bg-white hover:border-gray-300"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  deliveryMode === "self_pickup"
                    ? "bg-[#8B1E3F] text-white"
                    : "bg-gray-100 text-[#5C5558]"
                }`}
              >
                <Package className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#2B2B2B]">Self Pickup</p>
                <p className="text-xs text-[#5C5558]">
                  Collect directly from the owner · Free
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDeliveryMode("delivery")}
              className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors cursor-pointer ${
                deliveryMode === "delivery"
                  ? "border-[#8B1E3F] bg-[#FFE6EE]/60"
                  : "border-[#F48FB1]/40 bg-white hover:border-gray-300"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  deliveryMode === "delivery"
                    ? "bg-[#F48FB1] text-[#2B2B2B]"
                    : "bg-gray-100 text-[#5C5558]"
                }`}
              >
                <Truck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#2B2B2B]">
                  Request a Delivery Agent
                </p>
                <p className="text-xs text-[#5C5558]">
                  Ikshana Go · From {formatRs(pricingConfig.min_fee)}
                </p>
              </div>
            </button>
          </div>

          {/* Delivery form shown ONLY when Request a Delivery Agent is selected */}
          {deliveryMode === "delivery" && (
            <div className="space-y-3.5 rounded-2xl border border-[#F48FB1]/40 bg-[#FFF8FA] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#8B1E3F]">
                  <Truck className="h-4 w-4 text-[#8B1E3F]" />
                  Ikshana Go Drop-off Details
                </span>
                <span className="rounded-full bg-[#FFE6EE] px-2.5 py-0.5 text-xs font-bold text-[#8B1E3F]">
                  Est. {formatRs(estimatedDeliveryFee)} ({estimatedDistanceKm}{" "}
                  km)
                </span>
              </div>

              <div>
                <label
                  htmlFor="del-address"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Delivery Address *
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#8B1E3F]" />
                  <Input
                    id="del-address"
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      setDeliveryConfirmed(false);
                    }}
                    placeholder="House no., Street, Colony in Koratla"
                    className="pl-10"
                  />
                </div>
                {deliveryErrors.address && (
                  <p className="mt-1 text-xs font-medium text-[#DC2626]">
                    {deliveryErrors.address}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="del-phone"
                    className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                  >
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#8B1E3F]" />
                    <Input
                      id="del-phone"
                      type="tel"
                      value={deliveryPhone}
                      onChange={(e) => {
                        setDeliveryPhone(e.target.value);
                        setDeliveryConfirmed(false);
                      }}
                      placeholder="10-digit mobile number"
                      className="pl-10"
                    />
                  </div>
                  {deliveryErrors.phone && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">
                      {deliveryErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="del-landmark"
                    className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                  >
                    Landmark (optional)
                  </label>
                  <Input
                    id="del-landmark"
                    value={landmark}
                    onChange={(e) => {
                      setLandmark(e.target.value);
                      setDeliveryConfirmed(false);
                    }}
                    placeholder="e.g. Near Bus Stand / Temple"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2B2B2B]">
                    Select Location Pin on Map
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="soft"
                    onClick={handleUseGpsPin}
                    disabled={locLoading}
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    {locLoading ? "Locating..." : "Use My GPS Pin"}
                  </Button>
                </div>

                <DynamicPinPicker
                  pickupLat={pickupLat}
                  pickupLng={pickupLng}
                  pinLat={pinLat}
                  pinLng={pinLng}
                  onSelectPin={(nextLat, nextLng) => {
                    setPinLat(nextLat);
                    setPinLng(nextLng);
                    setDeliveryConfirmed(false);
                  }}
                />
              </div>

              <Button
                type="button"
                variant={deliveryConfirmed ? "soft" : "accent"}
                className="w-full"
                onClick={handleConfirmDeliveryRequest}
              >
                <CheckCircle2 className="h-4 w-4" />
                {deliveryConfirmed
                  ? `Delivery Confirmed (${formatRs(estimatedDeliveryFee)})`
                  : "Confirm Delivery Request"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Summary */}
      <Card className="border-[#8B1E3F]/25">
        <CardContent className="space-y-3 p-5">
          <h2 className="text-base font-bold text-[#2B2B2B]">Price Summary</h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#5C5558]">
              <span>
                Rental ({days} {days === 1 ? "day" : "days"})
              </span>
              <span className="font-semibold text-[#2B2B2B]">
                {formatRs(rentalTotal)}
              </span>
            </div>

            <div className="flex justify-between text-[#5C5558]">
              <span className="inline-flex items-center gap-1">
                Deposit{" "}
                <span className="rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[11px] font-semibold text-[#8B1E3F]">
                  Refundable
                </span>
              </span>
              <span className="font-semibold text-[#2B2B2B]">
                {formatRs(depositTotal)}
              </span>
            </div>

            <div className="flex justify-between text-[#5C5558]">
              <span>Platform fee (5%)</span>
              <span className="font-semibold text-[#2B2B2B]">
                {formatRs(platformFee)}
              </span>
            </div>

            {deliveryMode === "delivery" && (
              <div className="flex justify-between text-[#5C5558]">
                <span>Ikshana Go Delivery ({estimatedDistanceKm} km)</span>
                <span className="font-semibold text-[#2B2B2B]">
                  {formatRs(finalDeliveryFee)}
                </span>
              </div>
            )}

            <div className="flex justify-between border-t border-[#FFE6EE] pt-3 text-base font-bold text-[#2B2B2B]">
              <span>Total</span>
              <span className="text-xl text-[#8B1E3F]">
                {formatRs(finalPayableTotal)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-[#FFE6EE]/70 p-3 text-xs font-medium text-[#8B1E3F]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B1E3F]" />
            <span>
              Your {formatRs(depositTotal)} deposit is held safely by Rent tree
              Trust Shield and refunded automatically once the return photo is
              uploaded.
            </span>
          </div>

          <Button
            size="lg"
            className="w-full text-base"
            onClick={handleCheckoutClick}
          >
            Checkout &amp; Pay {formatRs(finalPayableTotal)}
          </Button>

          <div className="text-center">
            <Link
              href="/search"
              className="text-xs font-semibold text-[#8B1E3F] hover:underline"
            >
              + Add another item or skill from a neighbor
            </Link>
          </div>
        </CardContent>
      </Card>

      <PaymentModal
        open={paymentOpen}
        amount={finalPayableTotal}
        depositTotal={depositTotal}
        razorpayKeyId={razorpayKeyId}
        allowAdvance={true}
        allowCash={true}
        bookingKind="rental"
        itemTitle={items.map((i) => i.title).join(", ") || "Rent tree Rental"}
        ownerId={primaryItem?.owner_id}
        customerName={profile?.full_name || undefined}
        customerEmail={user?.email || undefined}
        onClose={() => {
          setPaymentOpen(false);
          if (bookingCreated) {
            router.push("/bookings");
          }
        }}
        onConfirmPaymentWithDetails={handleConfirmPayment}
      />
    </div>
  );
}
