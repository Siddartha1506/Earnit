"use client";

import { CheckCircle2, Clock, Truck, XCircle } from "lucide-react";
import { DELIVERY_STAGES_ORDER } from "@/lib/ecosystem";
import { cn } from "@/lib/utils";
import type { DeliveryStage } from "@/types/database";

interface DeliveryTrackerProps {
  stage: DeliveryStage;
  compact?: boolean;
}

export function DeliveryTracker({ stage, compact = false }: DeliveryTrackerProps) {
  if (stage === "cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
        <XCircle className="h-4 w-4 shrink-0" />
        Delivery Cancelled
      </div>
    );
  }

  const currentIdx = DELIVERY_STAGES_ORDER.findIndex((s) => s.stage === stage);

  return (
    <div className="rounded-2xl border border-[#F48FB1]/35 bg-[#FFF8FA] p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#8B1E3F]">
          <Truck className="h-4 w-4 text-[#8B1E3F]" />
          Ikshana Go Live Tracking
        </span>
        <span className="rounded-full bg-[#FFE6EE] px-2.5 py-0.5 text-[11px] font-bold text-[#8B1E3F]">
          {DELIVERY_STAGES_ORDER[currentIdx]?.label || "In Progress"}
        </span>
      </div>

      {compact ? (
        <div className="grid grid-cols-9 gap-1">
          {DELIVERY_STAGES_ORDER.map((step, idx) => {
            const done = idx <= currentIdx;
            return (
              <div key={step.stage} className="flex flex-col items-center">
                <div
                  title={step.label}
                  className={cn(
                    "h-2 w-full rounded-full transition-colors",
                    done ? "bg-[#8B1E3F]" : "bg-[#F48FB1]/30"
                  )}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-9 sm:gap-1">
          {DELIVERY_STAGES_ORDER.map((step, idx) => {
            const done = idx <= currentIdx;
            const active = idx === currentIdx;
            return (
              <div
                key={step.stage}
                className="flex flex-col items-center text-center"
              >
                <div
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold",
                    done
                      ? "border-[#8B1E3F] bg-[#8B1E3F] text-white"
                      : active
                      ? "border-[#F48FB1] bg-[#FFE6EE] text-[#8B1E3F]"
                      : "border-[#F48FB1]/35 bg-white text-[#5C5558]/60"
                  )}
                >
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : active ? (
                    <Clock className="h-3 w-3" />
                  ) : (
                    idx + 1
                  )}
                </div>
                <span
                  className={cn(
                    "mt-1 text-[10px] leading-tight",
                    done
                      ? "font-semibold text-[#2B2B2B]"
                      : "text-[#5C5558]"
                  )}
                >
                  {step.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
