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
    <div className="flex gap-3 rounded-2xl border border-[#F48FB1]/30 bg-[#FFF8FA] p-3">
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
            className="line-clamp-1 text-sm font-semibold text-[#2B2B2B] hover:text-[#8B1E3F]"
          >
            {item.title}
          </Link>
          <button
            type="button"
            onClick={() => onRemove(item.listing_id)}
            aria-label={`Remove ${item.title} from cart`}
            className="rounded-lg p-1 text-[#5C5558] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {hasWithOwner ? (
          <div className="mt-1.5 inline-flex rounded-xl bg-white p-0.5 shadow-xs border border-[#F48FB1]/40">
            <button
              type="button"
              onClick={() => onUpdateOption(item.listing_id, "item_only")}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                item.option === "item_only"
                  ? "bg-[#8B1E3F] text-white"
                  : "text-[#5C5558] hover:text-[#2B2B2B]"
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
                  ? "bg-[#F48FB1] text-[#8B1E3F]"
                  : "text-[#5C5558] hover:text-[#2B2B2B]"
              }`}
            >
              <UserPlus className="h-3 w-3" />
              + Owner ({formatRs(item.price_with_owner)})
            </button>
          </div>
        ) : (
          <p className="mt-1 text-xs font-medium text-[#5C5558]">
            {item.type === "skill" ? "Skill service" : "Item only"} ·{" "}
            {formatRs(dailyRate)}/day
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#2B2B2B]">
            {formatRs(dailyRate)} × {days} {days === 1 ? "day" : "days"} ={" "}
            <span className="text-[#8B1E3F]">{formatRs(lineRental)}</span>
          </span>
          {Number(item.deposit) > 0 && (
            <span className="rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[11px] font-medium text-[#8B1E3F]">
              +{formatRs(item.deposit)} refundable deposit
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
