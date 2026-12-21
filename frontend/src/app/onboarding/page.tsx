"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Compass,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Trees,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import type { AgeRange, AreaType, Language, UserProfile } from "@/types/sehat";

const STATES = [
  "Madhya Pradesh",
  "Uttar Pradesh",
  "Delhi",
  "Maharashtra",
  "Bihar",
  "Rajasthan",
  "Tamil Nadu",
  "Karnataka",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, saveProfile, user, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const [form, setForm] = useState<UserProfile>(profile);
  const [locLoading, setLocLoading] = useState(false);
  const [locMessage, setLocMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    setForm({
      ...profile,
      fullName: profile.fullName || user?.name || "",
    });
  }, [isHydrated, profile, user]);

  const handleUseGps = () => {
    if (!form.locationConsent) {
      setLocMessage(
        "Please enable Location Consent below before capturing GPS coordinates."
      );
      return;
    }
    if (!navigator.geolocation) {
      setLocMessage("Geolocation is not supported by your browser.");
      return;
    }
    setLocLoading(true);
    setLocMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          locationSource: "gps",
        }));
        setLocLoading(false);
        setLocMessage("GPS coordinates captured with your consent.");
      },
      () => {
        setLocLoading(false);
        setLocMessage(
          "Location permission denied. Please enter your State and District manually."
        );
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!form.ageRange) {
      setError("Please select your age range.");
      return;
    }
    if (!form.state || !form.district.trim()) {
      setError("Please select your State and enter your District/City.");
      return;
    }
    if (!form.consentAccepted) {
      setError(
        "Please accept the privacy and medical guidance consent to continue."
      );
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        ...form,
        locationSource: form.locationSource || "manual",
        onboardingCompleted: true,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save patient profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (isHydrated && !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Lock className="mx-auto h-8 w-8 text-teal-700" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">
            Sign In Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            To protect your privacy, patient onboarding and profile preferences
            are stored under an authenticated session.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/auth?mode=login"
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              Sign In
            </Link>
            <Link
              href="/auth?mode=signup"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Create Account
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <Compass className="h-3.5 w-3.5" />
            Minimum Necessary Profile Setup
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {isHi ? "अपनी स्वास्थ्य सेवा प्राथमिकताएं चुनें" : "Personalize Your Healthcare Access"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            We collect only the minimum information needed for language,
            rural/urban discovery, and accessibility.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-rose-50 p-3.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ob-name"
                className="mb-1.5 block text-xs font-bold text-slate-700"
              >
                Full Name *
              </label>
              <input
                id="ob-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ob-age-range"
                className="mb-1.5 block text-xs font-bold text-slate-700"
              >
                Age Range *
              </label>
              <select
                id="ob-age-range"
                value={form.ageRange}
                onChange={(e) =>
                  setForm({ ...form, ageRange: e.target.value as AgeRange })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Select age range</option>
                <option value="under_18">Under 18</option>
                <option value="18_35">18 – 35 years</option>
                <option value="36_55">36 – 55 years</option>
                <option value="56_69">56 – 69 years</option>
                <option value="70_plus">70+ years (Senior)</option>
              </select>
            </div>
          </div>

          {/* Language */}
          <div>
            <span className="mb-2 block text-xs font-bold text-slate-700">
              Preferred Language
            </span>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "en", label: "English", sub: "Standard EN" },
                  { id: "hi", label: "हिन्दी (Hindi)", sub: "Devanagari" },
                  { id: "hinglish", label: "Hinglish", sub: "Conversational" },
                ] as { id: Language; label: string; sub: string }[]
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() =>
                    setForm({ ...form, preferredLanguage: lang.id })
                  }
                  className={`rounded-2xl border p-3 text-left transition-all ${
                    form.preferredLanguage === lang.id
                      ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-600/20"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900">
                    {lang.label}
                  </div>
                  <div className="text-[11px] text-slate-500">{lang.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Rural / Urban */}
          <div>
            <span className="mb-2 block text-xs font-bold text-slate-700">
              Area Type *
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    id: "rural",
                    title: "Rural / Semi-Rural",
                    desc: "Prioritize PHCs, Ayushman Arogya Mandirs & referral pathways",
                    icon: Trees,
                  },
                  {
                    id: "urban",
                    title: "Urban / Metro",
                    desc: "Prioritize clinics, diagnostic centres & hospital comparison",
                    icon: Building2,
                  },
                ] as {
                  id: AreaType;
                  title: string;
                  desc: string;
                  icon: typeof Trees;
                }[]
              ).map((area) => {
                const Icon = area.icon;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => setForm({ ...form, areaType: area.id })}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                      form.areaType === area.id
                        ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-600/20"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {area.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600">
                        {area.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location with Consent */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Location Details *
                </h2>
                <p className="text-xs text-slate-500">
                  GPS coordinates are only stored if you grant location consent.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-teal-700 shadow-sm ring-1 ring-slate-200 hover:bg-teal-50 disabled:opacity-60"
              >
                {locLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MapPin className="h-3.5 w-3.5" />
                )}
                Use Current Location
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.locationConsent}
                onChange={(e) =>
                  setForm({
                    ...form,
                    locationConsent: e.target.checked,
                    lat: e.target.checked ? form.lat : null,
                    lng: e.target.checked ? form.lng : null,
                  })
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              <span>I consent to saving my GPS coordinates for nearby discovery</span>
            </label>

            {locMessage && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {locMessage}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="ob-state"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  State *
                </label>
                <select
                  id="ob-state"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Select state</option>
                  {STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ob-district"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  District / City *
                </label>
                <input
                  id="ob-district"
                  type="text"
                  value={form.district}
                  onChange={(e) =>
                    setForm({ ...form, district: e.target.value })
                  }
                  placeholder="e.g. Bhopal"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ob-pincode"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Pincode
                </label>
                <input
                  id="ob-pincode"
                  type="text"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) =>
                    setForm({ ...form, pincode: e.target.value })
                  }
                  placeholder="e.g. 462011"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Accessibility & Healthcare Preferences */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700">
                Accessibility Preferences
              </span>
              {[
                { key: "largeText" as const, label: "Larger readable text" },
                { key: "highContrast" as const, label: "High-contrast labels" },
                {
                  key: "voiceFirst" as const,
                  label: "Prefer voice guidance in AI Assistant",
                },
              ].map((acc) => (
                <label
                  key={acc.key}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={form.accessibilityPreferences[acc.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        accessibilityPreferences: {
                          ...form.accessibilityPreferences,
                          [acc.key]: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>{acc.label}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700">
                Healthcare Preferences
              </span>
              {[
                {
                  key: "preferGovernmentFacilities" as const,
                  label: "Prioritize Govt / PHC / AAM facilities",
                },
                {
                  key: "hasAyushmanCard" as const,
                  label: "I have an Ayushman Bharat card",
                },
                {
                  key: "needLowCostOptions" as const,
                  label: "Show lowest-cost options first",
                },
              ].map((pref) => (
                <label
                  key={pref.key}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={form.preferences[pref.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        preferences: {
                          ...form.preferences,
                          [pref.key]: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>{pref.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Consent & Privacy */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div className="space-y-2 text-xs text-slate-700">
                <p className="font-bold text-slate-900">
                  Privacy, Consent &amp; Data Protection
                </p>
                <p className="leading-relaxed">
                  Sehat Orbit collects only the minimum profile details above.
                  Your personal data and conversations are never exposed to
                  external institutions or unauthorized administrators.
                </p>
                <label className="flex cursor-pointer items-center gap-2 pt-1 font-semibold text-slate-900">
                  <input
                    type="checkbox"
                    checked={form.consentAccepted}
                    onChange={(e) =>
                      setForm({ ...form, consentAccepted: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>I understand and consent to these terms *</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-teal-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile &amp; Go to Dashboard
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
