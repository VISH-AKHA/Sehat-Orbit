"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Landmark,
  Languages,
  Loader2,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import type { GovernmentScheme, SchemeEligibilityMatch } from "@/types/sehat";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const STATES = [
  "Madhya Pradesh",
  "Uttar Pradesh",
  "Delhi",
  "Maharashtra",
  "Rajasthan",
  "Bihar",
];

export default function SchemesPage() {
  const { profile, isHydrated, uiLanguage, setUiLanguage } = useApp();

  const lang = uiLanguage;
  const setLang = (next: "en" | "hi" | ((prev: "en" | "hi") => "en" | "hi")) => {
    if (typeof next === "function") {
      setUiLanguage(next(uiLanguage));
    } else {
      setUiLanguage(next);
    }
  };
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");

  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Eligibility guidance state
  const [eligState, setEligState] = useState("Madhya Pradesh");
  const [eligArea, setEligArea] = useState<"rural" | "urban">("rural");
  const [eligAge, setEligAge] = useState<string>("");
  const [eligIncome, setEligIncome] = useState<string>("");
  const [hasRationOrSamagra, setHasRationOrSamagra] = useState(false);
  const [hasAyushman, setHasAyushman] = useState(false);
  const [isMaternal, setIsMaternal] = useState(false);
  const [eligLoading, setEligLoading] = useState(false);
  const [eligError, setEligError] = useState<string | null>(null);
  const [eligMatches, setEligMatches] = useState<SchemeEligibilityMatch[] | null>(
    null
  );
  const [eligDisclaimer, setEligDisclaimer] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (profile.state) setEligState(profile.state);
    if (profile.areaType) setEligArea(profile.areaType);
    if (profile.ageRange === "70_plus") setEligAge("70");
    else if (profile.ageRange === "56_69") setEligAge("60");
    else if (profile.ageRange === "36_55") setEligAge("45");
    else if (profile.ageRange === "18_35") setEligAge("25");
    if (profile.preferences.hasAyushmanCard) setHasAyushman(true);
  }, [isHydrated, profile]);

  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (stateFilter) params.set("state", stateFilter);
    if (levelFilter) params.set("level", levelFilter);

    try {
      const res = await fetch(`${API_BASE}/schemes?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setSchemes(data.items || []);
    } catch {
      setError(
        "Unable to load government schemes. Please ensure the FastAPI backend is running on port 8000."
      );
      setSchemes([]);
    } finally {
      setLoading(false);
    }
  }, [search, stateFilter, levelFilter]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  const handleCheckEligibility = async (e: React.FormEvent) => {
    e.preventDefault();
    setEligError(null);
    if (!eligState.trim()) {
      setEligError("Please select your state.");
      return;
    }
    if (eligAge && (Number(eligAge) < 0 || Number(eligAge) > 120)) {
      setEligError("Age must be between 0 and 120.");
      return;
    }
    if (eligIncome && Number(eligIncome) < 0) {
      setEligError("Annual income cannot be negative.");
      return;
    }

    setEligLoading(true);
    try {
      const res = await fetch(`${API_BASE}/schemes/check-eligibility`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: eligState,
          area_type: eligArea,
          age: eligAge ? Number(eligAge) : null,
          annual_income_inr: eligIncome ? Number(eligIncome) : null,
          has_ration_or_samagra_id: hasRationOrSamagra,
          has_ayushman_card: hasAyushman,
          is_pregnant_or_maternal: isMaternal,
        }),
      });
      if (!res.ok) throw new Error("Eligibility check failed");
      const data = await res.json();
      setEligMatches(data.matches || []);
      setEligDisclaimer(data.disclaimer || null);
    } catch {
      setEligError(
        "Could not run eligibility guidance. Please check that the backend API is running."
      );
    } finally {
      setEligLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              <Landmark className="h-3.5 w-3.5" />
              Verified Government Healthcare Schemes
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {lang === "hi"
                ? "सरकारी स्वास्थ्य योजनाएं एवं पात्रता मार्गदर्शन"
                : "Government Healthcare Schemes & Eligibility Guidance"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Explore Ayushman Bharat PM-JAY, Ayushman Arogya Mandir, and
              verified Madhya Pradesh &amp; national health schemes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "en" ? "hi" : "en"))}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Languages className="h-4 w-4 text-teal-700" />
            {lang === "en" ? "Switch to हिन्दी" : "Switch to English"}
          </button>
        </div>

        {/* Eligibility Guidance Checker */}
        <section className="rounded-3xl border border-teal-200/80 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Indicative Eligibility Guidance
              </h2>
              <p className="text-xs text-slate-600">
                Check which schemes may apply to your household. Never a
                guarantee of approval—always confirm on the official portal.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCheckEligibility}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <select
              value={eligState}
              onChange={(e) => setEligState(e.target.value)}
              aria-label="State for eligibility check"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={eligArea}
              onChange={(e) => setEligArea(e.target.value as "rural" | "urban")}
              aria-label="Area type"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="rural">Rural</option>
              <option value="urban">Urban</option>
            </select>

            <input
              type="number"
              min={0}
              max={120}
              value={eligAge}
              onChange={(e) => setEligAge(e.target.value)}
              placeholder="Age (years)"
              aria-label="Age"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            />

            <input
              type="number"
              min={0}
              value={eligIncome}
              onChange={(e) => setEligIncome(e.target.value)}
              placeholder="Approx Annual Income (₹)"
              aria-label="Annual income in INR"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 sm:col-span-2 lg:col-span-3">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hasRationOrSamagra}
                  onChange={(e) => setHasRationOrSamagra(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                Ration Card / MP Samagra ID
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hasAyushman}
                  onChange={(e) => setHasAyushman(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                Existing Ayushman Card
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isMaternal}
                  onChange={(e) => setIsMaternal(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                Maternal / Pregnancy Care
              </label>
            </div>

            <button
              type="submit"
              disabled={eligLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {eligLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Check Guidance
            </button>
          </form>

          {eligError && (
            <p className="mt-3 text-xs font-semibold text-rose-600">
              {eligError}
            </p>
          )}

          {eligMatches && (
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              {eligDisclaimer && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{eligDisclaimer}</span>
                </div>
              )}
              <div className="grid gap-3 md:grid-cols-2">
                {eligMatches.map((m) => (
                  <div
                    key={m.scheme.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        {m.scheme.short_code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          m.indicative_status === "universal_access"
                            ? "bg-emerald-100 text-emerald-800"
                            : m.indicative_status === "likely_eligible"
                              ? "bg-teal-100 text-teal-800"
                              : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {m.indicative_status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {lang === "hi" && m.scheme.name_hi
                        ? m.scheme.name_hi
                        : m.scheme.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {m.guidance_note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Search & Filter Directory */}
        <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search schemes (e.g. Ayushman, Niramayam, JSY)..."
              aria-label="Search schemes"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter by state applicability"
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
          >
            <option value="">All States</option>
            {STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            aria-label="Filter by scheme level"
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
          >
            <option value="">Central &amp; State</option>
            <option value="central">Central Schemes</option>
            <option value="state">State Schemes</option>
          </select>
        </section>

        {/* Schemes List */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-rose-600" />
            <p className="mt-2 text-sm font-bold text-slate-900">{error}</p>
            <button
              type="button"
              onClick={fetchSchemes}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : schemes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-bold text-slate-900">
              No matching schemes found
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStateFilter("");
                setLevelFilter("");
              }}
              className="mt-3 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {schemes.map((scheme) => (
              <article
                key={scheme.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                        {scheme.short_code}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                        {scheme.level}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {scheme.state_applicability.join(", ")}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Verified: {scheme.last_verified_date}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900">
                    {lang === "hi" && scheme.name_hi
                      ? scheme.name_hi
                      : scheme.name}
                  </h3>

                  <p className="text-xs leading-relaxed text-slate-600">
                    {lang === "hi" && scheme.description_hi
                      ? scheme.description_hi
                      : scheme.description}
                  </p>

                  <div className="rounded-2xl bg-teal-50/60 p-3 text-xs text-teal-950">
                    <strong>Benefits: </strong>
                    {lang === "hi" && scheme.benefits_summary_hi
                      ? scheme.benefits_summary_hi
                      : scheme.benefits_summary}
                  </div>

                  <div>
                    <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <FileText className="h-3.5 w-3.5" />
                      Document Checklist
                    </h4>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                      {scheme.required_documents.map((doc) => (
                        <li key={doc}>• {doc}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    {scheme.helpline && (
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Phone className="h-3.5 w-3.5 text-teal-700" />
                        Helpline: {scheme.helpline}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={scheme.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Source
                    </a>
                    <a
                      href={scheme.application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                    >
                      Official Portal
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
