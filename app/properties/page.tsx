"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  BadgeCheck,
  BedDouble,
  Building2,
  Calendar,
  Droplets,
  GraduationCap,
  Home,
  List,
  Map as MapIcon,
  MapPin,
  PartyPopper,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trees,
  Users,
  Wheat,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { formatRs } from "@/lib/format";
import {
  addPropertyListing,
  getProperties,
  PROPERTY_CATEGORIES,
} from "@/lib/properties-data";
import type {
  PropertyCategoryKey,
  PropertyListing,
  PropertyListingPurpose,
} from "@/types/database";

const DynamicPropertyMap = dynamic(
  () => import("@/components/PropertyMapView").then((m) => m.PropertyMapView),
  {
    ssr: false,
    loading: () => (
      <div className="h-[400px] w-full animate-pulse rounded-2xl bg-[#FFE6EE]/50" />
    ),
  }
);

function CategoryBadgeIcon({ category }: { category: PropertyCategoryKey }) {
  switch (category) {
    case "residential":
      return <Home className="h-4 w-4" />;
    case "commercial":
      return <Building2 className="h-4 w-4" />;
    case "farmhouses":
      return <Trees className="h-4 w-4" />;
    case "agricultural":
      return <Wheat className="h-4 w-4" />;
    case "function_halls":
      return <PartyPopper className="h-4 w-4" />;
    case "schools":
      return <GraduationCap className="h-4 w-4" />;
    case "bachelor_rooms":
      return <Users className="h-4 w-4" />;
  }
}

