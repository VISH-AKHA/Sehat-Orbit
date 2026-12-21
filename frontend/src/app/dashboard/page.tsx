"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Calculator,
  FileSearch,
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

export default function DashboardPage() {
  const { user, profile, backendHealth, backendError, t, uiLanguage } = useApp();
  const [emergencyOpen, setEmergencyOpen] = useState(false);

  const isHi = uiLanguage === "hi";
  const displayName =
    profile.fullName || user?.name || (isHi ? "अतिथि उपयोगकर्ता" : "Guest User");
  const locationLabel =
    profile.district && profile.state
      ? `${profile.district}, ${profile.state}`
      : isHi
        ? "स्थान अभी सेट नहीं है"
        : "Location not set yet";

  const recommendations =
    profile.areaType === "rural"
      ? [
          {
            title: isHi
              ? "नजदीकी PHC / आयुष्मान आरोग्य मंदिर"
              : "Nearest PHC / Ayushman Arogya Mandir",
            detail: isHi
              ? "निःशुल्क प्राथमिक परामर्श, बुनियादी जांच और मातृ/शिशु देखभाल से शुरुआत करें।"
              : "Start with free primary consultation, basic diagnostics, and maternal/child care.",
            href: "/discover",
          },
          {
            title: isHi
              ? "ग्रामीण-से-शहरी रेफरल जांच"
              : "Rural-to-Urban Referral Check",
            detail: isHi
              ? "विशेषज्ञ इलाज की आवश्यकता होने पर जिला या बड़े अस्पताल देखें।"
              : "See district or tertiary hospitals when specialist care is needed.",
            href: "/discover",
          },
        ]
      : [
          {
            title: isHi
              ? "क्लिनिक और डायग्नोस्टिक सेंटर की तुलना करें"
              : "Compare Clinics & Diagnostic Centres",
            detail: isHi
              ? "परामर्श शुल्क, लैब जांच की कीमत और रेटिंग की तुलना करें।"
              : "Compare consultation fees, lab test pricing, and ratings side by side.",
            href: "/discover",
          },
          {
            title: isHi
              ? "आयुष्मान सूचीबद्ध अस्पताल देखें"
              : "Check Ayushman Empanelled Hospitals",
            detail: isHi
              ? "PM-JAY कैशलेस इलाज स्वीकार करने वाले सरकारी और निजी अस्पताल खोजें।"
              : "Filter urban private & govt hospitals accepting PM-JAY cashless care.",
            href: "/schemes",
          },
        ];

  recommendations.push({
    title: isHi
      ? "वैकल्पिक ₹30 व्यक्तिगत मार्गदर्शन (या प्रायोजित मुफ़्त)"
      : "Optional ₹30 Personalised Guidance (or Sponsored Free)",
    detail: isHi
      ? "अस्पताल, खर्च, योजना और रेफरल का एकीकृत सारांश प्राप्त करें।"
      : "Generate a combined facility, cost, scheme, and referral summary.",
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
                {t("dash.namaste")}, {displayName}
              </h1>
              <p className="max-w-2xl text-sm text-teal-50/90">
                {uiLanguage === "hi"
                  ? "नजदीकी अस्पताल खोजने, इलाज खर्च का अनुमान देखने, मेडिकल रिपोर्ट समझने और सरकारी योजनाओं की जानकारी के लिए आपका व्यक्तिगत स्वास्थ्य डैशबोर्ड।"
                  : "Your personal healthcare hub for discovering nearby facilities, estimating treatment costs, analysing medical reports, and checking government schemes."}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {!profile.onboardingCompleted && (
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-teal-900 shadow-sm hover:bg-teal-50"
                >
                  {t("dash.completeOnboarding")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-700"
              >
                <ShieldAlert className="h-4 w-4" />
                {t("dash.emergencyBtn")}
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
                {t("dash.aiTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {t("dash.aiDesc")}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-teal-700">
              <span>{t("dash.aiAction")}</span>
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
                {t("dash.costTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {t("dash.costDesc")}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-emerald-700">
              <span>{t("dash.costAction")}</span>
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
                {t("dash.schemesTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {t("dash.schemesDesc")}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-bold text-sky-700">
              <span>{t("dash.schemesAction")}</span>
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
                  {t("dash.nearbyTitle")}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                {isHi ? "खोज इंजन चालू (डेमो डेटा)" : "Discovery Engine Live (Demo Data)"}
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-600">
              {isHi
                ? `${locationLabel} में ${profile.areaType === "rural" ? "ग्रामीण" : "शहरी"} क्षेत्र के अनुसार अस्पताल, PHC, CHC, आयुष्मान आरोग्य मंदिर और डॉक्टर खोजें।`
                : `Search hospitals, PHCs, CHCs, Ayushman Arogya Mandirs, diagnostic centres, and doctors personalized for ${profile.areaType} access in ${locationLabel}.`}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
              <div className="text-xs text-slate-600">
                {isHi ? "बैकएंड स्थिति: " : "Backend status: "}
                <strong className="text-slate-900">
                  {backendHealth
                    ? `${backendHealth.service} (${backendHealth.status})`
                    : backendError || t("common.loading")}
                </strong>
              </div>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                {t("dash.openDiscover")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Medical Report Analyser Entry (replaces Upcoming Reminders card) */}
          <div className="flex flex-col justify-between rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/60 to-white p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-teal-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  {t("dash.reportTitle")}
                </h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {t("dash.reportDesc")}
              </p>
            </div>

            <div className="mt-5">
              <Link
                href="/reports"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
              >
                {t("dash.reportAction")}
                <ArrowRight className="h-3.5 w-3.5" />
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
                {t("dash.recTitle")}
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
              <h2 className="text-lg font-bold">{t("dash.emergTitle")}</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-rose-900/80">
              {isHi
                ? "सीने में दर्द, सांस लेने में गंभीर कठिनाई, भारी रक्तस्राव या अचानक कमजोरी होने पर तुरंत आपातकालीन मदद लें।"
                : "Experiencing chest pain, severe breathing trouble, heavy bleeding, or sudden weakness? Seek immediate emergency care."}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <a
                href="tel:108"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <PhoneCall className="h-4 w-4" />
                {t("dash.call108")}
              </a>
              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100/50"
              >
                {t("dash.viewEmerg")}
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
                  {isHi ? "आपातकालीन त्वरित मार्गदर्शन" : "Emergency Quick Guidance"}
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
                {isHi
                  ? "यदि यह जीवन के लिए गंभीर आपात स्थिति है:"
                  : "If this is a life-threatening emergency:"}
              </p>
              <ul className="list-disc space-y-1.5 pl-4">
                <li>
                  {isHi
                    ? "तुरंत 108 (एम्बुलेंस) या 112 (राष्ट्रीय आपातकाल) पर कॉल करें।"
                    : "Call 108 (Ambulance) or 112 (National Emergency) immediately."}
                </li>
                <li>
                  {isHi
                    ? "रोगी को शांत और सुरक्षित स्थिति में रखें।"
                    : "Keep the patient calm, seated or lying safely."}
                </li>
                <li>
                  {isHi
                    ? "यदि व्यक्ति बेहोश हो या सीने में दर्द हो तो बिना डॉक्टर की सलाह के कुछ न खिलाएं-पिलाएं।"
                    : "Do not give food, water, or unprescribed medication if the person is drowsy or having chest pain."}
                </li>
              </ul>
            </div>

            <div className="mt-5 flex gap-3">
              <a
                href="tel:108"
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-center text-xs font-bold text-white hover:bg-rose-700"
              >
                {t("dash.call108")}
              </a>
              <button
                type="button"
                onClick={() => setEmergencyOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {isHi ? "बंद करें" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
