"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { translate, type TranslationKey, type UiLanguage } from "@/lib/i18n";
import type { AuthUser, BackendHealth, UserProfile } from "@/types/sehat";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const UI_LANG_KEY = "sehat_orbit_ui_lang_v1";

const DEFAULT_PROFILE: UserProfile = {
  fullName: "",
  ageRange: "",
  preferredLanguage: "en",
  areaType: "rural",
  state: "Madhya Pradesh",
  district: "Bhopal",
  pincode: "",
  lat: null,
  lng: null,
  locationSource: null,
  locationConsent: false,
  accessibilityPreferences: {
    largeText: false,
    highContrast: false,
    voiceFirst: false,
  },
  preferences: {
    preferGovernmentFacilities: true,
    hasAyushmanCard: false,
    needLowCostOptions: true,
    emergencyAlerts: true,
  },
  consentAccepted: false,
  onboardingCompleted: false,
};

interface BackendProfileShape {
  full_name: string;
  age_range: UserProfile["ageRange"];
  preferred_language: UserProfile["preferredLanguage"];
  area_type: UserProfile["areaType"];
  state: string;
  district: string;
  pincode: string;
  lat: number | null;
  lng: number | null;
  location_consent: boolean;
  accessibility_preferences: {
    large_text: boolean;
    high_contrast: boolean;
    voice_first: boolean;
  };
  healthcare_preferences: {
    prefer_government_facilities: boolean;
    has_ayushman_card: boolean;
    need_low_cost_options: boolean;
    emergency_alerts: boolean;
  };
  consent_accepted: boolean;
  onboarding_completed: boolean;
}

function fromBackendProfile(p: BackendProfileShape): UserProfile {
  return {
    fullName: p.full_name || "",
    ageRange: p.age_range || "",
    preferredLanguage: p.preferred_language || "en",
    areaType: p.area_type || "rural",
    state: p.state || "",
    district: p.district || "",
    pincode: p.pincode || "",
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    locationSource: p.lat != null ? "gps" : "manual",
    locationConsent: Boolean(p.location_consent),
    accessibilityPreferences: {
      largeText: Boolean(p.accessibility_preferences?.large_text),
      highContrast: Boolean(p.accessibility_preferences?.high_contrast),
      voiceFirst: Boolean(p.accessibility_preferences?.voice_first),
    },
    preferences: {
      preferGovernmentFacilities: Boolean(
        p.healthcare_preferences?.prefer_government_facilities
      ),
      hasAyushmanCard: Boolean(p.healthcare_preferences?.has_ayushman_card),
      needLowCostOptions: Boolean(
        p.healthcare_preferences?.need_low_cost_options
      ),
      emergencyAlerts: Boolean(p.healthcare_preferences?.emergency_alerts),
    },
    consentAccepted: Boolean(p.consent_accepted),
    onboardingCompleted: Boolean(p.onboarding_completed),
  };
}

interface AppContextValue {
  user: AuthUser | null;
  profile: UserProfile;
  backendHealth: BackendHealth | null;
  backendError: string | null;
  isHydrated: boolean;
  uiLanguage: UiLanguage;
  setUiLanguage: (lang: UiLanguage) => void;
  t: (key: TranslationKey) => string;
  registerUser: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<void>;
  loginUser: (email: string, password: string) => Promise<void>;
  logoutUser: () => Promise<void>;
  saveProfile: (next: UserProfile) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [uiLanguage, setUiLanguageState] = useState<UiLanguage>("en");

  const setUiLanguage = (lang: UiLanguage) => {
    setUiLanguageState(lang);
    try {
      localStorage.setItem(UI_LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  };

  const t = (key: TranslationKey): string => translate(uiLanguage, key);

  const loadSessionAndProfile = async () => {
    try {
      const meRes = await fetch(`${API_BASE}/auth/me`, {
        credentials: "include",
      });
      if (meRes.ok) {
        const me = await meRes.json();
        setUser({
          id: me.id,
          email: me.email,
          name: me.full_name,
          role: me.role,
          mode: "local_development",
        });
        const profRes = await fetch(`${API_BASE}/profile`, {
          credentials: "include",
        });
        if (profRes.ok) {
          const profData: BackendProfileShape = await profRes.json();
          setProfile(fromBackendProfile(profData));
        }
      } else {
        setUser(null);
        setProfile(DEFAULT_PROFILE);
      }
    } catch {
      setUser(null);
    } finally {
      setIsHydrated(true);
    }
  };

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(UI_LANG_KEY);
      if (savedLang === "en" || savedLang === "hi") {
        setUiLanguageState(savedLang);
      }
    } catch {
      // ignore
    }
    loadSessionAndProfile();

    fetch(`${API_BASE}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: BackendHealth) => {
        setBackendHealth(data);
        setBackendError(null);
      })
      .catch(() => {
        setBackendError("Backend API offline (start FastAPI on :8000)");
      });
  }, []);

  const registerUser = async (
    fullName: string,
    email: string,
    password: string
  ) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ full_name: fullName, email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Registration failed.");
    }
    setUser({
      id: data.user.id,
      email: data.user.email,
      name: data.user.full_name,
      role: data.user.role,
      mode: "local_development",
    });
    await loadSessionAndProfile();
  };

  const loginUser = async (email: string, password: string) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Login failed.");
    }
    setUser({
      id: data.user.id,
      email: data.user.email,
      name: data.user.full_name,
      role: data.user.role,
      mode: "local_development",
    });
    await loadSessionAndProfile();
  };

  const logoutUser = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
      setProfile(DEFAULT_PROFILE);
    }
  };

  const saveProfile = async (next: UserProfile) => {
    const res = await fetch(`${API_BASE}/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        full_name: next.fullName,
        age_range: next.ageRange,
        preferred_language: next.preferredLanguage,
        area_type: next.areaType,
        state: next.state,
        district: next.district,
        pincode: next.pincode,
        lat: next.locationConsent ? next.lat : null,
        lng: next.locationConsent ? next.lng : null,
        location_consent: next.locationConsent,
        accessibility_preferences: {
          large_text: next.accessibilityPreferences.largeText,
          high_contrast: next.accessibilityPreferences.highContrast,
          voice_first: next.accessibilityPreferences.voiceFirst,
        },
        healthcare_preferences: {
          prefer_government_facilities:
            next.preferences.preferGovernmentFacilities,
          has_ayushman_card: next.preferences.hasAyushmanCard,
          need_low_cost_options: next.preferences.needLowCostOptions,
          emergency_alerts: next.preferences.emergencyAlerts,
        },
        consent_accepted: next.consentAccepted,
        onboarding_completed: next.onboardingCompleted,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(
        data.detail || "Please sign in to save your patient profile."
      );
    }
    setProfile(fromBackendProfile(data));
  };

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        backendHealth,
        backendError,
        isHydrated,
        uiLanguage,
        setUiLanguage,
        t,
        registerUser,
        loginUser,
        logoutUser,
        saveProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
