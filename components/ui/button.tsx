import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F9D58] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 pressable cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#0F9D58] text-white shadow-sm hover:bg-[#0B8047]",
        accent:
          "bg-[#FFB300] text-[#1F2937] shadow-sm hover:bg-[#e5a100]",
        outline:
          "border border-gray-200 bg-white text-[#1F2937] hover:bg-gray-50",
        soft:
          "bg-[#E8F7EF] text-[#0B8047] hover:bg-[#d5f0e2]",
        ghost:
          "text-[#1F2937] hover:bg-black/5",
        destructive:
          "bg-[#DC2626] text-white hover:bg-[#b91c1c]",
      },
      size: {
        default: "h-11 px-5 py-2.5",
        sm: "h-9 rounded-xl px-3.5 text-xs",
        lg: "h-12 rounded-2xl px-6 text-base",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { buttonVariants };
