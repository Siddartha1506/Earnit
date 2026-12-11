"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { EarnItLogo } from "@/components/EarnItLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/useToast";

type AuthMode = "signin" | "signup";
type AuthChannel = "email" | "phone";

export default function LoginPage() {
  const router = useRouter();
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

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("Supabase is not configured in .env.local yet.", "error");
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
      showToast("Signed in! Welcome back.", "success");
      router.push("/");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() || undefined },
        },
      });
      setLoading(false);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      if (data.user) {
        await supabase.from("profiles").upsert(
          {
            id: data.user.id,
            full_name: fullName.trim() || null,
          },
          { onConflict: "id" }
        );
      }
      if (data.session) {
        showToast("Account created! Complete your Koratla profile.", "success");
        router.push("/");
      } else {
        showToast(
          "Account created! Check your inbox to confirm email, then sign in.",
          "info"
        );
        setMode("signin");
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
      showToast("Phone verified!", "success");
      router.push("/");
    }
  };

  const fillDemoUser = (demoEmail: string) => {
    setChannel("email");
    setMode("signin");
    setEmail(demoEmail);
    setPassword("EarnItDemo123!");
    showToast(`Filled ${demoEmail} — tap Sign In to continue.`, "info");
  };

  return (
    <div className="mx-auto flex min-h-[85vh] max-w-md flex-col justify-center py-6 animate-fade-up">
      {/* Splash hero card */}
      <div className="mb-6 flex flex-col items-center text-center">
        <EarnItLogo size="lg" showTagline href="/" />
        <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F7EF] px-3 py-1 text-xs font-semibold text-[#0B8047]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Trust Shield Escrow
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7E0] px-3 py-1 text-xs font-semibold text-[#9A6700]">
            <Sparkles className="h-3.5 w-3.5" />
            Items & Skills Nearby
          </span>
        </div>
      </div>

      <Card className="overflow-hidden border-gray-200/80">
        <CardContent className="p-5 sm:p-6">
          {/* Sign in / Sign up switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-white text-[#1F2937] shadow-xs"
                  : "text-[#6B7280]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`rounded-xl py-2 text-sm font-semibold transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-white text-[#1F2937] shadow-xs"
                  : "text-[#6B7280]"
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Email vs Phone OTP */}
          <div className="mt-4 flex items-center justify-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setChannel("email")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold cursor-pointer ${
                channel === "email"
                  ? "bg-[#E8F7EF] text-[#0B8047]"
                  : "text-[#6B7280] hover:bg-gray-100"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => setChannel("phone")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold cursor-pointer ${
                channel === "phone"
                  ? "bg-[#E8F7EF] text-[#0B8047]"
                  : "text-[#6B7280] hover:bg-gray-100"
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              Phone OTP
            </button>
          </div>

          {channel === "email" ? (
            <form onSubmit={handleEmailAuth} className="mt-5 space-y-3.5">
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="signup-name"
                    className="mb-1 block text-xs font-semibold text-[#1F2937]"
                  >
                    Full name
                  </label>
                  <Input
                    id="signup-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Suresh Reddy"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="suresh@earnit.in"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <Input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="pl-10"
                    required
                  />
                </div>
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
                    Sign Up
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handlePhoneOtp} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="auth-phone"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  Mobile number (with country code)
                </label>
                <Input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  required
                />
              </div>

              {otpSent && (
                <div>
                  <label
                    htmlFor="auth-otp"
                    className="mb-1 block text-xs font-semibold text-[#1F2937]"
                  >
                    Enter 6-digit OTP
                  </label>
                  <Input
                    id="auth-otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    required
                  />
                </div>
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

          {/* Quick Demo Accounts for Two-Phone Hackathon Demo */}
          <div className="mt-5 rounded-2xl border border-dashed border-[#0F9D58]/30 bg-[#E8F7EF]/40 p-3.5">
            <p className="text-xs font-semibold text-[#0B8047]">
              Hackathon Demo Quick-Fill (after seeding)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemoUser("suresh@earnit.demo")}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937] shadow-2xs hover:bg-gray-50 cursor-pointer"
              >
                Customer: Suresh
              </button>
              <button
                type="button"
                onClick={() => fillDemoUser("ramesh@earnit.demo")}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937] shadow-2xs hover:bg-gray-50 cursor-pointer"
              >
                Owner: Ramesh
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 text-center">
        <Link
          href="/"
          className="text-xs font-semibold text-[#0F9D58] hover:underline"
        >
          Browse Koratla listings first →
        </Link>
      </div>
    </div>
  );
}
