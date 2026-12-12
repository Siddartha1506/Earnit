"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  Car,
  ChefHat,
  Hammer,
  LayoutGrid,
  List,
  Map as MapIcon,
  MapPin,
  Mic,
  Navigation,
  Paintbrush,
  PartyPopper,
  Search,
  ShieldCheck,
  Sparkles,
  Speaker,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import { SkeletonGrid } from "@/components/SkeletonCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { useLocation } from "@/hooks/useLocation";
import { useToast } from "@/hooks/useToast";
import { KORATLA_AREAS, RADIUS_OPTIONS } from "@/lib/constants";
import { fetchCategories, fetchNearbyListings } from "@/lib/listings";
import type { Category, EnrichedListing, ListingType } from "@/types/database";

const DynamicMapView = dynamic(
  () => import("@/components/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="h-[380px] w-full animate-pulse rounded-2xl bg-gray-200" />
    ),
  }
);

function CategoryIcon({ name }: { name: string }) {
  const lower = name.toLowerCase();
  if (lower.includes("speaker") || lower.includes("sound"))
    return <Speaker className="h-3.5 w-3.5" />;
  if (lower.includes("camera") || lower.includes("photo"))
    return <Camera className="h-3.5 w-3.5" />;
  if (lower.includes("vehicle") || lower.includes("driv"))
    return <Car className="h-3.5 w-3.5" />;
  if (lower.includes("party")) return <PartyPopper className="h-3.5 w-3.5" />;
  if (lower.includes("decor")) return <Paintbrush className="h-3.5 w-3.5" />;
  if (lower.includes("cook")) return <ChefHat className="h-3.5 w-3.5" />;
  if (lower.includes("tool")) return <Hammer className="h-3.5 w-3.5" />;
  if (lower.includes("repair")) return <Wrench className="h-3.5 w-3.5" />;
  if (lower.includes("tutor")) return <BookOpen className="h-3.5 w-3.5" />;
  return <LayoutGrid className="h-3.5 w-3.5" />;
}

interface ExploreFeedProps {
  mode?: "home" | "search";
}

