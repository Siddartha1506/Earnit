"use client";

import { useState } from "react";
import { Sparkles, TrendingUp } from "lucide-react";
import { formatRs } from "@/lib/format";

interface EarningsEstimatorProps {
  initialItem?: string;
  initialPrice?: number;
  interactive?: boolean;
}

const PRESETS = [
  { label: "DSLR Camera", price: 900 },
  { label: "Hatchback Car", price: 1500 },
  { label: "Party Speaker", price: 700 },
  { label: "Power Drill", price: 350 },
];

export function EarningsEstimator({
  initialItem = "camera",
  initialPrice = 900,
  interactive = false,
}: EarningsEstimatorProps) {
  const [selectedLabel, setSelectedLabel] = useState(initialItem);
  const [dailyPrice, setDailyPrice] = useState(initialPrice);
  const [daysPerMonth, setDaysPerMonth] = useState(8);

  const monthlyEarnings = Math.max(0, Number(dailyPrice || 0)) * daysPerMonth;

  return (
    <div className="rounded-2xl border border-[#FFB300]/35 bg-gradient-to-br from-[#FFF7E0] via-white to-[#E8F7EF]/60 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F9D58] text-white shadow-xs">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0B8047]">
              Earnings Estimator
            </p>
            <p className="text-sm font-semibold text-[#1F2937]">
              Your {selectedLabel} can earn about{" "}
              <span className="text-[#0F9D58] font-bold">
                {formatRs(monthlyEarnings)}
              </span>{" "}
              per month.
            </p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 shrink-0 text-[#FFB300]" />
      </div>

      {interactive && (
        <div className="mt-4 space-y-3 border-t border-amber-200/50 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSelectedLabel(preset.label.toLowerCase());
                  setDailyPrice(preset.price);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedLabel === preset.label.toLowerCase()
                    ? "bg-[#0F9D58] text-white"
                    : "bg-white text-[#1F2937] border border-gray-200 hover:bg-gray-50"
                }`}
              >
                {preset.label} ({formatRs(preset.price)})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[#6B7280]">
                Daily rate (₹)
              </label>
              <input
                type="number"
                min={50}
                step={50}
                value={dailyPrice}
                onChange={(e) => setDailyPrice(Number(e.target.value) || 0)}
                className="mt-1 h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#0F9D58]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B7280]">
                Booked days/month: {daysPerMonth}
              </label>
              <input
                type="range"
                min={2}
                max={20}
                value={daysPerMonth}
                onChange={(e) => setDaysPerMonth(Number(e.target.value))}
                className="mt-3 w-full accent-[#0F9D58]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
