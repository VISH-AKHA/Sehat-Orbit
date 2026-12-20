"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Calculator,
  CalendarHeart,
  Clock,
  Landmark,
  MapPin,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function DashboardPage() {
  const { user, profile, backendHealth, backendError } = useApp();
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [plannerCounts, setPlannerCounts] = useState<{
    upcomingAppointments: number;
    pendingReminders: number;
  } | null>(null);

  useEffect(() => {
    if (!user) {
      setPlannerCounts(null);
      return;
    }
    fetch(`${API_BASE}/planner`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setPlannerCounts({
            upcomingAppointments: data.upcoming_appointments_count ?? 0,
            pendingReminders: data.pending_reminders_count ?? 0,
          });
        }
      })
      .catch(() => {
        // Ignore non-blocking dashboard sync
      });
  }, [user]);

  const displayName =
    profile.fullName || user?.name || "Guest User";
  const locationLabel =
    profile.district && profile.state
      ? `${profile.district}, ${profile.state}`
      : "Location not set yet";

  const recommendations =
    profile.areaType === "rural"
      ? [
          {
            title: "Nearest PHC / Ayushman Arogya Mandir",
            detail:
              "Start with free primary consultation, basic diagnostics, and maternal/child care.",
            href: "/discover",
          },
          {
            title: "Rural-to-Urban Referral Check",
            detail:
              "See district or tertiary hospitals when specialist care is needed.",
            href: "/discover",
          },
        ]
      : [
          {
            title: "Compare Clinics & Diagnostic Centres",
            detail:
              "Compare consultation fees, lab test pricing, and ratings side by side.",
            href: "/discover",
          },
          {
            title: "Check Ayushman Empanelled Hospitals",
            detail:
              "Filter urban private & govt hospitals accepting PM-JAY cashless care.",
            href: "/schemes",
          },
        ];

  recommendations.push({
    title: "Optional ₹30 Personalised Guidance (or Sponsored Free)",
    detail:
      "Generate a combined facility, cost, scheme, and referral summary.",
    href: "/guidance",
  });

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Welcome Section */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-100">
                <span className="rounded-full bg-white/15 px-3 py-1 capitalize">
                  {profile.areaType} Care Mode
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 uppercase">
                  Lang: {profile.preferredLanguage}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1">
                  <MapPin className="h-3 w-3" />
                  {locationLabel}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Namaste, {displayName}
              </h1>
              <p className="max-w-2xl text-sm text-teal-50/90">
                Your personal healthcare hub for discovering nearby facilities,
                estimating treatment costs, and checking government schemes.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {!profile.onboardingCompleted && (
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-teal-900 shadow-sm hover:bg-teal-50"
                >
                  Complete Onboarding
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-700"
              >
                <ShieldAlert className="h-4 w-4" />
                Emergency Assistance
              </button>
            </div>
          </div>
        </section>

        {/* Quick Shortcuts: AI Assistant, Cost Estimator, Government Schemes */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/assistant"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Bot className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                AI Healthcare Assistant
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Ask health navigation questions in Hindi, English, or Hinglish
                with voice support.
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-teal-700">
              <span>Open AI Sahayak</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/estimator"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Calculator className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Estimated Cost Shortcut
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Compare expected procedure costs across government and private
                facilities.
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-emerald-700">
              <span>Estimate Treatment Cost</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/schemes"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md sm:col-span-2 lg:col-span-1"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Landmark className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Government Schemes
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Explore Ayushman Bharat (PM-JAY) and state health schemes you
                may qualify for.
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-sky-700">
              <span>Check Eligibility</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </section>

        {/* Main Grid: Nearby Services, Upcoming Reminders, Recommendations */}
        <section className="grid gap-6 lg:grid-cols-3">
          {/* Nearby Healthcare Services */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-teal-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  Nearby Healthcare Services
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                Discovery Engine Live (Demo Data)
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-600">
              Search hospitals, PHCs, CHCs, Ayushman Arogya Mandirs, diagnostic
              centres, and doctors personalized for{" "}
              <strong>{profile.areaType}</strong> access in{" "}
              <strong>{locationLabel}</strong>.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
              <div className="text-xs text-slate-600">
                Backend status:{" "}
                <strong className="text-slate-900">
                  {backendHealth
                    ? `${backendHealth.service} (${backendHealth.status})`
                    : backendError || "Checking..."}
                </strong>
              </div>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                Open Find Healthcare
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Upcoming Reminders */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarHeart className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Upcoming Reminders
                </h2>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
              {user && plannerCounts ? (
                <>
                  <p className="text-xs font-bold text-slate-900">
                    {plannerCounts.upcomingAppointments} Upcoming Appointment(s) •{" "}
                    {plannerCounts.pendingReminders} Pending Reminder(s)
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Synced with your personal healthcare planner.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-slate-700">
                    {user ? "Loading planner..." : "Sign in to sync your planner"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Track appointments, diagnostic tests, and care reminders.
                  </p>
                </>
              )}
              <Link
                href="/planner"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
              >
                Open Health Planner →
              </Link>
            </div>
          </div>
        </section>

        {/* Recommended Healthcare Options & Emergency Card */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-teal-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Recommended Healthcare Options
              </h2>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {recommendations.map((rec) => (
                <Link
                  key={rec.title}
                  href={rec.href}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Stethoscope className="h-4 w-4 text-teal-700" />
                    {rec.title}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {rec.detail}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-rose-800">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-lg font-bold">Emergency Assistance</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-rose-900/80">
              Experiencing chest pain, severe breathing trouble, heavy bleeding,
              or sudden weakness? Seek immediate emergency care.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <a
                href="tel:108"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <PhoneCall className="h-4 w-4" />
                Call Ambulance (108)
              </a>
              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100/50"
              >
                View Emergency Guidance
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Emergency Modal */}
      {emergencyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="emergency-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-rose-700">
                <ShieldAlert className="h-6 w-6" />
                <h2 id="emergency-modal-title" className="text-lg font-extrabold">
                  Emergency Quick Guidance
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEmergencyOpen(false)}
                aria-label="Close emergency dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">
                If this is a life-threatening emergency:
              </p>
              <ul className="list-disc space-y-1.5 pl-4">
                <li>
                  Call <strong>108</strong> (Ambulance) or <strong>112</strong>{" "}
                  (National Emergency) immediately.
                </li>
                <li>Keep the patient calm, seated or lying safely.</li>
                <li>
                  Do not give food, water, or unprescribed medication if the
                  person is drowsy or having chest pain.
                </li>
              </ul>
              <p className="rounded-xl bg-amber-50 p-3 text-amber-900">
                Live nearest-ER map routing will be enabled in{" "}
                <strong>Milestone 5</strong>.
              </p>
            </div>

            <div className="mt-5 flex gap-3">
              <a
                href="tel:108"
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-center text-xs font-bold text-white hover:bg-rose-700"
              >
                Call 108 Now
              </a>
              <button
                type="button"
                onClick={() => setEmergencyOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
