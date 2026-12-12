"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

const DEMO_STORAGE_KEY = "earnit_demo_session_v1";

interface StoredDemoSession {
  email: string;
  profile: Profile;
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  needsOnboarding: boolean;
  configured: boolean;
  isDemoMode: boolean;
  enterDemoAccount: (demoProfile: Profile, email: string) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function makeSyntheticUser(profile: Profile, email: string): User {
  return {
    id: profile.id,
    email,
    app_metadata: { provider: "demo" },
    user_metadata: { full_name: profile.full_name },
    aud: "authenticated",
    created_at: profile.created_at,
  } as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(configured);

  const restoreDemoFromStorage = useCallback(() => {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as StoredDemoSession;
      if (parsed?.profile?.id) {
        setUser(makeSyntheticUser(parsed.profile, parsed.email));
        setProfile(parsed.profile);
        setIsDemoMode(true);
        return true;
      }
    } catch {
      // Ignore invalid localStorage
    }
    return false;
  }, []);

  const enterDemoAccount = useCallback((demoProfile: Profile, email: string) => {
    try {
      localStorage.setItem(
        DEMO_STORAGE_KEY,
        JSON.stringify({ email, profile: demoProfile })
      );
    } catch {
      // Ignore storage error
    }
    setUser(makeSyntheticUser(demoProfile, email));
    setProfile(demoProfile);
    setIsDemoMode(true);
    setLoading(false);
  }, []);

  const loadProfile = useCallback(async (currentUser: User | null) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !currentUser) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (!error && data) {
      setProfile(data as Profile);
      return;
    }

    // If profiles table isn't created yet, still give user a valid profile in memory
    if (error && error.message.includes("schema cache")) {
      setProfile({
        id: currentUser.id,
        full_name:
          (currentUser.user_metadata?.full_name as string | undefined) ||
          currentUser.email?.split("@")[0] ||
          "Koratla Neighbor",
        phone: currentUser.phone || null,
        area: "Koratla Main Road",
        lat: 18.8167,
        lng: 78.7167,
        is_verified: true,
        created_at: new Date().toISOString(),
      });
      return;
    }

    const metadataName =
      (currentUser.user_metadata?.full_name as string | undefined) || null;
    const { data: inserted } = await supabase
      .from("profiles")
      .upsert(
        {
          id: currentUser.id,
          full_name: metadataName,
          phone: currentUser.phone || null,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    setProfile((inserted as Profile) ?? null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      restoreDemoFromStorage();
      return;
    }
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    if (currentUser) {
      setIsDemoMode(false);
      setUser(currentUser);
      await loadProfile(currentUser);
    } else {
      restoreDemoFromStorage();
    }
  }, [loadProfile, restoreDemoFromStorage]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const timer = setTimeout(() => {
        restoreDemoFromStorage();
        setLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    let active = true;

    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      const currentUser = data.user ?? null;
      if (currentUser) {
        setIsDemoMode(false);
        setUser(currentUser);
        await loadProfile(currentUser);
      } else {
        restoreDemoFromStorage();
      }
      if (active) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      if (nextUser) {
        setIsDemoMode(false);
        setUser(nextUser);
        await loadProfile(nextUser);
      } else if (!restoreDemoFromStorage()) {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile, restoreDemoFromStorage]);

  const signOut = useCallback(async () => {
    try {
      localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // Ignore
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setIsDemoMode(false);
    setUser(null);
    setProfile(null);
  }, []);

  const needsOnboarding = Boolean(
    user && !isDemoMode && (!profile || !profile.full_name || !profile.area)
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        needsOnboarding,
        configured,
        isDemoMode,
        enterDemoAccount,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
