import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#FFE6EE] text-[#8B1E3F]",
        amber: "bg-[#F48FB1]/30 text-[#8B1E3F] border border-[#F48FB1]/50",
        neutral: "bg-[#FFF5F8] text-[#5C5558] border border-[#F48FB1]/25",
        danger: "bg-red-50 text-[#DC2626]",
        solidGreen: "bg-[#8B1E3F] text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
