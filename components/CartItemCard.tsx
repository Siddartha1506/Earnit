"use client";

import Link from "next/link";
import { Trash2, UserPlus, Package } from "lucide-react";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import { formatRs } from "@/lib/format";
import type { BookingOption, CartItem } from "@/types/database";

interface CartItemCardProps {
  item: CartItem;
  days: number;
  onRemove: (listingId: string) => void;
  onUpdateOption: (listingId: string, option: BookingOption) => void;
}

export function CartItemCard({
  item,
  days,
  onRemove,
  onUpdateOption,
}: CartItemCardProps) {
  const hasWithOwner =
    item.price_with_owner !== null &&
    item.price_with_owner !== undefined &&
    Number(item.price_with_owner) > 0;

  const dailyRate =
    item.option === "item_with_owner" && hasWithOwner
      ? Number(item.price_with_owner)
      : Number(item.price_per_day);

  const lineRental = dailyRate * days;

  return (
    <div className="flex gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-3">
      <Link href={`/listings/${item.listing_id}`} className="shrink-0">
        <img
          src={item.photo_url || FALLBACK_LISTING_IMAGE}
          alt={item.title}
          className="h-20 w-20 rounded-xl object-cover"
        />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/listings/${item.listing_id}`}
            className="line-clamp-1 text-sm font-semibold text-[#1F2937] hover:text-[#0F9D58]"
          >
            {item.title}
          </Link>
          <button
            type="button"
            onClick={() => onRemove(item.listing_id)}
            aria-label={`Remove ${item.title} from cart`}
            className="rounded-lg p-1 text-gray-400 hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Option switcher right inside cart */}
        {hasWithOwner ? (
          <div className="mt-1.5 inline-flex rounded-xl bg-white p-0.5 shadow-xs border border-gray-200">
            <button
              type="button"
              onClick={() => onUpdateOption(item.listing_id, "item_only")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                item.option === "item_only"
                  ? "bg-[#0F9D58] text-white"
                  : "text-[#6B7280] hover:text-[#1F2937]"
              }`}
            >
              <Package className="h-3 w-3" />
              Only ({formatRs(item.price_per_day)})
            </button>
            <button
              type="button"
              onClick={() => onUpdateOption(item.listing_id, "item_with_owner")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                item.option === "item_with_owner"
                  ? "bg-[#FFB300] text-[#1F2937]"
                  : "text-[#6B7280] hover:text-[#1F2937]"
              }`}
            >
              <UserPlus className="h-3 w-3" />
              + Owner ({formatRs(item.price_with_owner)})
            </button>
          </div>
        ) : (
          <p className="mt-1 text-xs font-medium text-[#6B7280]">
            {item.type === "skill" ? "Skill service" : "Item only"} ·{" "}
            {formatRs(dailyRate)}/day
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#1F2937]">
            {formatRs(dailyRate)} × {days} {days === 1 ? "day" : "days"} ={" "}
            <span className="text-[#0F9D58]">{formatRs(lineRental)}</span>
          </span>
          {Number(item.deposit) > 0 && (
            <span className="rounded-full bg-[#E8F7EF] px-2 py-0.5 text-[11px] font-medium text-[#0B8047]">
              +{formatRs(item.deposit)} refundable deposit
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
