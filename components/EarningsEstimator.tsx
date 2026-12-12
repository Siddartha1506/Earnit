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
    <div className="rounded-2xl border border-[#F48FB1]/45 bg-[#FFE6EE]/55 p-4 shadow-[0_4px_20px_-4px_rgba(139,30,63,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B1E3F] text-white shadow-xs">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#8B1E3F]">
              Earnings Estimator
            </p>
            <p className="text-sm font-semibold text-[#2B2B2B]">
              Your {selectedLabel} can earn about{" "}
              <span className="text-[#8B1E3F] font-bold">
                {formatRs(monthlyEarnings)}
              </span>{" "}
              per month.
            </p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 shrink-0 text-[#8B1E3F]" />
      </div>

      {interactive && (
        <div className="mt-4 space-y-3 border-t border-[#F48FB1]/35 pt-3">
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
                    ? "bg-[#8B1E3F] text-white"
                    : "bg-white text-[#2B2B2B] border border-[#F48FB1]/40 hover:bg-[#FFF8FA]"
                }`}
              >
                {preset.label} ({formatRs(preset.price)})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[#5C5558]">
                Daily rate (₹)
              </label>
              <input
                type="number"
                min={50}
                step={50}
                value={dailyPrice}
                onChange={(e) => setDailyPrice(Number(e.target.value) || 0)}
                className="mt-1 h-10 w-full rounded-xl border border-[#F48FB1]/45 bg-white px-3 text-sm font-semibold text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#5C5558]">
                Booked days/month: {daysPerMonth}
              </label>
              <input
                type="range"
                min={2}
                max={20}
                value={daysPerMonth}
                onChange={(e) => setDaysPerMonth(Number(e.target.value))}
                className="mt-3 w-full accent-[#8B1E3F]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
