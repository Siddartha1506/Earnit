import Link from "next/link";
import { cn } from "@/lib/utils";

interface EarnItLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  href?: string;
  className?: string;
}

export function EarnItLogo({
  size = "md",
  showTagline = false,
  href = "/",
  className,
}: EarnItLogoProps) {
  const iconDimensions =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const textSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";

  const content = (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-2xl bg-[#0F9D58] shadow-sm",
          iconDimensions
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 40 40"
          className="h-3/4 w-3/4"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M11 12h13M11 18h12M14.5 12c3.5 0 5.5 2 5.5 5.5s-2 5.5-5.5 5.5H11l10 9.5"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27 15l5-5m0 0h-4m4 0v4"
            stroke="#FFB300"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={cn("font-bold tracking-tight text-[#1F2937]", textSize)}>
          Earn<span className="text-[#0F9D58]">It</span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-medium text-[#6B7280]">
            Turn What You Have Into What You Earn
          </span>
        )}
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex focus-visible:outline-none">
      {content}
    </Link>
  );
}
