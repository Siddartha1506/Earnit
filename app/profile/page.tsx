"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPin,
  Plus,
  Power,
  Save,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { SleepingInventoryCard } from "@/components/SleepingInventoryCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE, KORATLA_AREAS } from "@/lib/constants";
import { getAllDemoListings, toggleDemoListingActive } from "@/lib/demo-data";
import { formatRs } from "@/lib/format";
import { LANGUAGE_LABELS, type AppLanguage } from "@/lib/i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Listing } from "@/types/database";

export default function ProfilePage() {
  const router = useRouter();
  const {
    user,
    profile,
    isDemoMode,
    loading: authLoading,
    refreshProfile,
    signOut,
  } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { showToast } = useToast();

  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null);
  const [areaDraft, setAreaDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);

  const fullName = fullNameDraft ?? profile?.full_name ?? "";
  const area = areaDraft ?? profile?.area ?? KORATLA_AREAS[0];
  const phone = phoneDraft ?? profile?.phone ?? "";

  const loadMyListings = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await Promise.resolve();
    if (!user) {
      setLoadingListings(false);
      return;
    }
    setLoadingListings(true);
    if (isDemoMode || !supabase) {
      setMyListings(
        getAllDemoListings(18.8167, 78.7167).filter(
          (l) => l.owner_id === user.id
        )
      );
      setLoadingListings(false);
      return;
    }
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      setMyListings(
        getAllDemoListings(18.8167, 78.7167).filter(
          (l) => l.owner_id === user.id
        )
      );
    } else {
      setMyListings((data as Listing[]) || []);
    }
    setLoadingListings(false);
  }, [isDemoMode, user]);

  useEffect(() => {
    if (authLoading) return;
    const t = setTimeout(() => {
      void loadMyListings();
    }, 0);
    return () => clearTimeout(t);
  }, [authLoading, loadMyListings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!user) return;
    if (isDemoMode || !supabase) {
      showToast("Profile updated for demo session!", "success");
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || null,
        area,
        phone: phone.trim() || null,
      })
      .eq("id", user.id);

    setSaving(false);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    await refreshProfile();
    showToast("Profile updated!", "success");
  };

  const toggleListingActive = async (listing: Listing) => {
    if (isDemoMode || listing.id.startsWith("demo-")) {
      toggleDemoListingActive(listing.id);
      showToast(
        listing.is_active ? "Listing paused" : "Listing activated",
        "info"
      );
      loadMyListings();
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("listings")
      .update({ is_active: !listing.is_active })
      .eq("id", listing.id);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    showToast(
      listing.is_active ? "Listing paused" : "Listing activated",
      "info"
    );
    loadMyListings();
  };

  const handleSignOut = async () => {
    await signOut();
    showToast("Signed out", "info");
    router.push("/login");
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-8 animate-fade-up">
        <Card>
          <CardContent className="p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#2B2B2B]">
              <Globe className="h-4 w-4 text-[#8B1E3F]" />
              Language / భాష / भाषा
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["en", "te", "hi"] as AppLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`rounded-xl border py-2 text-xs font-semibold cursor-pointer ${
                    language === lang
                      ? "border-[#8B1E3F] bg-[#FFE6EE] text-[#8B1E3F]"
                      : "border-[#F48FB1]/40 bg-white text-[#5C5558]"
                  }`}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
        <EmptyState
          title="Sign in to view your profile"
          description="Manage your listings, earnings, and Trust Shield verification."
          ctaLabel="Sign In"
          ctaHref="/login"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-8 animate-fade-up">
      {/* Header Identity Card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B1E3F] text-xl font-bold text-white shadow-sm">
              {(profile?.full_name || user?.email || "E")[0].toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[#2B2B2B]">
                  {profile?.full_name || "Rent tree Neighbor"}
                </h1>
                {profile?.is_verified && (
                  <Badge variant="default">
                    <BadgeCheck className="h-3.5 w-3.5 text-[#8B1E3F]" />
                    Verified
                  </Badge>
                )}
              </div>
              <p className="flex items-center gap-1 text-xs text-[#5C5558]">
                <MapPin className="h-3.5 w-3.5 text-[#8B1E3F]" />
                {profile?.area || "Koratla, Telangana"}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button variant="soft" size="sm">
                <LayoutDashboard className="h-4 w-4" />
                Owner Hub
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Ecosystem Quick Links (Mobile & Desktop) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Link href="/requests">
          <Card className="h-full transition-colors hover:border-[#8B1E3F]">
            <CardContent className="flex items-center gap-3 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE6EE] text-[#8B1E3F]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#2B2B2B]">
                  Reverse Availability
                </p>
                <p className="text-[11px] text-[#5C5558]">
                  Find unlisted items nearby
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/delivery">
          <Card className="h-full transition-colors hover:border-[#8B1E3F]">
            <CardContent className="flex items-center gap-3 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE6EE] text-[#8B1E3F]">
                <Truck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#2B2B2B]">
                  Ikshana Go Partner
                </p>
                <p className="text-[11px] text-[#5C5558]">
                  Agent hub &amp; registration
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/delivery">
          <Card className="h-full transition-colors hover:border-[#8B1E3F]">
            <CardContent className="flex items-center gap-3 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-[#2B2B2B]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#2B2B2B]">
                  Delivery Admin
                </p>
                <p className="text-[11px] text-[#5C5558]">
                  Approvals, fees &amp; disputes
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Sleeping Inventory Detection */}
      <SleepingInventoryCard />

      {/* Language Switcher (English / Telugu / Hindi) */}
      <Card>
        <CardContent className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#2B2B2B]">
              <Globe className="h-4 w-4 text-[#8B1E3F]" />
              App Language (Navigation &amp; Home)
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["en", "te", "hi"] as AppLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setLanguage(lang);
                  showToast(`Language switched to ${LANGUAGE_LABELS[lang]}`, "success");
                }}
                className={`rounded-2xl border py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  language === lang
                    ? "border-[#8B1E3F] bg-[#FFE6EE] text-[#8B1E3F]"
                    : "border-[#F48FB1]/40 bg-white text-[#5C5558] hover:bg-gray-50"
                }`}
              >
                {LANGUAGE_LABELS[lang]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile Details */}
      <Card>
        <CardContent className="p-5">
          <h2 className="mb-3 text-sm font-bold text-[#2B2B2B]">
            Profile Details
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1 block text-xs font-semibold text-[#5C5558]"
                >
                  Full Name
                </label>
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullNameDraft(e.target.value)}
                />
              </div>
              <div>
                <label
                  htmlFor="profile-phone"
                  className="mb-1 block text-xs font-semibold text-[#5C5558]"
                >
                  Phone
                </label>
                <Input
                  id="profile-phone"
                  value={phone}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-area"
                className="mb-1 block text-xs font-semibold text-[#5C5558]"
              >
                Area in Koratla
              </label>
              <select
                id="profile-area"
                value={area}
                onChange={(e) => setAreaDraft(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white px-4 text-sm text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
              >
                {KORATLA_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" size="sm" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* My Listings */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#2B2B2B]">
            My Listings ({myListings.length})
          </h2>
          <Link href="/add">
            <Button size="sm" variant="soft">
              <Plus className="h-4 w-4" />
              Add New
            </Button>
          </Link>
        </div>

        {loadingListings ? (
          <div className="h-24 animate-pulse rounded-2xl bg-gray-200" />
        ) : myListings.length === 0 ? (
          <EmptyState
            title="You haven't listed anything yet"
            description="Turn an idle camera, bike, speaker, or your skill into extra income."
            ctaLabel="Create Your First Listing"
            ctaHref="/add"
          />
        ) : (
          <div className="space-y-2.5">
            {myListings.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex items-center justify-between gap-3 p-3.5">
                  <Link
                    href={`/listings/${item.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <img
                      src={item.photo_url || FALLBACK_LISTING_IMAGE}
                      alt={item.title}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#2B2B2B]">
                        {item.title}
                      </p>
                      <p className="text-xs font-semibold text-[#8B1E3F]">
                        {formatRs(item.price_per_day)}/day
                        {item.price_with_owner
                          ? ` · +Owner ${formatRs(item.price_with_owner)}`
                          : ""}
                      </p>
                    </div>
                  </Link>

                  <Button
                    type="button"
                    size="sm"
                    variant={item.is_active ? "soft" : "outline"}
                    onClick={() => toggleListingActive(item)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {item.is_active ? "Active" : "Paused"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
