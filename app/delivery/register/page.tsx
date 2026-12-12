"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Lock,
  Navigation,
  ShieldCheck,
  Truck,
  Upload,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "@/hooks/useLocation";
import { useToast } from "@/hooks/useToast";
import { KORATLA_AREAS } from "@/lib/constants";
import { registerDeliveryAgent } from "@/lib/ecosystem";
import type { AgentAvailability, VehicleType } from "@/types/database";

const VEHICLE_TYPES: VehicleType[] = [
  "Two-Wheeler",
  "Auto / 3-Wheeler",
  "Mini Van / Car",
];

export default function DeliveryAgentRegisterPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { lat, lng, area, requestLocation, loading: locLoading } = useLocation();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [email, setEmail] = useState(user?.email || "");
  const [currentArea, setCurrentArea] = useState(
    profile?.area || area || KORATLA_AREAS[0]
  );
  const [coords, setCoords] = useState({ lat, lng });
  const [serviceAreas, setServiceAreas] = useState<string[]>([
    KORATLA_AREAS[0],
    KORATLA_AREAS[1],
  ]);
  const [availability, setAvailability] =
    useState<AgentAvailability>("available");
  const [vehicleType, setVehicleType] = useState<VehicleType>("Two-Wheeler");
  const [govIdType, setGovIdType] = useState("Driving License");
  const [govIdNumber, setGovIdNumber] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const toggleArea = (targetArea: string) => {
    setServiceAreas((prev) =>
      prev.includes(targetArea)
        ? prev.filter((a) => a !== targetArea)
        : [...prev, targetArea]
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleDetectGps = async () => {
    const res = await requestLocation();
    setCoords({ lat: res.lat, lng: res.lng });
    showToast(
      res.isGps ? "GPS location updated!" : "Using Koratla coordinates.",
      "info"
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!fullName.trim()) {
      showToast("Enter your full name.", "error");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      showToast("Enter a valid 10-digit mobile number.", "error");
      return;
    }
    if (!email.includes("@")) {
      showToast("Enter a valid email address.", "error");
      return;
    }
    if (serviceAreas.length === 0) {
      showToast("Select at least one Koratla service area.", "error");
      return;
    }
    if (govIdNumber.replace(/\s+/g, "").length < 6) {
      showToast(
        "Enter a valid Government ID number for verification.",
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      await fetch("/api/delivery/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          photo_url: photoPreview || null,
          area: currentArea,
          lat: coords.lat,
          lng: coords.lng,
          service_areas: serviceAreas,
          availability_status: availability,
          vehicle_type: vehicleType,
          gov_id_type: govIdType,
          gov_id_number: govIdNumber.trim(),
        }),
      }).catch(() => null);

      registerDeliveryAgent({
        userId: user.id,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        photoUrl: photoPreview || null,
        area: currentArea,
        lat: coords.lat,
        lng: coords.lng,
        serviceAreas,
        availability,
        vehicleType,
        govIdType,
        govIdNumber: govIdNumber.trim(),
      });

      showToast(
        "Application submitted! Waiting for Admin approval before accepting jobs.",
        "success"
      );
      router.push("/delivery");
    } finally {
      setSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <EmptyState
          title="Sign in to register for Ikshana Go"
          description="Use 1-Tap Login or your email to apply as a verified Koratla delivery partner."
          ctaLabel="Sign In"
          ctaHref="/login"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-10 animate-fade-up">
      <div className="flex items-center justify-between">
        <Link
          href="/delivery"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5C5558] hover:text-[#2B2B2B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Ikshana Go Dashboard
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B1E3F] text-white">
          <Truck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[#2B2B2B] sm:text-2xl">
            Ikshana Go Partner Registration
          </h1>
          <p className="text-xs text-[#5C5558]">
            Deliver local rentals around Koratla &amp; earn per trip. Admin
            approval required before taking orders.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Photo */}
            <div className="flex items-center gap-4">
              <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-[#FFF8FA] hover:border-[#8B1E3F]">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Agent preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-5 w-5 text-[#8B1E3F]" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              <div>
                <p className="text-sm font-semibold text-[#2B2B2B]">
                  Profile Photo
                </p>
                <label className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#8B1E3F] hover:underline">
                  <Upload className="h-3.5 w-3.5" />
                  {photoPreview ? "Change photo" : "Upload clear photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ag-name"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Full Name *
                </label>
                <Input
                  id="ag-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Kiran Kumar"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="ag-phone"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Phone Number *
                </label>
                <Input
                  id="ag-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98490 12345"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ag-email"
                className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
              >
                Email Address *
              </label>
              <Input
                id="ag-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="partner@renttree.in"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ag-area"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Current Area
                </label>
                <select
                  id="ag-area"
                  value={currentArea}
                  onChange={(e) => setCurrentArea(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  {KORATLA_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <Button
                  type="button"
                  variant="soft"
                  className="w-full"
                  onClick={handleDetectGps}
                  disabled={locLoading}
                >
                  <Navigation className="h-4 w-4" />
                  {locLoading
                    ? "Locating..."
                    : `GPS (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`}
                </Button>
              </div>
            </div>

            {/* Service Areas */}
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#2B2B2B]">
                Service Areas (select neighborhoods you cover) *
              </p>
              <div className="flex flex-wrap gap-1.5">
                {KORATLA_AREAS.map((a) => {
                  const selected = serviceAreas.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleArea(a)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#8B1E3F] text-white"
                          : "border border-[#F48FB1]/40 bg-white text-[#5C5558]"
                      }`}
                    >
                      {a.replace(", Koratla", "")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ag-vehicle"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Vehicle Type *
                </label>
                <select
                  id="ag-vehicle"
                  value={vehicleType}
                  onChange={(e) =>
                    setVehicleType(e.target.value as VehicleType)
                  }
                  className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  {VEHICLE_TYPES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ag-avail"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Initial Availability
                </label>
                <select
                  id="ag-avail"
                  value={availability}
                  onChange={(e) =>
                    setAvailability(e.target.value as AgentAvailability)
                  }
                  className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            </div>

            {/* Secure Gov ID Verification */}
            <div className="space-y-3 rounded-2xl border border-[#8B1E3F]/25 bg-[#FFE6EE]/45 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8B1E3F]">
                <Lock className="h-4 w-4" />
                Government ID Verification (Securely Masked)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  aria-label="Government ID type"
                  value={govIdType}
                  onChange={(e) => setGovIdType(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  <option value="Driving License">Driving License</option>
                  <option value="Aadhaar ID">Aadhaar ID</option>
                  <option value="PAN Card">PAN Card</option>
                </select>
                <Input
                  value={govIdNumber}
                  onChange={(e) => setGovIdNumber(e.target.value)}
                  placeholder="Enter ID Number"
                  required
                />
              </div>
              <p className="flex items-center gap-1 text-[11px] text-[#5C5558]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#8B1E3F]" />
                Only the last 4 masked digits are stored for admin verification;
                full personal ID &amp; phone are never exposed publicly.
              </p>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting
                ? "Submitting Application..."
                : "Submit Agent Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
