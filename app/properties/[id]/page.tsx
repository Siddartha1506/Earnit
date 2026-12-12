"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  FileCheck2,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PaymentModal } from "@/components/PaymentModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { formatRs, getTomorrowISO } from "@/lib/format";
import { recordPaymentTransaction } from "@/lib/payments";
import {
  getPropertyById,
  getVerificationSubmissions,
  submitPropertyVerification,
} from "@/lib/properties-data";
import type {
  PaymentMethodChoice,
  PaymentPlanChoice,
  PropertyDocType,
  PropertyDocumentItem,
  PropertyListing,
  PropertyVerificationSubmission,
} from "@/types/database";

const DOC_TYPES: Array<{ type: PropertyDocType; label: string }> = [
  { type: "ownership_doc", label: "Ownership Document / Title" },
  { type: "sale_deed", label: "Registered Sale Deed" },
  { type: "encumbrance_certificate", label: "Encumbrance Certificate (EC)" },
  { type: "land_record", label: "Land Record / Pattadar Passbook" },
  { type: "property_tax_receipt", label: "Property Tax Receipt" },
];

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [property, setProperty] = useState<PropertyListing | null>(null);
  const [submission, setSubmission] =
    useState<PropertyVerificationSubmission | null>(null);
  const [bookingDate, setBookingDate] = useState(getTomorrowISO);
  const [paymentOpen, setPaymentOpen] = useState(false);

  // Document verification upload state (owner only)
  const [selectedDocType, setSelectedDocType] =
    useState<PropertyDocType>("ownership_doc");
  const [docRefNumber, setDocRefNumber] = useState("");
  const [docFileName, setDocFileName] = useState("");
  const [stagedDocs, setStagedDocs] = useState<PropertyDocumentItem[]>([]);
  const [submittingDocs, setSubmittingDocs] = useState(false);

  const reload = () => {
    const id = params?.id;
    if (!id) return;
    const found = getPropertyById(id) || null;
    setProperty(found);
    const sub =
      getVerificationSubmissions().find((s) => s.property_id === id) || null;
    setSubmission(sub);
  };

  useEffect(() => {
    const t = setTimeout(reload, 0);
    window.addEventListener("earnit-ecosystem-updated", reload);
    return () => {
      clearTimeout(t);
      window.removeEventListener("earnit-ecosystem-updated", reload);
    };
  }, [params?.id]);

  if (!property) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          title="Property or space not found"
          description="Return to Properties & Spaces to browse all 7 categories."
          ctaLabel="Browse Properties & Spaces"
          ctaHref="/properties"
        />
      </div>
    );
  }

  const isVerified = property.verification_status === "approved";
  const isOwner = Boolean(user && user.id === property.owner_id);

  const handleStageDoc = () => {
    if (!docFileName.trim() || docRefNumber.trim().length < 4) {
      showToast(
        "Select a document file and enter at least 4 characters of its reference number.",
        "error"
      );
      return;
    }
    const meta = DOC_TYPES.find((d) => d.type === selectedDocType)!;
    const cleanRef = docRefNumber.trim();
    const masked = `DOC-****-${cleanRef.slice(-4).toUpperCase()}`;

    setStagedDocs((prev) => [
      ...prev,
      {
        doc_type: selectedDocType,
        label: meta.label,
        file_name: docFileName,
        reference_masked: masked,
        uploaded_at: new Date().toISOString(),
      },
    ]);
    setDocRefNumber("");
    setDocFileName("");
    showToast(`Added ${meta.label} to verification packet.`, "info");
  };

  const handleSubmitDocs = async () => {
    if (!user || !profile) {
      showToast("Please sign in as the property owner.", "info");
      return;
    }
    if (stagedDocs.length === 0) {
      showToast("Add at least one property document first.", "error");
      return;
    }
    setSubmittingDocs(true);
    try {
      await fetch("/api/properties/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          property_id: property.id,
          documents: stagedDocs,
        }),
      }).catch(() => null);

      submitPropertyVerification({
        propertyId: property.id,
        propertyTitle: property.title,
        ownerId: user.id,
        ownerName: profile.full_name || property.owner_name,
        documents: stagedDocs,
      });

      setStagedDocs([]);
      reload();
      showToast(
        "Documents submitted privately for Admin review! Verified badge appears once approved.",
        "success"
      );
    } finally {
      setSubmittingDocs(false);
    }
  };

  const totalBookingValue =
    property.purpose === "sale"
      ? property.deposit || Math.round(property.price * 0.05)
      : property.price + property.deposit;

  const handleConfirmPropertyPayment = async (details: {
    paymentMethod: PaymentMethodChoice;
    paymentPlan: PaymentPlanChoice;
    paidAmount: number;
    remainingBalance: number;
    gatewayRef: string;
    receiptNumber: string;
    ownerApprovedOffline: boolean;
  }) => {
    recordPaymentTransaction({
      bookingId: `prop-booking-${property.id}-${Date.now()}`,
      customerId: user?.id || "demo-user-suresh",
      customerName: profile?.full_name || "Customer",
      ownerId: property.owner_id,
      ownerName: property.owner_name,
      itemTitle: `${property.title} (${bookingDate})`,
      bookingKind: "property_space",
      paymentMethod: details.paymentMethod,
      paymentPlan: details.paymentPlan,
      totalBookingAmount: totalBookingValue,
      paidAmount: details.paidAmount,
      remainingBalance: details.remainingBalance,
      securityDeposit: property.deposit,
      ownerApprovedOffline: details.ownerApprovedOffline,
      gatewayRef: details.gatewayRef,
      receiptNumber: details.receiptNumber,
    });
    showToast(
      `Booking confirmed! Receipt ${details.receiptNumber} saved in Bookings.`,
      "success"
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10 animate-fade-up">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5C5558] hover:text-[#8B1E3F] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Properties &amp; Spaces
      </button>

      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl bg-[#FFF8FA] shadow-sm">
        <img
          src={property.photo_url}
          alt={property.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-2">
          <Badge variant="solidGreen">For {property.purpose}</Badge>
          <Badge className="bg-white/95 text-[#8B1E3F]">
            {property.subcategory}
          </Badge>
        </div>

        {/* Verified badge strictly gated by admin approval */}
        {isVerified && (
          <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-[#8B1E3F] px-3 py-1 text-xs font-bold text-white shadow">
            <BadgeCheck className="h-4 w-4 text-[#F48FB1]" />
            Admin Verified Property
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            {property.title}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#5C5558]">
            <MapPin className="h-4 w-4 text-[#8B1E3F]" />
            {property.location} · Owner: <strong>{property.owner_name}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-[#F48FB1]/40 bg-white px-4 py-2.5 text-right">
          <p className="text-xl font-bold text-[#8B1E3F]">
            {formatRs(property.price)}
            <span className="text-xs font-normal text-[#5C5558]">
              /{property.price_unit.replace("_", " ")}
            </span>
          </p>
          {property.deposit > 0 && (
            <p className="text-xs text-[#5C5558]">
              Deposit / Token: {formatRs(property.deposit)}
            </p>
          )}
        </div>
      </div>

      {/* Category-Specific Specifications */}
      <Card>
        <CardContent className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold text-[#5C5558]">Size / Area</p>
            <p className="text-sm font-bold text-[#2B2B2B]">{property.size_label}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#5C5558]">Available From</p>
            <p className="text-sm font-bold text-[#2B2B2B]">{property.available_from}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#5C5558]">Verification</p>
            <p className="text-sm font-bold text-[#8B1E3F]">
              {isVerified
                ? "Verified by Admin ✓"
                : property.verification_status.replace(/_/g, " ")}
            </p>
          </div>

          {property.bedrooms && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C5558]">Bedrooms / Furnishing</p>
              <p className="text-sm font-bold text-[#2B2B2B]">
                {property.bedrooms} BHK · {property.furnishing || "Standard"}
              </p>
            </div>
          )}
          {property.guest_capacity && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C5558]">Guest Capacity</p>
              <p className="text-sm font-bold text-[#2B2B2B]">
                Up to {property.guest_capacity} Guests{" "}
                {property.has_pool ? "· Swimming Pool" : ""}
              </p>
            </div>
          )}
          {property.acres && (
            <>
              <div>
                <p className="text-[11px] font-semibold text-[#5C5558]">Soil &amp; Water</p>
                <p className="text-sm font-bold text-[#2B2B2B]">
                  {property.soil_type} · {property.water_availability}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#5C5558]">Utilities &amp; Road</p>
                <p className="text-sm font-bold text-[#2B2B2B]">
                  {property.has_borewell ? "Borewell" : "No borewell"} ·{" "}
                  {property.has_electricity ? "Electricity" : ""} ·{" "}
                  {property.road_access}
                </p>
              </div>
            </>
          )}
          {property.seating_capacity && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C5558]">Venue Facilities</p>
              <p className="text-sm font-bold text-[#2B2B2B]">
                {property.seating_capacity} Seats ·{" "}
                {property.has_ac ? "AC" : "Non-AC"} ·{" "}
                {property.has_parking ? "Parking" : ""}{" "}
                {property.catering_available ? "· Catering" : ""}
              </p>
            </div>
          )}
          {property.classrooms && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C5558]">Campus Specs</p>
              <p className="text-sm font-bold text-[#2B2B2B]">
                {property.classrooms} Classrooms · {property.floors} Floors
              </p>
            </div>
          )}
          {property.sharing_type && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C5558]">Bachelor Sharing</p>
              <p className="text-sm font-bold text-[#2B2B2B]">
                {property.gender_preference} · {property.sharing_type} ·{" "}
                {property.available_beds} Beds Free
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <h2 className="text-sm font-bold text-[#2B2B2B]">Description</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5C5558]">
            {property.description}
          </p>
          {property.roommate_preferences && (
            <p className="mt-2 text-xs text-[#8B1E3F]">
              <strong>Roommate Preferences:</strong>{" "}
              {property.roommate_preferences}
            </p>
          )}
          {property.ownership_info && (
            <p className="mt-2 text-xs text-[#8B1E3F]">
              <strong>Ownership Info:</strong> {property.ownership_info}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Book / Reserve Property or Space */}
      <Card className="border-[#8B1E3F]/30">
        <CardContent className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#2B2B2B]">
                {property.purpose === "sale"
                  ? "Reserve Site Visit / Token Advance"
                  : "Book Property / Space"}
              </h2>
              <p className="text-xs text-[#5C5558]">
                Supports GPay, PhonePe, 30% Advance Booking, and Owner-Approved
                Offline / Cash arrangements.
              </p>
            </div>
            <Input
              type="date"
              aria-label="Booking or visit date"
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              className="w-44"
            />
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              if (!user) {
                showToast("Please sign in to book this property or space.", "info");
                router.push("/login");
                return;
              }
              setPaymentOpen(true);
            }}
          >
            <CheckCircle2 className="h-4 w-4" />
            Proceed to Payment ({formatRs(totalBookingValue)})
          </Button>
        </CardContent>
      </Card>

      {/* Property Document Verification Section */}
      <Card className="border-[#F48FB1]/45 bg-[#FFF8FA]">
        <CardContent className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-[#8B1E3F]" />
              <div>
                <h2 className="text-sm font-bold text-[#2B2B2B]">
                  Property Document Verification
                </h2>
                <p className="text-xs text-[#5C5558]">
                  Documents are strictly private to the owner and Admin reviewers
                  (never publicly visible).
                </p>
              </div>
            </div>
            <Badge
              variant={
                isVerified
                  ? "solidGreen"
                  : property.verification_status === "rejected"
                  ? "danger"
                  : "amber"
              }
            >
              {property.verification_status.replace(/_/g, " ")}
            </Badge>
          </div>

          {submission?.admin_note && (
            <div className="flex items-start gap-2 rounded-xl border border-[#F48FB1]/45 bg-white p-3 text-xs text-[#8B1E3F]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Admin Review Note:</strong> {submission.admin_note}
              </span>
            </div>
          )}

          {isOwner ? (
            <div className="space-y-3 rounded-2xl border border-[#F48FB1]/35 bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#8B1E3F]">
                <Lock className="h-3.5 w-3.5" />
                Owner Document Upload (Protected Storage)
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <select
                  value={selectedDocType}
                  onChange={(e) =>
                    setSelectedDocType(e.target.value as PropertyDocType)
                  }
                  className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-xs font-medium text-[#2B2B2B]"
                >
                  {DOC_TYPES.map((d) => (
                    <option key={d.type} value={d.type}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <Input
                  value={docRefNumber}
                  onChange={(e) => setDocRefNumber(e.target.value)}
                  placeholder="Doc / Survey / EC Number"
                />
                <label className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#F48FB1] bg-[#FFF8FA] px-3 text-xs font-semibold text-[#8B1E3F]">
                  <Upload className="h-4 w-4" />
                  {docFileName ? docFileName.slice(0, 18) : "Attach PDF / Photo"}
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setDocFileName(f.name);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  onClick={handleStageDoc}
                >
                  + Add Document to Packet
                </Button>
                {stagedDocs.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={submittingDocs}
                    onClick={handleSubmitDocs}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {submittingDocs
                      ? "Submitting..."
                      : `Submit ${stagedDocs.length} Document(s) for Admin Approval`}
                  </Button>
                )}
              </div>

              {stagedDocs.length > 0 && (
                <ul className="space-y-1 text-xs text-[#5C5558]">
                  {stagedDocs.map((d, idx) => (
                    <li key={idx}>
                      • {d.label} ({d.file_name} · {d.reference_masked})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-[#5C5558]">
              <Lock className="h-3.5 w-3.5 text-[#8B1E3F]" />
              {isVerified
                ? "Ownership documents, deeds, and tax receipts have been verified by Rent tree Admin (hidden for owner privacy)."
                : "Verified badge will appear once the property owner submits documents and Admin approves them."}
            </p>
          )}
        </CardContent>
      </Card>

      <PaymentModal
        open={paymentOpen}
        amount={totalBookingValue}
        depositTotal={property.deposit}
        allowAdvance={property.supports_advance_booking}
        allowCash={property.supports_offline_arrangement}
        bookingKind="property_space"
        itemTitle={property.title}
        ownerId={property.owner_id}
        customerName={profile?.full_name || undefined}
        customerEmail={user?.email || undefined}
        onClose={() => setPaymentOpen(false)}
        onConfirmPaymentWithDetails={handleConfirmPropertyPayment}
      />
    </div>
  );
}