export function ExploreFeed({ mode = "home" }: ExploreFeedProps) {
  const { profile } = useAuth();
  const { lat, lng, area, isGps, loading: locLoading, requestLocation, setManualArea } =
    useLocation();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | ListingType>("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [showAreaPicker, setShowAreaPicker] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<EnrichedListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [smartEnabled, setSmartEnabled] = useState(false);
  const [smartSummary, setSmartSummary] = useState<string | null>(null);
  const [smartLoading, setSmartLoading] = useState(false);

  // Check if Claude Smart Search is configured on server
  useEffect(() => {
    fetch("/api/smart-search")
      .then((r) => r.json())
      .then((data) => setSmartEnabled(Boolean(data?.enabled)))
      .catch(() => setSmartEnabled(false));
  }, []);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      if (!search.trim()) setSmartSummary(null);
    }, 260);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchCategories().then(setCategories);
  }, []);

  const loadListings = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const results = await fetchNearbyListings({
        lat,
        lng,
        radiusKm,
        search: debouncedSearch,
        typeFilter,
        categoryId: selectedCategoryId,
      });
      setListings(results);
    } catch {
      showToast("Could not load nearby listings.", "error");
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    lat,
    lng,
    radiusKm,
    selectedCategoryId,
    showToast,
    typeFilter,
  ]);

  useEffect(() => {
    if (smartSummary) return;
    const t = setTimeout(() => {
      void loadListings();
    }, 0);
    return () => clearTimeout(t);
  }, [loadListings, smartSummary]);

  const visibleCategories = useMemo(() => {
    if (typeFilter === "all") return categories;
    return categories.filter((c) => c.type === typeFilter);
  }, [categories, typeFilter]);

  const handleSmartSearch = async () => {
    if (!search.trim()) return;
    setSmartLoading(true);
    try {
      const res = await fetch("/api/smart-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: search, lat, lng, radiusKm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Smart search failed");
      setSmartSummary(data.summary);
      setListings(data.listings || []);
    } catch {
      showToast("Smart search fell back to normal search.", "info");
      setSmartSummary(null);
    } finally {
      setSmartLoading(false);
    }
  };

  const selectedCategoryName = categories.find(
    (c) => c.id === selectedCategoryId
  )?.name;

  const firstName =
    profile?.full_name?.split(" ")[0] || t.greetingNeighbor;

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Greeting & Location Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {mode === "home" ? (
            <>
              <h1 className="text-xl font-bold text-[#2B2B2B] sm:text-2xl">
                {t.greetingPrefix}, <span className="text-[#8B1E3F]">{firstName}</span> 👋
              </h1>
              <p className="text-xs font-medium text-[#5C5558] sm:text-sm">
                {t.tagline}
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold text-[#2B2B2B]">
                Search <span className="text-[#8B1E3F]">Koratla</span> &amp; nearby
              </h1>
              <p className="text-xs text-[#5C5558]">
                Any item or skill within {radiusKm} km
              </p>
            </>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAreaPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F48FB1]/45 bg-white px-3.5 py-2 text-xs font-semibold text-[#2B2B2B] shadow-2xs hover:bg-[#FFE6EE]/50 cursor-pointer pressable"
          >
            <MapPin className="h-3.5 w-3.5 text-[#8B1E3F]" />
            <span>{area}</span>
            {isGps && (
              <span className="rounded-full bg-[#FFE6EE] px-1.5 py-0.5 text-[10px] text-[#8B1E3F]">
                GPS
              </span>
            )}
          </button>

          {showAreaPicker && (
            <div className="absolute right-0 top-12 z-30 w-64 rounded-2xl border border-[#F48FB1]/40 bg-white p-3 shadow-xl">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-bold text-[#2B2B2B]">
                  Set your location
                </span>
                <button
                  type="button"
                  onClick={() => setShowAreaPicker(false)}
                  className="text-[#5C5558] hover:text-[#8B1E3F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <Button
                type="button"
                variant="soft"
                size="sm"
                className="w-full justify-start"
                onClick={async () => {
                  await requestLocation();
                  setShowAreaPicker(false);
                }}
                disabled={locLoading}
              >
                <Navigation className="h-3.5 w-3.5" />
                {locLoading ? "Detecting GPS..." : "Use my current GPS"}
              </Button>
              <div className="mt-2 max-h-44 space-y-1 overflow-y-auto pt-1">
                {KORATLA_AREAS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setManualArea(a);
                      setShowAreaPicker(false);
                    }}
                    className={`w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-medium hover:bg-[#FFE6EE]/60 cursor-pointer ${
                      area === a
                        ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                        : "text-[#2B2B2B]"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Single Main Search Bar (connected to AI Voice Assistant) */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B1E3F]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && smartEnabled && search.split(" ").length > 3) {
                handleSmartSearch();
              }
            }}
            placeholder={t.searchPlaceholder}
            aria-label="Search nearby items, skills, and properties"
            className="h-12 w-full rounded-2xl border border-[#F48FB1]/50 bg-white pl-11 pr-20 text-sm text-[#2B2B2B] shadow-2xs placeholder:text-[#5C5558]/80 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSmartSummary(null);
              }}
              aria-label="Clear search"
              className="absolute right-11 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5C5558] hover:bg-[#FFE6EE]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("nearnest-open-voice", {
                  detail: search.trim()
                    ? { query: search.trim() }
                    : { autoListen: true },
                })
              );
            }}
            title="Voice Search with AI Assistant"
            aria-label="Voice Search with AI Assistant"
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE6EE] text-[#8B1E3F] hover:bg-[#F48FB1]/40 cursor-pointer"
          >
            <Mic className="h-4 w-4" />
          </button>
        </div>

        {smartEnabled && (
          <Button
            type="button"
            variant="accent"
            className="h-12 shrink-0 px-3.5"
            onClick={handleSmartSearch}
            disabled={smartLoading || !search.trim()}
            title="AI Smart Search"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">
              {smartLoading ? "Thinking..." : "AI Match"}
            </span>
          </Button>
        )}
      </div>

      {smartSummary && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#F48FB1]/50 bg-[#FFE6EE] px-4 py-2.5 text-xs font-medium text-[#8B1E3F]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0" />
            {smartSummary}
          </span>
          <button
            type="button"
            onClick={() => setSmartSummary(null)}
            className="font-bold underline cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}

      {/* Segmented Filter: All / Items / Skills + View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Filter by items or skills"
          className="inline-flex rounded-2xl border border-[#F48FB1]/35 bg-white p-1 shadow-2xs"
        >
          {(
            [
              { id: "all", label: t.all },
              { id: "item", label: t.items },
              { id: "skill", label: t.skills },
            ] as const
          ).map((seg) => (
            <button
              key={seg.id}
              type="button"
              role="tab"
              aria-selected={typeFilter === seg.id}
              onClick={() => {
                setTypeFilter(seg.id);
                setSelectedCategoryId(null);
              }}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                typeFilter === seg.id
                  ? "bg-[#8B1E3F] text-white shadow-2xs"
                  : "text-[#5C5558] hover:text-[#8B1E3F]"
              }`}
            >
              {seg.label}
            </button>
          ))}
        </div>

        {/* List vs Map toggle */}
        <div className="inline-flex rounded-2xl border border-[#F48FB1]/35 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-[#8B1E3F] text-white"
                : "text-[#5C5558] hover:text-[#8B1E3F]"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            {t.listView}
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "map"
                ? "bg-[#8B1E3F] text-white"
                : "text-[#5C5558] hover:text-[#8B1E3F]"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            {t.mapView}
          </button>
        </div>
      </div>

      {/* Category Chips Rail */}
      {visibleCategories.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategoryId === null
                ? "bg-[#8B1E3F] text-white"
                : "border border-[#F48FB1]/40 bg-[#FFE6EE]/55 text-[#8B1E3F] hover:bg-[#FFE6EE]"
            }`}
          >
            All Categories
          </button>
          {visibleCategories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategoryId(active ? null : cat.id)
                }
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#8B1E3F] text-white shadow-xs"
                    : "border border-[#F48FB1]/40 bg-[#FFE6EE]/55 text-[#8B1E3F] hover:bg-[#FFE6EE]"
                }`}
              >
                <CategoryIcon name={cat.name} />
                {cat.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Home quick differentiator banner */}
      {mode === "home" && !debouncedSearch && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F48FB1]/40 bg-white p-4 shadow-[0_4px_20px_-4px_rgba(139,30,63,0.08)] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#8B1E3F] text-white">
              <ShieldCheck className="h-5 w-5 text-[#F48FB1]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">
                {t.earnBannerTitle}
              </p>
              <p className="text-xs text-[#5C5558]">{t.earnBannerSub}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link href="/properties">
              <Button size="sm" variant="soft">
                Properties &amp; Spaces
              </Button>
            </Link>
            <Link href="/requests">
              <Button size="sm" variant="outline">
                Post a Need
              </Button>
            </Link>
            <Link href="/add">
              <Button size="sm" variant="accent">
                <TrendingUp className="h-3.5 w-3.5" />
                Estimate &amp; List Yours
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Near You + Radius Selector */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-[#2B2B2B] sm:text-lg">
            {t.nearYou}
          </h2>
          {!loading && (
            <span className="rounded-full bg-[#FFE6EE] px-2.5 py-0.5 text-xs font-semibold text-[#8B1E3F]">
              {listings.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[#F48FB1]/40 bg-white p-1">
          <span className="pl-2 text-[11px] font-medium text-[#5C5558]">
            {t.within}
          </span>
          {RADIUS_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRadiusKm(r)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                radiusKm === r
                  ? "bg-[#8B1E3F] text-white"
                  : "text-[#5C5558] hover:text-[#8B1E3F]"
              }`}
            >
              {r} km
            </button>
          ))}
        </div>
      </div>

      {/* Main Content: Skeletons / Map / Grid / Empty */}
      {loading ? (
        <SkeletonGrid count={6} />
      ) : listings.length === 0 ? (
        <EmptyState
          title={
            debouncedSearch
              ? `No "${debouncedSearch}" nearby within ${radiusKm} km`
              : selectedCategoryName
              ? `No ${selectedCategoryName.toLowerCase()} nearby yet`
              : "No nearby listings found"
          }
          description={
            radiusKm < 10
              ? "Try expanding your radius to 10 km or list yours and be the first neighbor to earn!"
              : "Be the first in Koratla to list this item or skill and start earning."
          }
          ctaLabel={radiusKm < 10 ? "Expand to 10 km" : "List yours & earn"}
          ctaHref={radiusKm < 10 ? undefined : "/add"}
          onCtaClick={radiusKm < 10 ? () => setRadiusKm(10) : undefined}
        />
      ) : viewMode === "map" ? (
        <DynamicMapView listings={listings} centerLat={lat} centerLng={lng} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
