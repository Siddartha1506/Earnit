"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  Home,
  LayoutDashboard,
  Plus,
  Repeat,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  User,
} from "lucide-react";
import { EarnItLogo } from "@/components/EarnItLogo";
import { OnboardingModal } from "@/components/OnboardingModal";
import { VoiceAssistant } from "@/components/VoiceAssistant";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useLanguage } from "@/hooks/useLanguage";
import { useToast } from "@/hooks/useToast";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { getNotifications, markNotificationsRead } from "@/lib/ecosystem";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types/database";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile, configured, isDemoMode, enterDemoAccount } = useAuth();
  const { items } = useCart();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    const sync = () => {
      const all = getNotifications();
      if (!user) {
        setNotifications(all.slice(0, 6));
      } else {
        setNotifications(
          all.filter(
            (n) =>
              n.user_id === user.id ||
              (profile?.role === "admin" && n.role_target === "admin")
          )
        );
      }
    };
    const tmr = setTimeout(sync, 0);
    window.addEventListener("earnit-ecosystem-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(tmr);
      window.removeEventListener("earnit-ecosystem-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [profile?.role, user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const isAuthPage = pathname === "/login";

  const navLinks = [
    { href: "/", label: t.navHome, icon: Home },
    { href: "/properties", label: "Spaces", icon: Search },
    { href: "/add", label: t.navAdd, icon: Plus, isPrimary: true },
    { href: "/bookings", label: t.navBookings, icon: CalendarCheck },
    { href: "/profile", label: t.navProfile, icon: User },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8FA] text-[#2B2B2B]">
      {!isAuthPage && (
        <header className="sticky top-0 z-40 border-b border-[#F48FB1]/30 bg-white/95 backdrop-blur-md">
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
                    ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                {t.navHome}
              </Link>
              <Link
                href="/properties"
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/properties")
                    ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                Properties &amp; Spaces
              </Link>
              <Link
                href="/bookings"
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                  pathname === "/bookings"
                    ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                {t.navBookings}
              </Link>
              <Link
                href="/requests"
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/requests"
                    ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Requests
              </Link>
              <Link
                href="/delivery"
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/delivery")
                    ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                <Truck className="h-3.5 w-3.5" />
                Ikshana Go
              </Link>
              <Link
                href="/dashboard"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/dashboard"
                    ? "bg-[#FFE6EE] text-[#8B1E3F] font-semibold"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                <LayoutDashboard className="h-4 w-4" />
                Owner Hub
              </Link>
              <Link
                href="/admin/delivery"
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-[#FFE6EE] text-[#8B1E3F]"
                    : "text-[#5C5558] hover:bg-[#FFE6EE]/50 hover:text-[#8B1E3F]"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    if (!notifOpen && unreadCount > 0) {
                      markNotificationsRead(user?.id);
                    }
                  }}
                  aria-label="Notifications"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F48FB1]/40 bg-white text-[#8B1E3F] shadow-2xs hover:bg-[#FFE6EE]/50 pressable cursor-pointer"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#8B1E3F] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-[#F48FB1]/35 bg-white p-3 shadow-xl sm:w-80">
                    <div className="mb-2 flex items-center justify-between border-b border-[#FFE6EE] pb-2">
                      <span className="text-xs font-bold text-[#2B2B2B]">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationsRead(user?.id);
                          setNotifOpen(false);
                        }}
                        className="text-[11px] font-semibold text-[#8B1E3F] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#5C5558]">
                        No notifications yet.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-2 overflow-y-auto">
                        {notifications.slice(0, 8).map((n) => (
                          <Link
                            key={n.id}
                            href={n.link}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl bg-[#FFF8FA] p-2.5 hover:bg-[#FFE6EE]/70"
                          >
                            <p className="text-xs font-bold text-[#2B2B2B]">
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#5C5558]">
                              {n.message}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <Link
                href="/add"
                className="hidden items-center gap-1.5 rounded-2xl bg-[#8B1E3F] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#6E1631] md:inline-flex pressable"
              >
                <Plus className="h-4 w-4" />
                List Item / Skill
              </Link>

              <Link
                href="/cart"
                aria-label={`Cart (${items.length} items)`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F48FB1]/40 bg-white text-[#8B1E3F] shadow-2xs hover:bg-[#FFE6EE]/50 pressable"
              >
                <ShoppingCart className="h-5 w-5" />
                {items.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F48FB1] px-1 text-[11px] font-bold text-[#8B1E3F]">
                    {items.length}
                  </span>
                )}
              </Link>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    const isCurrentlyRamesh =
                      profile?.id === DEMO_PROFILES.ramesh.id;
                    const nextProfile = isCurrentlyRamesh
                      ? DEMO_PROFILES.suresh
                      : DEMO_PROFILES.ramesh;
                    const nextEmail = isCurrentlyRamesh
                      ? "suresh@earnit.demo"
                      : "ramesh@earnit.demo";
                    enterDemoAccount(nextProfile, nextEmail);
                    showToast(
                      `Switched to ${nextProfile.full_name}`,
                      "success"
                    );
                  }}
                  title="Switch Demo Role (Customer ↔ Owner)"
                  className="inline-flex items-center gap-1 rounded-2xl border border-[#F48FB1]/50 bg-[#FFE6EE] px-2.5 py-1.5 text-[11px] font-bold text-[#8B1E3F] hover:bg-[#fbd4e1] cursor-pointer pressable"
                >
                  <Repeat className="h-3.5 w-3.5" />
                  <span>
                    {profile?.id === DEMO_PROFILES.ramesh.id
                      ? "Switch → Suresh"
                      : "Switch → Ramesh"}
                  </span>
                </button>
              )}

              {user ? (
                <Link
                  href="/profile"
                  className="hidden items-center gap-2 rounded-2xl border border-[#F48FB1]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:bg-[#FFE6EE]/40 md:inline-flex"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B1E3F] text-xs font-bold text-white">
                    {(profile?.full_name || user.email || "R")[0].toUpperCase()}
                  </span>
                  <span className="max-w-[100px] truncate">
                    {profile?.full_name || "Profile"}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="rounded-2xl bg-[#FFE6EE] px-3.5 py-2 text-xs font-semibold text-[#8B1E3F] hover:bg-[#fbd4e1]"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {!configured && (
            <div className="border-t border-[#F48FB1]/40 bg-[#FFE6EE] px-4 py-1.5 text-center text-xs font-medium text-[#8B1E3F]">
              Supabase env keys not found in <code>.env.local</code> — add{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to connect live data.
            </div>
          )}
        </header>
      )}

      <main
        className={cn(
          "mx-auto w-full max-w-6xl flex-1 px-4",
          isAuthPage ? "py-6" : "pb-8 pt-4"
        )}
      >
        {children}
      </main>

      {!isAuthPage && (
        <footer className="mt-auto bg-[#8B1E3F] text-white pb-20 md:pb-0">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-base font-bold tracking-tight">
                Rent <span className="text-[#F48FB1]">tree</span>
              </p>
              <p className="text-xs text-[#FFE6EE]">
                Rent it • Earn from it · Local Rentals, Skills &amp; Spaces
              </p>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-[#FFE6EE]">
              <Link href="/" className="hover:text-[#F48FB1] transition-colors">
                Explore
              </Link>
              <Link href="/requests" className="hover:text-[#F48FB1] transition-colors">
                Reverse Search
              </Link>
              <Link href="/delivery" className="hover:text-[#F48FB1] transition-colors">
                Ikshana Go
              </Link>
              <Link href="/dashboard" className="hover:text-[#F48FB1] transition-colors">
                Owner Hub
              </Link>
              <Link href="/admin/delivery" className="hover:text-[#F48FB1] transition-colors">
                Admin
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile bottom navigation */}
      {!isAuthPage && (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#F48FB1]/30 bg-white/95 backdrop-blur-md md:hidden"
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
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B1E3F] text-white shadow-md">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="mt-0.5 text-[10px] font-semibold text-[#8B1E3F]">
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
                    active ? "text-[#8B1E3F]" : "text-[#5C5558]"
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
      <VoiceAssistant />
    </div>
  );
}
