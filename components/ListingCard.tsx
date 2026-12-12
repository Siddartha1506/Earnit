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
      className="group block overflow-hidden rounded-2xl border border-[#F48FB1]/25 bg-white shadow-[0_4px_18px_-4px_rgba(139,30,63,0.08)] transition-all hover:-translate-y-0.5 hover:border-[#F48FB1]/60 hover:shadow-[0_8px_24px_-4px_rgba(139,30,63,0.14)] pressable focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E3F]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF5F8]">
        <img
          src={listing.photo_url || FALLBACK_LISTING_IMAGE}
          alt={listing.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top-left type pill */}
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#2B2B2B] shadow-sm backdrop-blur-sm">
          {listing.type === "skill" ? (
            <Wrench className="h-3 w-3 text-[#8B1E3F]" />
          ) : (
            <Package className="h-3 w-3 text-[#8B1E3F]" />
          )}
          {listing.type === "skill" ? "Skill" : "Item"}
        </span>

        {/* Top-right Trust Shield mini badge */}
        <span
          title={t.trustProtected}
          className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#8B1E3F]/95 px-2 py-1 text-[11px] font-semibold text-white shadow-sm"
        >
          <ShieldCheck className="h-3 w-3 text-[#F48FB1]" />
          <span className="hidden sm:inline">{t.trustProtected}</span>
        </span>

        {/* Bottom-left "With owner" tag if price_with_owner exists */}
        {hasWithOwner && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#FFE6EE] px-2.5 py-1 text-[11px] font-bold text-[#8B1E3F] shadow-sm border border-[#F48FB1]/50">
            <UserPlus className="h-3 w-3" />
            {t.withOwnerBadge} · {formatRs(listing.price_with_owner)}
          </span>
        )}
      </div>

      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-semibold text-[#2B2B2B] sm:text-base">
            {listing.title}
          </h3>
          {listing.avg_rating ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-[#FFE6EE] px-1.5 py-0.5 text-xs font-semibold text-[#8B1E3F]">
              <Star className="h-3 w-3 fill-[#8B1E3F] text-[#8B1E3F]" />
              {listing.avg_rating.toFixed(1)}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded-lg bg-[#FFF5F8] px-1.5 py-0.5 text-[11px] font-medium text-[#5C5558]">
              New
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center gap-1 text-xs text-[#5C5558]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
          <span className="truncate">
            {listing.distance_km !== undefined
              ? formatDistance(listing.distance_km)
              : listing.area || "Koratla"}
          </span>
          {listing.area && listing.distance_km !== undefined && (
            <span className="truncate text-[#5C5558]/70">· {listing.area}</span>
          )}
        </div>

        <div className="mt-3 flex items-baseline justify-between border-t border-[#FFE6EE] pt-2.5">
          <div>
            <span className="text-base font-bold text-[#8B1E3F]">
              {formatRs(listing.price_per_day)}
            </span>
            <span className="text-xs text-[#5C5558]">/day</span>
          </div>
          {Number(listing.deposit) > 0 && (
            <span className="text-[11px] font-medium text-[#5C5558]">
              Deposit {formatRs(listing.deposit)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
