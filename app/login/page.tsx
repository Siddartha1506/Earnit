"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Car,
  Camera,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Zap,
} from "lucide-react";
import { EarnItLogo } from "@/components/EarnItLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

type AuthMode = "signin" | "signup";
type AuthChannel = "email" | "phone";

interface DemoAccount {
  key: string;
  email: string;
  profile: Profile;
  roleLabel: string;
  icon: typeof User;
}

const DEMO_PASSWORD = "EarnItDemo123!";

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    key: "suresh",
    email: "suresh@earnit.demo",
    profile: DEMO_PROFILES.suresh,
    roleLabel: "Customer · Book cars & speakers",
    icon: User,
  },
  {
    key: "ramesh",
    email: "ramesh@earnit.demo",
    profile: DEMO_PROFILES.ramesh,
    roleLabel: "Owner · Swift Car + Driver",
    icon: Car,
  },
  {
    key: "priya",
    email: "priya@earnit.demo",
    profile: DEMO_PROFILES.priya,
    roleLabel: "Owner · DSLR & Photography",
    icon: Camera,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { enterDemoAccount, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [channel, setChannel] = useState<AuthChannel>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+91");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingKey, setDemoLoadingKey] = useState<string | null>(null);

  const handleOneTapDemo = async (demo: DemoAccount) => {
    const supabase = getSupabaseBrowserClient();
    setDemoLoadingKey(demo.key);

    if (supabase) {
      try {
        // 1. Try real Supabase login first (succeeds when seeded & email confirm disabled)
        const { data: signInData, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: demo.email,
            password: DEMO_PASSWORD,
          });

        if (signInData.session && signInData.user) {
          await supabase.from("profiles").upsert(
            {
              id: signInData.user.id,
              full_name: demo.profile.full_name,
              area: demo.profile.area,
              lat: demo.profile.lat,
              lng: demo.profile.lng,
              is_verified: true,
            },
            { onConflict: "id" }
          );
          await refreshProfile();
          showToast(`Logged in as ${demo.profile.full_name}!`, "success");
          router.push("/");
          return;
        }

        // 2. If only "Invalid login credentials", try signUp once
        if (
          signInErr &&
          signInErr.message.toLowerCase().includes("invalid login")
        ) {
          const { data: signUpData } = await supabase.auth.signUp({
            email: demo.email,
            password: DEMO_PASSWORD,
            options: { data: { full_name: demo.profile.full_name } },
          });

          if (signUpData.session && signUpData.user) {
            await supabase.from("profiles").upsert(
              {
                id: signUpData.user.id,
                full_name: demo.profile.full_name,
                area: demo.profile.area,
                lat: demo.profile.lat,
                lng: demo.profile.lng,
                is_verified: true,
              },
              { onConflict: "id" }
            );
            await refreshProfile();
            showToast(`Logged in as ${demo.profile.full_name}!`, "success");
            router.push("/");
            return;
          }
        }
      } catch {
        // Fall through cleanly to instant demo session
      }
    }

    // 3. Instant Demo Session fallback (bypasses Supabase SMTP email rate limits)
    enterDemoAccount(demo.profile, demo.email);
    showToast(
      `Entered Demo Mode as ${demo.profile.full_name}!`,
      "success"
    );
    setDemoLoadingKey(null);
    router.push("/");
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const name = fullName.trim() || email.split("@")[0] || "Koratla Neighbor";
      enterDemoAccount(
        {
          id: `demo-custom-${Date.now()}`,
          full_name: name,
          phone: null,
          area: "Koratla Main Road",
          lat: 18.8167,
          lng: 78.7167,
          is_verified: true,
          created_at: new Date().toISOString(),
        },
        email.trim()
      );
      showToast(`Signed in as ${name}!`, "success");
      router.push("/");
      return;
    }

    if (!email.trim() || password.length < 6) {
      showToast("Enter a valid email and password (min 6 characters).", "error");
      return;
    }

    setLoading(true);

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setLoading(false);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await refreshProfile();
      showToast("Signed in! Welcome back.", "success");
      router.push("/");
    } else {
      const inferredName =
        fullName.trim() || email.trim().split("@")[0] || "Neighbor";
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: inferredName },
        },
      });
      setLoading(false);

      if (error) {
        // If Supabase email rate limit hits during demo, let user enter seamlessly
        if (error.message.toLowerCase().includes("rate limit")) {
          enterDemoAccount(
            {
              id: `demo-user-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}`,
              full_name: inferredName,
              phone: null,
              area: "Koratla Main Road",
              lat: 18.8167,
              lng: 78.7167,
              is_verified: true,
              created_at: new Date().toISOString(),
            },
            email.trim()
          );
          showToast(
            `Supabase email rate limit reached — signed you in via Demo Mode as ${inferredName}!`,
            "info"
          );
          router.push("/");
          return;
        }
        showToast(error.message, "error");
        return;
      }

      if (data.user) {
        await supabase.from("profiles").upsert(
          {
            id: data.user.id,
            full_name: inferredName,
          },
          { onConflict: "id" }
        );
      }

      if (data.session) {
        await refreshProfile();
        showToast("Account created! Welcome to Rent tree.", "success");
        router.push("/");
      } else {
        enterDemoAccount(
          {
            id: data.user?.id || `demo-${Date.now()}`,
            full_name: inferredName,
            phone: null,
            area: "Koratla Main Road",
            lat: 18.8167,
            lng: 78.7167,
            is_verified: true,
            created_at: new Date().toISOString(),
          },
          email.trim()
        );
        showToast(
          `Signed in as ${inferredName} (Demo Mode while email confirmation is pending)!`,
          "success"
        );
        router.push("/");
      }
    }
  };

  const handlePhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("Supabase is not configured in .env.local yet.", "error");
      return;
    }

    setLoading(true);
    if (!otpSent) {
      const { error } = await supabase.auth.signInWithOtp({
        phone: phone.trim(),
      });
      setLoading(false);
      if (error) {
        showToast(
          error.message || "Phone OTP requires SMS provider setup in Supabase.",
          "error"
        );
        return;
      }
      setOtpSent(true);
      showToast("OTP sent to your phone!", "success");
    } else {
      const { error } = await supabase.auth.verifyOtp({
        phone: phone.trim(),
        token: otp.trim(),
        type: "sms",
      });
      setLoading(false);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await refreshProfile();
      showToast("Phone verified!", "success");
      router.push("/");
    }
  };

  return (
    <div className="mx-auto flex min-h-[85vh] max-w-md flex-col justify-center space-y-5 py-6 animate-fade-up">
      {/* Splash hero */}
      <div className="flex flex-col items-center text-center">
        <EarnItLogo size="lg" showTagline href="/" />
        <div className="mt-3.5 inline-flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE6EE] px-3 py-1 text-xs font-semibold text-[#8B1E3F]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Trust Shield Escrow
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE6EE] px-3 py-1 text-xs font-semibold text-[#8B1E3F]">
            <Sparkles className="h-3.5 w-3.5" />
            Items &amp; Skills Nearby
          </span>
        </div>
      </div>

      {/* 1-Tap Instant Demo Accounts */}
      <Card className="border-[#8B1E3F]/30 bg-white">
        <CardContent className="p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#8B1E3F] text-white">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-sm font-bold text-[#2B2B2B]">
                1-Tap Hackathon Demo Login
              </h1>
              <p className="text-[11px] text-[#5C5558]">
                Instant entry — no email verification or password needed
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((demo) => {
              const Icon = demo.icon;
              const isBusy = demoLoadingKey === demo.key;
              return (
                <button
                  key={demo.key}
                  type="button"
                  disabled={Boolean(demoLoadingKey)}
                  onClick={() => handleOneTapDemo(demo)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#F48FB1]/35 bg-white p-3 text-left shadow-2xs transition-all hover:border-[#8B1E3F] hover:bg-[#FFE6EE]/30 pressable cursor-pointer disabled:opacity-60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE6EE] text-[#8B1E3F]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#2B2B2B]">
                          {demo.profile.full_name}
                        </span>
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
                      </div>
                      <p className="truncate text-xs text-[#5C5558]">
                        {demo.roleLabel}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-[#8B1E3F] px-3 py-1.5 text-xs font-semibold text-white">
                    {isBusy ? "Entering..." : "Enter →"}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Standard Email / Phone Auth */}
      <Card className="overflow-hidden border-[#F48FB1]/35">
        <CardContent className="p-5">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-white text-[#2B2B2B] shadow-xs"
                  : "text-[#5C5558]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-white text-[#2B2B2B] shadow-xs"
                  : "text-[#5C5558]"
              }`}
            >
              Quick Sign Up
            </button>
          </div>

          {channel === "email" ? (
            <form onSubmit={handleEmailAuth} className="mt-4 space-y-3">
              {mode === "signup" && (
                <Input
                  id="signup-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name (optional)"
                />
              )}

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                <Input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="pl-10"
                  required
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                <Input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="pl-10"
                  required
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  "Please wait..."
                ) : mode === "signin" ? (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create Account
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handlePhoneOtp} className="mt-4 space-y-3">
              <Input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                required
              />

              {otpSent && (
                <Input
                  id="auth-otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  required
                />
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={loading}
              >
                {loading
                  ? "Sending..."
                  : otpSent
                  ? "Verify OTP & Continue"
                  : "Send OTP"}
              </Button>
            </form>
          )}

          <div className="mt-3 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() =>
                setChannel(channel === "email" ? "phone" : "email")
              }
              className="inline-flex items-center gap-1 font-medium text-[#5C5558] hover:text-[#2B2B2B] cursor-pointer"
            >
              {channel === "email" ? (
                <>
                  <Phone className="h-3.5 w-3.5" />
                  Use Phone OTP instead
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5" />
                  Use Email instead
                </>
              )}
            </button>

            <Link
              href="/"
              className="font-semibold text-[#8B1E3F] hover:underline"
            >
              Skip &amp; Browse →
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
