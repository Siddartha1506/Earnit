"use client";

import { Check, Package, UserCheck } from "lucide-react";
import { formatRs } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingOption } from "@/types/database";

interface OptionSelectorProps {
  type: "item" | "skill";
  pricePerDay: number;
  priceWithOwner: number | null;
  value: BookingOption;
  onChange: (option: BookingOption) => void;
  ownerName?: string | null;
}

export function OptionSelector({
  type,
  pricePerDay,
  priceWithOwner,
  value,
  onChange,
  ownerName,
}: OptionSelectorProps) {
  const hasWithOwner =
    priceWithOwner !== null &&
    priceWithOwner !== undefined &&
    Number(priceWithOwner) > 0;

  const baseLabel = type === "skill" ? "Service only" : "Item only";
  const withOwnerLabel =
    type === "skill" ? "Full setup + Expert" : "Item + Owner";

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
        Choose how you want to book
      </p>
      <div
        className={cn(
          "grid gap-3",
          hasWithOwner ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
        )}
      >
        <button
          type="button"
          onClick={() => onChange("item_only")}
          className={cn(
            "relative flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all pressable cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D58]",
            value === "item_only"
              ? "border-[#0F9D58] bg-[#E8F7EF]/60 shadow-sm"
              : "border-gray-200 bg-white hover:border-gray-300"
          )}
        >
          <div
            className={cn(
              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              value === "item_only"
                ? "bg-[#0F9D58] text-white"
                : "bg-gray-100 text-[#6B7280]"
            )}
          >
            <Package className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#1F2937]">
                {baseLabel}
              </span>
              {value === "item_only" && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F9D58] text-white">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <p className="mt-1 text-base font-bold text-[#0F9D58]">
              {formatRs(pricePerDay)}
              <span className="text-xs font-normal text-[#6B7280]">/day</span>
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {type === "skill"
                ? "Standard booking rate"
                : "Pick up and use it yourself"}
            </p>
          </div>
        </button>

        {hasWithOwner && (
          <button
            type="button"
            onClick={() => onChange("item_with_owner")}
            className={cn(
              "relative flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all pressable cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D58]",
              value === "item_with_owner"
                ? "border-[#0F9D58] bg-[#FFF7E0]/70 shadow-sm"
                : "border-gray-200 bg-white hover:border-gray-300"
            )}
          >
            <div
              className={cn(
                "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                value === "item_with_owner"
                  ? "bg-[#FFB300] text-[#1F2937]"
                  : "bg-[#FFF7E0] text-[#9A6700]"
              )}
            >
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1F2937]">
                  {withOwnerLabel}
                </span>
                {value === "item_with_owner" && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F9D58] text-white">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
              <p className="mt-1 text-base font-bold text-[#0F9D58]">
                {formatRs(priceWithOwner)}
                <span className="text-xs font-normal text-[#6B7280]">/day</span>
              </p>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                {ownerName
                  ? `${ownerName} operates & assists`
                  : "Owner operates or sets up for you"}
              </p>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
