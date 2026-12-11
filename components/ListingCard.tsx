"use client";

import Link from "next/link";
import { MapPin, ShieldCheck, Star, UserPlus, Wrench, Package } from "lucide-react";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import { formatDistance, formatRs } from "@/lib/format";
import { useLanguage } from "@/hooks/useLanguage";
import type { EnrichedListing } from "@/types/database";

interface ListingCardProps {
  listing: EnrichedListing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { t } = useLanguage();
  const hasWithOwner =
    listing.price_with_owner !== null &&
    listing.price_with_owner !== undefined &&
    Number(listing.price_with_owner) > 0;

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group block overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_4px_18px_-4px_rgba(31,41,55,0.07)] transition-all hover:-translate-y-0.5 hover:shadow-md pressable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D58]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        <img
          src={listing.photo_url || FALLBACK_LISTING_IMAGE}
          alt={listing.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top-left type pill */}
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#1F2937] shadow-sm backdrop-blur-sm">
          {listing.type === "skill" ? (
            <Wrench className="h-3 w-3 text-[#0F9D58]" />
          ) : (
            <Package className="h-3 w-3 text-[#0F9D58]" />
          )}
          {listing.type === "skill" ? "Skill" : "Item"}
        </span>

        {/* Top-right Trust Shield mini badge */}
        <span
          title={t.trustProtected}
          className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#0F9D58]/95 px-2 py-1 text-[11px] font-semibold text-white shadow-sm"
        >
          <ShieldCheck className="h-3 w-3" />
          <span className="hidden sm:inline">{t.trustProtected}</span>
        </span>

        {/* Bottom-left "With owner" tag if price_with_owner exists */}
        {hasWithOwner && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#FFB300] px-2.5 py-1 text-[11px] font-bold text-[#1F2937] shadow-sm">
            <UserPlus className="h-3 w-3" />
            {t.withOwnerBadge} · {formatRs(listing.price_with_owner)}
          </span>
        )}
      </div>

      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-semibold text-[#1F2937] sm:text-base">
            {listing.title}
          </h3>
          {listing.avg_rating ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-[#FFF7E0] px-1.5 py-0.5 text-xs font-semibold text-[#9A6700]">
              <Star className="h-3 w-3 fill-[#FFB300] text-[#FFB300]" />
              {listing.avg_rating.toFixed(1)}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded-lg bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-[#6B7280]">
              New
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center gap-1 text-xs text-[#6B7280]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F9D58]" />
          <span className="truncate">
            {listing.distance_km !== undefined
              ? formatDistance(listing.distance_km)
              : listing.area || "Koratla"}
          </span>
          {listing.area && listing.distance_km !== undefined && (
            <span className="truncate text-gray-400">· {listing.area}</span>
          )}
        </div>

        <div className="mt-3 flex items-baseline justify-between border-t border-gray-50 pt-2.5">
          <div>
            <span className="text-base font-bold text-[#0F9D58]">
              {formatRs(listing.price_per_day)}
            </span>
            <span className="text-xs text-[#6B7280]">/day</span>
          </div>
          {Number(listing.deposit) > 0 && (
            <span className="text-[11px] font-medium text-[#6B7280]">
              Deposit {formatRs(listing.deposit)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
