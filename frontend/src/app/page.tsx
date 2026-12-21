"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bot,
  Building2,
  Calculator,
  FileSearch,
  Landmark,
  MapPin,
  ShieldAlert,
  Sparkles,
  Trees,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroIllustration } from "@/components/HeroIllustration";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useApp } from "@/context/AppContext";

export default function LandingPage() {
  const { t, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const features = [
    {
      icon: MapPin,
      title: isHi ? "स्थान-आधारित अस्पताल खोज" : "Location-Based Discovery",
      description: isHi
        ? "इंटरैक्टिव मैप पर नजदीकी PHC, आयुष्मान आरोग्य मंदिर, डायग्नोस्टिक सेंटर और अस्पताल खोजें।"
        : "Find nearby PHCs, Ayushman Arogya Mandirs, diagnostic centres, clinics, and hospitals on an interactive map.",
      accent: "bg-teal-50 text-teal-700",
    },
    {
      icon: Calculator,
      title: isHi ? "पारदर्शी खर्च अनुमान" : "Transparent Cost Estimator",
      description: isHi
        ? "अस्पताल जाने से पहले सरकारी और निजी अस्पतालों के संभावित खर्च की तुलना करें।"
        : "Preview realistic procedure cost ranges across government and private facilities before visiting.",
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      icon: Landmark,
      title: isHi ? "सरकारी स्वास्थ्य योजनाएं" : "Government Schemes",
      description: isHi
        ? "आयुष्मान भारत (PM-JAY) और राज्य योजनाओं की पात्रता व आवश्यक दस्तावेज़ जानें।"
        : "Check eligibility for Ayushman Bharat (PM-JAY) and state health schemes with document checklists.",
      accent: "bg-sky-50 text-sky-700",
    },
    {
      icon: Bot,
      title: isHi ? "द्विभाषी AI व वॉइस सहायक" : "Bilingual AI & Voice Sahayak",
      description: isHi
        ? "हिंदी, अंग्रेज़ी या हिंग्लिश में बोलकर या लिखकर सुरक्षित स्वास्थ्य मार्गदर्शन पाएं।"
        : "Ask questions in Hindi, English, or Hinglish using voice or text, protected by medical safety guardrails.",
      accent: "bg-indigo-50 text-indigo-700",
    },
    {
      icon: FileSearch,
      title: isHi ? "मेडिकल रिपोर्ट विश्लेषक" : "Medical Report Analyser",
      description: isHi
        ? "PDF या फोटो रिपोर्ट अपलोड करें, सरल भाषा में सारांश समझें और फॉलो-अप रिमाइंडर सेट करें।"
        : "Upload PDF, JPG, or PNG reports for simple explanations and follow-up reminder scheduling.",
      accent: "bg-amber-50 text-amber-700",
    },
    {
      icon: Activity,
      title: isHi ? "ग्रामीण-से-शहरी रेफरल मार्ग" : "Rural-to-Urban Referrals",
      description: isHi
        ? "PHC से जिला अस्पताल या विशेषज्ञ केंद्र तक जाने का स्पष्ट मार्गदर्शन और आपातकालीन सहायता।"
        : "Clear step-by-step referral pathways from village PHCs to district and specialist hospitals.",
      accent: "bg-rose-50 text-rose-700",
    },
  ];

  const steps = [
    {
      step: "01",
      title: isHi ? "त्वरित ऑनबोर्डिंग" : "Quick Onboarding",
      description: isHi
        ? "अपना ग्रामीण या शहरी क्षेत्र, पसंदीदा भाषा और स्थान चुनें।"
        : "Share your rural or urban setting, preferred language, and location.",
    },
    {
      step: "02",
      title: isHi ? "खोजें और तुलना करें" : "Discover & Compare",
      description: isHi
        ? "नजदीकी केंद्र देखें, सुविधाओं की तुलना करें और संभावित खर्च समझें।"
        : "Explore nearby facilities, compare services, and check estimated treatment costs.",
    },
    {
      step: "03",
      title: isHi ? "योजनाएं व रिपोर्ट समझें" : "Unlock Schemes & Reports",
      description: isHi
        ? "पात्र सरकारी योजनाएं जानें, रिपोर्ट का सारांश देखें और रिमाइंडर सेट करें।"
        : "Check eligible schemes, analyse lab reports, and set personal care reminders.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar variant="public" />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  {t("landing.badge")}
                </div>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.15rem] lg:leading-[1.14]">
                {t("landing.heroTitle")}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {t("landing.heroDesc")}
              </p>

              {/* Initial Language Selection */}
              <div className="inline-flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-2.5">
                <span className="text-xs font-bold text-slate-700">
                  {t("landing.chooseLang")}
                </span>
                <LanguageSwitcher />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/auth?mode=signup"
                  className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-teal-700/15 transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  {t("landing.ctaPrimary")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  {t("landing.ctaSecondary")}
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-semibold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  {isHi ? "सुरक्षित AI मार्गदर्शन" : "Safety-Guarded AI"}
                </span>
                <span>•</span>
                <span>{isHi ? "हिंदी व अंग्रेज़ी" : "Hindi & English"}</span>
                <span>•</span>
                <span>PM-JAY</span>
              </div>
            </div>

            <HeroIllustration />
          </div>
        </section>

        {/* Feature Cards */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              {t("landing.featuresLabel")}
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {t("landing.featuresTitle")}
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${feature.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {t("landing.howTitle")}
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-sm font-extrabold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Rural & Urban Access */}
        <section
          id="rural-urban"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6"
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-8 shadow-sm">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Trees className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
                {t("landing.ruralTitle")}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm font-medium text-slate-700">
                <li>
                  •{" "}
                  {isHi
                    ? "नजदीकी PHC और आयुष्मान आरोग्य मंदिर खोज"
                    : "Nearest PHC & Ayushman Arogya Mandir discovery"}
                </li>
                <li>
                  •{" "}
                  {isHi
                    ? "जिला व विशेषज्ञ अस्पताल रेफरल मार्गदर्शन"
                    : "Guided rural-to-urban specialist referral pathways"}
                </li>
                <li>
                  •{" "}
                  {isHi
                    ? "हिंदी व हिंग्लिश वॉइस-आधारित AI सहायक"
                    : "Hindi & Hinglish voice-friendly AI assistant"}
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50/80 to-white p-8 shadow-sm">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-white">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
                {t("landing.urbanTitle")}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm font-medium text-slate-700">
                <li>
                  •{" "}
                  {isHi
                    ? "अस्पतालों और लैब की साइड-बाय-साइड तुलना"
                    : "Side-by-side hospital & diagnostic comparison"}
                </li>
                <li>
                  •{" "}
                  {isHi
                    ? "भर्ती से पहले पारदर्शी इलाज खर्च अनुमान"
                    : "Transparent procedure cost ranges before admission"}
                </li>
                <li>
                  •{" "}
                  {isHi
                    ? "रिपोर्ट विश्लेषक व व्यक्तिगत हेल्थ प्लानर"
                    : "Medical report analyser & personal care planner"}
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
