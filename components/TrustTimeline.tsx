"use client";

import { Camera, CheckCircle2, RotateCcw, ShieldCheck, Wallet } from "lucide-react";
import { formatRs } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BookingItemStatus, ConditionPhoto } from "@/types/database";

interface TrustTimelineProps {
  status: BookingItemStatus;
  deposit: number;
  photos?: ConditionPhoto[];
  compact?: boolean;
}

export function TrustTimeline({
  status,
  deposit,
  photos = [],
  compact = false,
}: TrustTimelineProps) {
  const handoverPhoto = photos.find((p) => p.stage === "handover");
  const returnPhoto = photos.find((p) => p.stage === "return");

  const isDeclinedOrCancelled = status === "declined" || status === "cancelled";

  const step1Done = !isDeclinedOrCancelled;
  const step2Done =
    status === "handed_over" || status === "returned" || Boolean(handoverPhoto);
  const step3Done = status === "returned" || Boolean(returnPhoto);
  const step4Done = status === "returned" || Boolean(returnPhoto);

  const steps = [
    {
      label: "Deposit held",
      sub:
        Number(deposit) > 0
          ? isDeclinedOrCancelled
            ? "Released"
            : `${formatRs(deposit)} held safely`
          : "Protected",
      done: step1Done,
      active: status === "pending" || status === "accepted",
      icon: ShieldCheck,
    },
    {
      label: "Handover photo",
      sub: handoverPhoto ? "Photo verified" : "Owner snaps at pickup",
      done: step2Done,
      active: status === "accepted" && !step2Done,
      icon: Camera,
      photoUrl: handoverPhoto?.photo_url,
    },
    {
      label: "Return photo",
      sub: returnPhoto ? "Condition verified" : "Snapped on return",
      done: step3Done,
      active: status === "handed_over" && !step3Done,
      icon: RotateCcw,
      photoUrl: returnPhoto?.photo_url,
    },
    {
      label: "Deposit refunded",
      sub: step4Done ? "Refunded" : "Auto-refund on return",
      done: step4Done,
      active: false,
      icon: Wallet,
    },
  ];

  return (
    <div className="rounded-2xl border border-[#0F9D58]/20 bg-[#E8F7EF]/45 p-3.5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0B8047]">
          <ShieldCheck className="h-4 w-4 text-[#0F9D58]" />
          Trust Shield Protection
        </div>
        {isDeclinedOrCancelled ? (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-[#DC2626]">
            {status === "declined" ? "Declined" : "Cancelled"}
          </span>
        ) : step4Done ? (
          <span className="rounded-full bg-[#0F9D58] px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Deposit Refunded
          </span>
        ) : (
          <span className="rounded-full bg-[#FFF7E0] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6700]">
            Held Safely
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div key={step.label} className="relative flex flex-col items-center text-center">
              {/* Connector line */}
              {idx < steps.length - 1 && (
                <div
                  className={cn(
                    "absolute left-1/2 top-4 h-0.5 w-full",
                    step.done ? "bg-[#0F9D58]" : "bg-gray-200"
                  )}
                  aria-hidden="true"
                />
              )}

              <div
                className={cn(
                  "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors",
                  step.done
                    ? "border-[#0F9D58] bg-[#0F9D58] text-white"
                    : step.active
                    ? "border-[#FFB300] bg-[#FFF7E0] text-[#9A6700]"
                    : "border-gray-200 bg-white text-gray-400"
                )}
              >
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
              </div>

              <span className="mt-1.5 text-[11px] font-semibold leading-tight text-[#1F2937]">
                {step.label}
              </span>
              {!compact && (
                <span className="mt-0.5 text-[10px] leading-tight text-[#6B7280]">
                  {step.sub}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {(handoverPhoto || returnPhoto) && (
        <div className="mt-3 flex flex-wrap gap-2.5 border-t border-[#0F9D58]/15 pt-3">
          {handoverPhoto && (
            <a
              href={handoverPhoto.photo_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl bg-white p-1.5 pr-3 shadow-xs hover:bg-gray-50"
            >
              <img
                src={handoverPhoto.photo_url}
                alt="Handover condition"
                className="h-9 w-9 rounded-lg object-cover"
              />
              <div className="text-left">
                <p className="text-[11px] font-semibold text-[#1F2937]">
                  Handover photo
                </p>
                <p className="text-[10px] text-[#0F9D58]">View proof</p>
              </div>
            </a>
          )}
          {returnPhoto && (
            <a
              href={returnPhoto.photo_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl bg-white p-1.5 pr-3 shadow-xs hover:bg-gray-50"
            >
              <img
                src={returnPhoto.photo_url}
                alt="Return condition"
                className="h-9 w-9 rounded-lg object-cover"
              />
              <div className="text-left">
                <p className="text-[11px] font-semibold text-[#1F2937]">
                  Return photo
                </p>
                <p className="text-[10px] text-[#0F9D58]">View proof</p>
              </div>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
