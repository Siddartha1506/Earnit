"use client";

import { useState } from "react";
import { MapPin, Navigation, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KORATLA_AREAS, KORATLA_COORDS } from "@/lib/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "@/hooks/useLocation";
import { useToast } from "@/hooks/useToast";

export function OnboardingModal() {
  const { user, profile, needsOnboarding, refreshProfile } = useAuth();
  const { lat, lng, requestLocation, loading: locLoading } = useLocation();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [area, setArea] = useState(profile?.area || KORATLA_AREAS[0]);
  const [phone, setPhone] = useState(profile?.phone || "");
  const [coords, setCoords] = useState({ lat, lng });
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!needsOnboarding || !user) return null;

  const handleAllowLocation = async () => {
    const res = await requestLocation();
    setCoords({ lat: res.lat, lng: res.lng });
    setGpsEnabled(res.isGps);
    if (res.isGps) {
      showToast("Location detected near you!", "success");
    } else {
      showToast("Using Koratla default location.", "info");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast("Please enter your name.", "error");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setSaving(true);
    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        area: area.trim() || KORATLA_COORDS.area,
        lat: coords.lat || KORATLA_COORDS.lat,
        lng: coords.lng || KORATLA_COORDS.lng,
      },
      { onConflict: "id" }
    );

    setSaving(false);
    if (error) {
      showToast(error.message || "Could not save profile.", "error");
      return;
    }
    await refreshProfile();
    showToast("Welcome to Rent tree!", "success");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-[#FFF8FA] p-6 shadow-2xl sm:rounded-3xl animate-fade-up">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B1E3F] text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 id="onboarding-title" className="text-lg font-bold text-[#2B2B2B]">
              Complete your neighbor profile
            </h2>
            <p className="text-xs text-[#5C5558]">
              So locals in Koratla know who they&apos;re booking with
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="onboard-name"
              className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
            >
              Your full name *
            </label>
            <Input
              id="onboard-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Suresh Reddy"
              required
            />
          </div>

          <div>
            <label
              htmlFor="onboard-phone"
              className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
            >
              Phone number (optional)
            </label>
            <Input
              id="onboard-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>

          <div>
            <label
              htmlFor="onboard-area"
              className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
            >
              Neighborhood / Area *
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#8B1E3F]" />
              <select
                id="onboard-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#F48FB1]/45 bg-white pl-10 pr-4 text-sm text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
              >
                {KORATLA_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F48FB1]/35 bg-white p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#2B2B2B]">
                  Nearby discovery location
                </p>
                <p className="text-[11px] text-[#5C5558]">
                  {gpsEnabled
                    ? `GPS locked (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`
                    : "Defaults to Koratla (18.816, 78.716)"}
                </p>
              </div>
              <Button
                type="button"
                variant="soft"
                size="sm"
                onClick={handleAllowLocation}
                disabled={locLoading}
              >
                <Navigation className="h-3.5 w-3.5" />
                {locLoading ? "Locating..." : "Allow GPS"}
              </Button>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={saving}>
            {saving ? "Saving profile..." : "Start Exploring Koratla"}
          </Button>
        </form>
      </div>
    </div>
  );
}
