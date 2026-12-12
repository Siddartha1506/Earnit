import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      "flex h-11 w-full rounded-2xl border border-[#F48FB1]/45 bg-white px-4 py-2 text-sm text-[#2B2B2B] placeholder:text-[#5C5558]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E3F] focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