export default function PropertiesAndSpacesPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | PropertyCategoryKey
  >("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState("all");
  const [purposeFilter, setPurposeFilter] = useState<
    "all" | PropertyListingPurpose
  >("all");
  const [locationQuery, setLocationQuery] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [minSizeSqft, setMinSizeSqft] = useState("");
  const [bedroomsFilter, setBedroomsFilter] = useState("");
  const [availableDate, setAvailableDate] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "recent" | "price_asc" | "price_desc"
  >("recent");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  // Category-specific dynamic filters
  const [minAcres, setMinAcres] = useState("");
  const [waterFilter, setWaterFilter] = useState("all");
  const [minSeating, setMinSeating] = useState("");
  const [acOnly, setAcOnly] = useState(false);
  const [furnishingFilter, setFurnishingFilter] = useState("all");
  const [sharingFilter, setSharingFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [minGuests, setMinGuests] = useState("");
  const [poolOnly, setPoolOnly] = useState(false);
  const [minClassrooms, setMinClassrooms] = useState("");

  // Add Property Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [newCat, setNewCat] = useState<PropertyCategoryKey>("residential");
  const [newSubcat, setNewSubcat] = useState("Apartments for rent");
  const [newPurpose, setNewPurpose] = useState<PropertyListingPurpose>("rent");
  const [newTitle, setNewTitle] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newCity, setNewCity] = useState("Hyderabad");
  const [newPrice, setNewPrice] = useState("");
  const [newDeposit, setNewDeposit] = useState("");
  const [newSize, setNewSize] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const reload = () => {
    setProperties(getProperties());
  };

  useEffect(() => {
    const t = setTimeout(reload, 0);
    window.addEventListener("earnit-ecosystem-updated", reload);
    return () => {
      clearTimeout(t);
      window.removeEventListener("earnit-ecosystem-updated", reload);
    };
  }, []);

  const currentCategoryMeta = useMemo(
    () => PROPERTY_CATEGORIES.find((c) => c.key === selectedCategory) ?? null,
    [selectedCategory]
  );

  const filteredProperties = useMemo(() => {
    return properties
      .filter((p) => {
        if (selectedCategory !== "all" && p.category !== selectedCategory)
          return false;
        if (
          selectedSubcategory !== "all" &&
          p.subcategory !== selectedSubcategory
        )
          return false;
        if (purposeFilter !== "all" && p.purpose !== purposeFilter)
          return false;
        if (
          locationQuery.trim() &&
          !`${p.location} ${p.city} ${p.title}`
            .toLowerCase()
            .includes(locationQuery.trim().toLowerCase())
        ) {
          return false;
        }
        if (minBudget && p.price < Number(minBudget)) return false;
        if (maxBudget && p.price > Number(maxBudget)) return false;
        if (minSizeSqft && (p.size_sqft || 0) < Number(minSizeSqft))
          return false;
        if (bedroomsFilter && (p.bedrooms || 0) < Number(bedroomsFilter))
          return false;
        if (verifiedOnly && p.verification_status !== "approved") return false;
        if (availableDate && p.booked_dates?.includes(availableDate))
          return false;

        // Category-specific dynamic filters
        if (selectedCategory === "agricultural") {
          if (minAcres && (p.acres || 0) < Number(minAcres)) return false;
          if (waterFilter !== "all" && p.water_availability !== waterFilter)
            return false;
        }
        if (selectedCategory === "function_halls") {
          if (minSeating && (p.seating_capacity || 0) < Number(minSeating))
            return false;
          if (acOnly && !p.has_ac) return false;
        }
        if (selectedCategory === "residential") {
          if (furnishingFilter !== "all" && p.furnishing !== furnishingFilter)
            return false;
        }
        if (selectedCategory === "bachelor_rooms") {
          if (sharingFilter !== "all" && p.sharing_type !== sharingFilter)
            return false;
          if (genderFilter !== "all" && p.gender_preference !== genderFilter)
            return false;
        }
        if (selectedCategory === "farmhouses") {
          if (minGuests && (p.guest_capacity || 0) < Number(minGuests))
            return false;
          if (poolOnly && !p.has_pool) return false;
        }
        if (selectedCategory === "schools") {
          if (minClassrooms && (p.classrooms || 0) < Number(minClassrooms))
            return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [
    acOnly,
    availableDate,
    bedroomsFilter,
    furnishingFilter,
    genderFilter,
    locationQuery,
    maxBudget,
    minAcres,
    minBudget,
    minClassrooms,
    minGuests,
    minSeating,
    minSizeSqft,
    poolOnly,
    properties,
    purposeFilter,
    selectedCategory,
    selectedSubcategory,
    sharingFilter,
    sortBy,
    verifiedOnly,
    waterFilter,
  ]);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      showToast("Please sign in first to list a property or space.", "info");
      return;
    }
    if (!newTitle.trim() || !newLocation.trim() || !Number(newPrice)) {
      showToast("Fill in title, location, and valid price.", "error");
      return;
    }

    const priceUnit =
      newPurpose === "sale"
        ? newCat === "agricultural"
          ? "acre"
          : "total"
        : newCat === "function_halls"
        ? "event"
        : newCat === "farmhouses"
        ? "day"
        : newCat === "bachelor_rooms"
        ? "person_month"
        : "month";

    const created = addPropertyListing({
      owner_id: user.id,
      owner_name: profile.full_name || "Property Owner",
      category: newCat,
      subcategory: newSubcat,
      purpose: newPurpose,
      title: newTitle.trim(),
      description: newDesc.trim() || "Listed on Rent tree Properties & Spaces.",
      location: newLocation.trim(),
      city: newCity,
      lat: newCity === "Hyderabad" ? 17.4126 : 18.8167,
      lng: newCity === "Hyderabad" ? 78.4398 : 78.7167,
      price: Number(newPrice),
      price_unit: priceUnit,
      deposit: Number(newDeposit || 0),
      size_label: newSize.trim() || "Standard",
      photo_url:
        "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80",
      available_from: new Date().toISOString().split("T")[0],
      supports_advance_booking: true,
      supports_offline_arrangement: true,
    });

    await fetch("/api/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(created),
    }).catch(() => null);

    setAddOpen(false);
    setNewTitle("");
    setNewLocation("");
    setNewPrice("");
    setNewDesc("");
    reload();
    showToast(
      "Property added! Upload ownership documents inside its detail page to earn the Verified badge.",
      "success"
    );
  };

  return (
    <div className="space-y-5 pb-10 animate-fade-up">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F48FB1]/35 bg-white p-5 shadow-[0_4px_20px_-4px_rgba(139,30,63,0.08)]">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            Properties &amp; <span className="text-[#8B1E3F]">Spaces</span>
          </h1>
          <p className="text-xs text-[#5C5558] sm:text-sm">
            All 7 property categories in one place — Residential, Commercial,
            Farmhouses, Farm Lands, Function Halls, Schools &amp; Bachelor Rooms.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="soft"
            size="sm"
            onClick={() => setAddOpen((v) => !v)}
          >
            <Plus className="h-4 w-4" />
            List Property / Space
          </Button>
          <div className="inline-flex rounded-2xl border border-[#F48FB1]/40 bg-[#FFF8FA] p-1">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#8B1E3F] text-white"
                  : "text-[#5C5558]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === "map"
                  ? "bg-[#8B1E3F] text-white"
                  : "text-[#5C5558]"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Add Property Drawer/Form */}
      {addOpen && (
        <Card className="border-[#8B1E3F]/30">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2B2B2B]">
                Add a Property or Space
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="text-[#5C5558] hover:text-[#8B1E3F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProperty} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={newCat}
                  onChange={(e) => {
                    const nextKey = e.target.value as PropertyCategoryKey;
                    setNewCat(nextKey);
                    const meta = PROPERTY_CATEGORIES.find(
                      (c) => c.key === nextKey
                    );
                    if (meta?.subcategories[0]) {
                      setNewSubcat(meta.subcategories[0]);
                    }
                  }}
                  className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  {PROPERTY_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.code}. {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={newSubcat}
                  onChange={(e) => setNewSubcat(e.target.value)}
                  className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  {(
                    PROPERTY_CATEGORIES.find((c) => c.key === newCat)
                      ?.subcategories || []
                  ).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
                <select
                  value={newPurpose}
                  onChange={(e) =>
                    setNewPurpose(e.target.value as PropertyListingPurpose)
                  }
                  className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  <option value="rent">For Rent</option>
                  <option value="sale">For Sale</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Property title (e.g. 2 BHK Flat in Koratla)"
                  required
                />
                <Input
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Neighborhood / Address"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <select
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
                >
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Koratla">Koratla</option>
                  <option value="Karimnagar">Karimnagar</option>
                  <option value="Warangal">Warangal</option>
                </select>
                <Input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Price (₹)"
                  required
                />
                <Input
                  type="number"
                  value={newDeposit}
                  onChange={(e) => setNewDeposit(e.target.value)}
                  placeholder="Deposit (₹)"
                />
                <Input
                  value={newSize}
                  onChange={(e) => setNewSize(e.target.value)}
                  placeholder="Size (e.g. 1,200 sq.ft / 3 Acres)"
                />
              </div>

              <Textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Key facilities, road access, parking, seating or water details..."
                rows={2}
              />

              <Button type="submit">Publish to Properties &amp; Spaces</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 7 Attractive Category Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            setSelectedSubcategory("all");
          }}
          className={`flex flex-col items-start justify-between rounded-2xl border p-3 text-left transition-all cursor-pointer pressable ${
            selectedCategory === "all"
              ? "border-[#8B1E3F] bg-[#8B1E3F] text-white shadow-sm"
              : "border-[#F48FB1]/35 bg-white text-[#2B2B2B] hover:bg-[#FFE6EE]/50"
          }`}
        >
          <span className="text-[11px] font-bold opacity-80">ALL</span>
          <span className="mt-1 text-xs font-bold leading-snug">
            All 7 Categories
          </span>
        </button>

        {PROPERTY_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.key);
                setSelectedSubcategory("all");
              }}
              className={`flex flex-col items-start justify-between rounded-2xl border p-3 text-left transition-all cursor-pointer pressable ${
                active
                  ? "border-[#8B1E3F] bg-[#8B1E3F] text-white shadow-sm"
                  : "border-[#F48FB1]/35 bg-white text-[#2B2B2B] hover:bg-[#FFE6EE]/50"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                    active
                      ? "bg-[#F48FB1] text-[#8B1E3F]"
                      : "bg-[#FFE6EE] text-[#8B1E3F]"
                  }`}
                >
                  <CategoryBadgeIcon category={cat.key} />
                </span>
                <span className="text-[10px] font-bold opacity-75">
                  {cat.code}
                </span>
              </div>
              <span className="mt-2 text-xs font-bold leading-tight">
                {cat.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Unified Property Search & Dynamic Category Filters */}
      <Card>
        <CardContent className="space-y-3.5 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#8B1E3F]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Unified Filters{" "}
              {currentCategoryMeta ? `· ${currentCategoryMeta.title}` : ""}
            </span>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FFE6EE]/70 px-3 py-1 text-xs font-semibold text-[#8B1E3F]">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="accent-[#8B1E3F]"
              />
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Listings Only
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <Input
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Location (Hyderabad, Koratla...)"
            />

            <select
              aria-label="Rent or Sale"
              value={purposeFilter}
              onChange={(e) =>
                setPurposeFilter(
                  e.target.value as "all" | PropertyListingPurpose
                )
              }
              className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
            >
              <option value="all">Rent &amp; Sale</option>
              <option value="rent">For Rent</option>
              <option value="sale">For Sale</option>
            </select>

            <Input
              type="number"
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
              placeholder="Min Budget (₹)"
            />

            <Input
              type="number"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              placeholder="Max Budget (₹)"
            />

            <Input
              type="date"
              aria-label="Available date"
              value={availableDate}
              onChange={(e) => setAvailableDate(e.target.value)}
            />

            <select
              aria-label="Sort properties"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "recent" | "price_asc" | "price_desc"
                )
              }
              className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
            >
              <option value="recent">Sort: Recently Added</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {/* Subcategory chips when a category is selected */}
          {currentCategoryMeta && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedSubcategory("all")}
                className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                  selectedSubcategory === "all"
                    ? "bg-[#8B1E3F] text-white"
                    : "bg-[#FFE6EE] text-[#8B1E3F]"
                }`}
              >
                All {currentCategoryMeta.shortTitle}
              </button>
              {currentCategoryMeta.subcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubcategory(sub)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                    selectedSubcategory === sub
                      ? "bg-[#8B1E3F] text-white"
                      : "bg-[#FFE6EE]/65 text-[#8B1E3F] hover:bg-[#FFE6EE]"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Category-Specific Dynamic Filters */}
          {selectedCategory === "agricultural" && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FFF8FA] p-3 sm:grid-cols-2">
              <Input
                type="number"
                step="0.5"
                value={minAcres}
                onChange={(e) => setMinAcres(e.target.value)}
                placeholder="Min Land Area (Acres)"
              />
              <select
                value={waterFilter}
                onChange={(e) => setWaterFilter(e.target.value)}
                className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
              >
                <option value="all">Water Availability: Any</option>
                <option value="Borewell">Borewell</option>
                <option value="Canal">Canal</option>
                <option value="Irrigated">Irrigated</option>
                <option value="Organic Drip">Organic Drip</option>
              </select>
            </div>
          )}

          {selectedCategory === "function_halls" && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FFF8FA] p-3 sm:grid-cols-2">
              <Input
                type="number"
                value={minSeating}
                onChange={(e) => setMinSeating(e.target.value)}
                placeholder="Min Seating Capacity (e.g. 200)"
              />
              <label className="flex h-11 cursor-pointer items-center gap-2 rounded-2xl border border-[#F48FB1]/45 bg-white px-4 text-sm font-medium text-[#2B2B2B]">
                <input
                  type="checkbox"
                  checked={acOnly}
                  onChange={(e) => setAcOnly(e.target.checked)}
                  className="accent-[#8B1E3F]"
                />
                Air-Conditioned (AC) Venues Only
              </label>
            </div>
          )}

          {selectedCategory === "residential" && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FFF8FA] p-3 sm:grid-cols-3">
              <Input
                type="number"
                value={bedroomsFilter}
                onChange={(e) => setBedroomsFilter(e.target.value)}
                placeholder="Min Bedrooms (BHK)"
              />
              <select
                value={furnishingFilter}
                onChange={(e) => setFurnishingFilter(e.target.value)}
                className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
              >
                <option value="all">Furnishing: Any</option>
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
              <Input
                type="number"
                value={minSizeSqft}
                onChange={(e) => setMinSizeSqft(e.target.value)}
                placeholder="Min Size (sq.ft)"
              />
            </div>
          )}

          {selectedCategory === "bachelor_rooms" && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FFF8FA] p-3 sm:grid-cols-2">
              <select
                value={sharingFilter}
                onChange={(e) => setSharingFilter(e.target.value)}
                className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
              >
                <option value="all">Sharing Type: Any</option>
                <option value="Single">Single Sharing</option>
                <option value="Double">Double Sharing</option>
                <option value="Triple">Triple Sharing</option>
                <option value="Four-Sharing">Four-Person Sharing</option>
                <option value="Flat Sharing">Flat Sharing</option>
              </select>
              <select
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
                className="h-11 rounded-2xl border border-[#F48FB1]/45 bg-white px-3 text-sm text-[#2B2B2B]"
              >
                <option value="all">Boys &amp; Girls (Any)</option>
                <option value="Boys">Boys Accommodation</option>
                <option value="Girls">Girls Accommodation</option>
              </select>
            </div>
          )}

          {selectedCategory === "farmhouses" && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FFF8FA] p-3 sm:grid-cols-2">
              <Input
                type="number"
                value={minGuests}
                onChange={(e) => setMinGuests(e.target.value)}
                placeholder="Min Guest Capacity (e.g. 20)"
              />
              <label className="flex h-11 cursor-pointer items-center gap-2 rounded-2xl border border-[#F48FB1]/45 bg-white px-4 text-sm font-medium text-[#2B2B2B]">
                <input
                  type="checkbox"
                  checked={poolOnly}
                  onChange={(e) => setPoolOnly(e.target.checked)}
                  className="accent-[#8B1E3F]"
                />
                Swimming Pool Farmhouses Only
              </label>
            </div>
          )}

          {selectedCategory === "schools" && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FFF8FA] p-3 sm:grid-cols-2">
              <Input
                type="number"
                value={minClassrooms}
                onChange={(e) => setMinClassrooms(e.target.value)}
                placeholder="Min Classrooms (e.g. 12)"
              />
              <Input
                type="number"
                value={minSizeSqft}
                onChange={(e) => setMinSizeSqft(e.target.value)}
                placeholder="Min Building Area (sq.ft)"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-[#2B2B2B]">
          Showing {filteredProperties.length} Properties &amp; Spaces
        </p>
      </div>

      {/* Results List or Map */}
      {filteredProperties.length === 0 ? (
        <EmptyState
          title="No matching properties or spaces"
          description="Try widening your budget, clearing category-specific filters, or listing your own space."
          ctaLabel="Reset Filters"
          onCtaClick={() => {
            setSelectedCategory("all");
            setSelectedSubcategory("all");
            setPurposeFilter("all");
            setLocationQuery("");
            setMinBudget("");
            setMaxBudget("");
            setVerifiedOnly(false);
          }}
        />
      ) : viewMode === "map" ? (
        <DynamicPropertyMap properties={filteredProperties} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProperties.map((prop) => {
            const isVerified = prop.verification_status === "approved";
            return (
              <Link
                key={prop.id}
                href={`/properties/${prop.id}`}
                className="group block overflow-hidden rounded-2xl border border-[#F48FB1]/30 bg-white shadow-[0_4px_18px_-4px_rgba(139,30,63,0.08)] transition-all hover:-translate-y-0.5 hover:border-[#F48FB1] pressable"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFF8FA]">
                  <img
                    src={prop.photo_url}
                    alt={prop.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase text-[#8B1E3F] shadow-xs">
                    For {prop.purpose}
                  </span>

                  {isVerified ? (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#8B1E3F] px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#F48FB1]" />
                      Verified
                    </span>
                  ) : (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#5C5558]">
                      {prop.verification_status === "pending"
                        ? "Verification Pending"
                        : "Unverified"}
                    </span>
                  )}
                </div>

                <div className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">{prop.subcategory}</Badge>
                    <span className="text-xs font-bold text-[#8B1E3F]">
                      ★ {prop.rating.toFixed(1)}
                    </span>
                  </div>

                  <h3 className="line-clamp-2 text-sm font-bold text-[#2B2B2B] sm:text-base">
                    {prop.title}
                  </h3>

                  <p className="flex items-center gap-1 text-xs text-[#5C5558]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
                    <span className="truncate">{prop.location}</span>
                  </p>

                  {/* Category-specific highlights */}
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-[#5C5558]">
                    <span className="rounded-lg bg-[#FFF8FA] px-2 py-0.5 border border-[#F48FB1]/25">
                      {prop.size_label}
                    </span>
                    {prop.guest_capacity && (
                      <span className="rounded-lg bg-[#FFE6EE]/60 px-2 py-0.5 font-semibold text-[#8B1E3F]">
                        {prop.guest_capacity} Guests
                      </span>
                    )}
                    {prop.seating_capacity && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFE6EE]/60 px-2 py-0.5 font-semibold text-[#8B1E3F]">
                        <Calendar className="h-3 w-3" />
                        {prop.seating_capacity} Seats
                      </span>
                    )}
                    {prop.water_availability && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFE6EE]/60 px-2 py-0.5 font-semibold text-[#8B1E3F]">
                        <Droplets className="h-3 w-3" />
                        {prop.water_availability}
                      </span>
                    )}
                    {prop.sharing_type && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFE6EE]/60 px-2 py-0.5 font-semibold text-[#8B1E3F]">
                        <BedDouble className="h-3 w-3" />
                        {prop.gender_preference} · {prop.sharing_type}
                      </span>
                    )}
                    {prop.classrooms && (
                      <span className="rounded-lg bg-[#FFE6EE]/60 px-2 py-0.5 font-semibold text-[#8B1E3F]">
                        {prop.classrooms} Classrooms
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between border-t border-[#FFE6EE] pt-2.5">
                    <div>
                      <span className="text-base font-bold text-[#8B1E3F]">
                        {formatRs(prop.price)}
                      </span>
                      <span className="text-xs text-[#5C5558]">
                        /{prop.price_unit.replace("_", " ")}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#8B1E3F]">
                      View &amp; Book →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
