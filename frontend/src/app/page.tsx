import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bot,
  Building2,
  Calculator,
  CalendarHeart,
  Landmark,
  MapPin,
  ShieldAlert,
  Sparkles,
  Trees,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroIllustration } from "@/components/HeroIllustration";

const FEATURES = [
  {
    icon: MapPin,
    title: "Location-Based Discovery",
    description:
      "Find nearby PHCs, Ayushman Arogya Mandirs, diagnostic centres, clinics, and hospitals on an interactive map.",
    accent: "bg-teal-50 text-teal-700",
  },
  {
    icon: Calculator,
    title: "Transparent Cost Estimator",
    description:
      "Preview realistic procedure cost ranges across rural, tier-2, and metro facilities before visiting.",
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    icon: Landmark,
    title: "Government Schemes",
    description:
      "Check eligibility for Ayushman Bharat (PM-JAY) and state health schemes with required document checklists.",
    accent: "bg-sky-50 text-sky-700",
  },
  {
    icon: Bot,
    title: "Bilingual AI & Voice Sahayak",
    description:
      "Ask questions in Hindi, English, or Hinglish using voice or text, protected by strict medical safety guardrails.",
    accent: "bg-indigo-50 text-indigo-700",
  },
  {
    icon: Activity,
    title: "Rural-to-Urban Referrals",
    description:
      "Clear step-by-step referral pathways when a local PHC recommends secondary or tertiary specialist care.",
    accent: "bg-amber-50 text-amber-700",
  },
  {
    icon: CalendarHeart,
    title: "Care Planner & Emergency",
    description:
      "Track medications, follow-ups, and access immediate emergency guidance with nearest ER discovery.",
    accent: "bg-rose-50 text-rose-700",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Quick Onboarding",
    description:
      "Share your rural or urban setting, preferred language (EN/HI/Hinglish), and location.",
  },
  {
    step: "02",
    title: "Discover & Compare",
    description:
      "Explore verified nearby facilities, compare services, and check estimated treatment costs.",
  },
  {
    step: "03",
    title: "Unlock Schemes & Pathways",
    description:
      "See eligible government schemes, referral options, and set personal care reminders.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar variant="public" />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                AI-Powered Healthcare Navigation for India
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                Better Healthcare.{" "}
                <span className="text-teal-700">Smarter Decisions.</span> For
                Everyone.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Sehat Orbit helps rural and urban families find verified
                hospitals, PHCs, and Ayushman Arogya Mandirs, estimate
                treatment costs transparently, and discover government
                healthcare schemes in Hindi, English, or Hinglish.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/auth?mode=signup"
                  className="inline-flex items-center gap-2 rounded-2xl bg-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-700/20 transition-all hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Explore Dashboard
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-semibold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  Safety-Guarded AI
                </span>
                <span>•</span>
                <span>Hindi, English &amp; Hinglish</span>
                <span>•</span>
                <span>PM-JAY &amp; State Schemes</span>
              </div>
            </div>

            <HeroIllustration />
          </div>
        </section>

        {/* Feature Cards */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Everything You Need to Navigate Care
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Designed for patients, caregivers, and community health
              navigators across rural villages and metro cities.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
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
          className="border-y border-slate-200/80 bg-white py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Simple 3-Step Flow
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                How Sehat Orbit Works
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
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

        {/* Rural & Urban Healthcare Access */}
        <section
          id="rural-urban"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6"
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-8 shadow-sm">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Trees className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
                For Rural Patients &amp; Caregivers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Bridge the distance between village primary care and city
                specialists without guesswork or hidden costs.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm font-medium text-slate-700">
                <li>• Nearest PHC &amp; Ayushman Arogya Mandir discovery</li>
                <li>• Guided rural-to-urban specialist referral pathways</li>
                <li>• Hindi &amp; Hinglish voice-friendly assistant</li>
                <li>• PM-JAY &amp; state scheme eligibility checks</li>
              </ul>
            </div>

            <div className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50/80 to-white p-8 shadow-sm">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-white">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold text-slate-900">
                For Urban Patients &amp; Families
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Compare clinics, diagnostic centres, and hospitals side by side
                to choose affordable, verified care.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm font-medium text-slate-700">
                <li>• Side-by-side hospital &amp; diagnostic comparison</li>
                <li>• Transparent procedure cost ranges before admission</li>
                <li>• Personal care planner &amp; medication reminders</li>
                <li>• Instant emergency guidance &amp; ER locator</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 rounded-3xl bg-slate-900 p-8 text-center text-white sm:p-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Ready to Make Smarter Healthcare Decisions?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
              Start your personalized onboarding in under 60 seconds.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <Link
                href="/auth?mode=signup"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                Get Started Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
