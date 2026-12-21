"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, LogOut, MapPin, Pencil, ShieldCheck, UserCircle2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, logoutUser, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const handleLogout = async () => {
    await logoutUser();
    router.push("/");
  };

  if (isHydrated && !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Lock className="mx-auto h-8 w-8 text-teal-700" />
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">
              {isHi ? "सुरक्षित मरीज़ प्रोफ़ाइल" : "Protected Patient Profile"}
            </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to view or edit your saved profile, accessibility settings,
            and privacy consent.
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
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <UserCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {profile.fullName || user?.name || "Patient Profile"}
              </h1>
              <p className="text-xs text-slate-500">
                {user?.email} • Role: {user?.role}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              {isHi ? "प्रोफ़ाइल व गोपनीयता बदलें" : "Edit Profile & Privacy"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isHi ? "साइन आउट" : "Sign Out"}
            </button>
          </div>
        </div>

        <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Age Range
            </span>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {profile.ageRange ? profile.ageRange.replace("_", "–") : "Not set"}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Preferred Language
            </span>
            <p className="mt-1 text-sm font-bold uppercase text-slate-900">
              {profile.preferredLanguage}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Area Type
            </span>
            <p className="mt-1 text-sm font-bold capitalize text-slate-900">
              {profile.areaType}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Location
            </span>
            <p className="mt-1 flex items-center gap-1 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-teal-700" />
              {profile.district && profile.state
                ? `${profile.district}, ${profile.state} ${profile.pincode}`
                : "Not configured"}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-teal-700" />
            Privacy, Consent &amp; Accessibility
          </div>
          <ul className="mt-3 grid gap-2 text-xs text-slate-700 sm:grid-cols-2">
            <li>
              • Privacy consent:{" "}
              <strong>{profile.consentAccepted ? "Accepted" : "Pending"}</strong>
            </li>
            <li>
              • GPS location consent:{" "}
              <strong>{profile.locationConsent ? "Granted" : "Manual only"}</strong>
            </li>
            <li>
              • Larger text:{" "}
              <strong>
                {profile.accessibilityPreferences.largeText ? "On" : "Off"}
              </strong>
            </li>
            <li>
              • Voice-first AI:{" "}
              <strong>
                {profile.accessibilityPreferences.voiceFirst ? "On" : "Off"}
              </strong>
            </li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
