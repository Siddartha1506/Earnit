import Link from "next/link";
import { cn } from "@/lib/utils";

interface RentTreeLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  href?: string;
  className?: string;
}

export function RentTreeLogo({
  size = "md",
  showTagline = false,
  href = "/",
  className,
}: RentTreeLogoProps) {
  const iconDimensions =
    size === "lg" ? "h-14 w-14" : size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const textSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";

  const content = (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-2xl bg-white border border-[#F48FB1]/45 shadow-xs p-1",
          iconDimensions
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Upper R stem & bowl in Deep Berry with house roof negative space */}
          <path
            d="M14 48V15c0-2.5 2-4.5 4.5-4.5h17.5c8.8 0 14.5 5.2 14.5 12.8 0 5-2.8 9-7.5 11L32.8 25a3.2 3.2 0 0 0-4.3 0L19 33.8V48h-5z"
            fill="#8B1E3F"
          />
          {/* 4-pane house window in Deep Berry */}
          <rect x="27" y="29" width="3.8" height="3.8" rx="0.6" fill="#8B1E3F" />
          <rect x="32.4" y="29" width="3.8" height="3.8" rx="0.6" fill="#8B1E3F" />
          <rect x="27" y="34.4" width="3.8" height="3.8" rx="0.6" fill="#8B1E3F" />
          <rect x="32.4" y="34.4" width="3.8" height="3.8" rx="0.6" fill="#8B1E3F" />
          {/* Curved return-arrow lower leg in Soft Pink */}
          <path
            d="M35 39h9.5c4 0 7 3 7 6.8 0 4-3.2 7.2-7.4 7.2-4.7 0-8.8-2.6-11.8-6.6l-3.4 2.6V40.5h8.8l-2.4 2.1c2 2.4 4.8 3.9 8.2 3.9 1.8 0 3.1-1.1 3.1-2.6 0-1.5-1.2-2.6-2.9-2.6H35V39z"
            fill="#F48FB1"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={cn("font-bold tracking-tight text-[#2B2B2B]", textSize)}>
          Rent <span className="text-[#8B1E3F]">tree</span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-medium text-[#5C5558]">
            Rent it • Earn from it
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

export { RentTreeLogo as EarnItLogo };
