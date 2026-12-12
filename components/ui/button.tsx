import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E3F] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 pressable cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#8B1E3F] text-white shadow-sm hover:bg-[#6E1631]",
        accent:
          "bg-[#F48FB1] text-[#8B1E3F] shadow-sm hover:bg-[#ee7aa1]",
        outline:
          "border border-[#F48FB1]/45 bg-white text-[#2B2B2B] hover:bg-[#FFE6EE]/50",
        soft:
          "bg-[#FFE6EE] text-[#8B1E3F] hover:bg-[#fbd4e1]",
        ghost:
          "text-[#2B2B2B] hover:bg-[#FFE6EE]/60",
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
