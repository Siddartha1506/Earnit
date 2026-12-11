"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  Home,
  LayoutDashboard,
  Plus,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { EarnItLogo } from "@/components/EarnItLogo";
import { OnboardingModal } from "@/components/OnboardingModal";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile, configured } = useAuth();
  const { items } = useCart();
  const { t } = useLanguage();

  const isAuthPage = pathname === "/login";

  const navLinks = [
    { href: "/", label: t.navHome, icon: Home },
    { href: "/search", label: t.navSearch, icon: Search },
    { href: "/add", label: t.navAdd, icon: Plus, isPrimary: true },
    { href: "/bookings", label: t.navBookings, icon: CalendarCheck },
    { href: "/profile", label: t.navProfile, icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#1F2937]">
      {!isAuthPage && (
        <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-[#FAFAF7]/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <EarnItLogo size="sm" />

            {/* Desktop navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 md:flex"
            >
              <Link
                href="/"
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/"
                    ? "bg-[#E8F7EF] text-[#0B8047] font-semibold"
                    : "text-[#6B7280] hover:bg-black/5 hover:text-[#1F2937]"
                )}
              >
                {t.navHome}
              </Link>
              <Link
                href="/search"
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/search"
                    ? "bg-[#E8F7EF] text-[#0B8047] font-semibold"
                    : "text-[#6B7280] hover:bg-black/5 hover:text-[#1F2937]"
                )}
              >
                {t.navSearch}
              </Link>
              <Link
                href="/bookings"
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/bookings"
                    ? "bg-[#E8F7EF] text-[#0B8047] font-semibold"
                    : "text-[#6B7280] hover:bg-black/5 hover:text-[#1F2937]"
                )}
              >
                {t.navBookings}
              </Link>
              <Link
                href="/dashboard"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/dashboard"
                    ? "bg-[#E8F7EF] text-[#0B8047] font-semibold"
                    : "text-[#6B7280] hover:bg-black/5 hover:text-[#1F2937]"
                )}
              >
                <LayoutDashboard className="h-4 w-4" />
                Owner Hub
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/add"
                className="hidden items-center gap-1.5 rounded-2xl bg-[#0F9D58] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0B8047] md:inline-flex pressable"
              >
                <Plus className="h-4 w-4" />
                List Item / Skill
              </Link>

              <Link
                href="/cart"
                aria-label={`Cart (${items.length} items)`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-gray-200 bg-white text-[#1F2937] shadow-2xs hover:bg-gray-50 pressable"
              >
                <ShoppingCart className="h-5 w-5" />
                {items.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFB300] px-1 text-[11px] font-bold text-[#1F2937]">
                    {items.length}
                  </span>
                )}
              </Link>

              {user ? (
                <Link
                  href="/profile"
                  className="hidden items-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937] hover:bg-gray-50 md:inline-flex"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0F9D58] text-xs font-bold text-white">
                    {(profile?.full_name || user.email || "E")[0].toUpperCase()}
                  </span>
                  <span className="max-w-[100px] truncate">
                    {profile?.full_name || "Profile"}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="rounded-2xl bg-[#E8F7EF] px-3.5 py-2 text-xs font-semibold text-[#0B8047] hover:bg-[#d5f0e2]"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {!configured && (
            <div className="border-t border-amber-200 bg-[#FFF7E0] px-4 py-1.5 text-center text-xs font-medium text-[#9A6700]">
              Supabase env keys not found in <code>.env.local</code> — add{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to connect live data.
            </div>
          )}
        </header>
      )}

      <main
        className={cn(
          "mx-auto w-full max-w-6xl px-4",
          isAuthPage ? "py-6" : "pb-24 pt-4 md:pb-12"
        )}
      >
        {children}
      </main>

      {/* Mobile bottom navigation */}
      {!isAuthPage && (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/80 bg-white/95 backdrop-blur-md md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              if (item.isPrimary) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    className="flex flex-col items-center justify-center pressable"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F9D58] text-white shadow-md">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="mt-0.5 text-[10px] font-semibold text-[#0F9D58]">
                      {item.label}
                    </span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl py-1.5 transition-colors",
                    active ? "text-[#0F9D58]" : "text-[#6B7280]"
                  )}
                >
                  <Icon
                    className={cn("h-5 w-5", active && "stroke-[2.4]")}
                  />
                  <span
                    className={cn(
                      "mt-0.5 text-[10px]",
                      active ? "font-bold" : "font-medium"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      <OnboardingModal />
    </div>
  );
}
