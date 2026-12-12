import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  onCtaClick?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  ctaLabel,
  ctaHref,
  onCtaClick,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#F48FB1]/50 bg-white px-6 py-12 text-center shadow-[0_4px_20px_-4px_rgba(139,30,63,0.06)]">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE6EE] text-[#8B1E3F]">
        {icon ?? <PackageSearch className="h-7 w-7" />}
      </div>
      <h3 className="text-base font-semibold text-[#2B2B2B]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#5C5558]">{description}</p>
      {ctaLabel && ctaHref && (
        <Link href={ctaHref} className="mt-5">
          <Button>{ctaLabel}</Button>
        </Link>
      )}
      {ctaLabel && !ctaHref && onCtaClick && (
        <Button onClick={onCtaClick} className="mt-5">
          {ctaLabel}
        </Button>
      )}
    </div>
  );
}
