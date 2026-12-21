"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BadgeIndianRupee,
  Calculator,
  Info,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CostChart } from "@/components/CostChart";
import { FacilityCard } from "@/components/FacilityCard";
import { useApp } from "@/context/AppContext";
import type { CostEstimateResponse, ProceduresMetaResponse } from "@/types/sehat";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function EstimatorPage() {
  const { profile, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const [meta, setMeta] = useState<ProceduresMetaResponse | null>(null);
  const [procedure, setProcedure] = useState("Normal Delivery");
  const [city, setCity] = useState("Bhopal");
  const [hasAyushman, setHasAyushman] = useState(false);

  const [estimate, setEstimate] = useState<CostEstimateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (profile.district) setCity(profile.district);
    if (profile.preferences.hasAyushmanCard) setHasAyushman(true);
  }, [isHydrated, profile]);

  useEffect(() => {
    fetch(`${API_BASE}/costs/procedures`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProceduresMetaResponse | null) => {
        if (data) {
          setMeta(data);
          if (data.procedures.length > 0) {
            setProcedure(data.procedures[0].procedure_name);
          }
        }
      })
      .catch(() => {
        // Handled when estimate runs
      });
  }, []);

  const runEstimate = useCallback(async () => {
    if (!procedure) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/costs/estimate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          procedure_name: procedure,
          city,
          state: profile.state || undefined,
          has_ayushman_card: hasAyushman,
          area_type: profile.areaType || "rural",
        }),
      });
      if (res.status === 404) {
        setError(
          `No cost benchmark data is available for "${procedure}" in ${city}. Sehat Orbit does not substitute unrelated cities' prices.`
        );
        setEstimate(null);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: CostEstimateResponse = await res.json();
      setEstimate(data);
    } catch {
      setError(
        "Unable to load cost estimate. Please ensure the FastAPI backend is running on port 8000."
      );
      setEstimate(null);
    } finally {
      setLoading(false);
    }
  }, [procedure, city, profile.state, profile.areaType, hasAyushman]);

  useEffect(() => {
    if (!isHydrated) return;
    runEstimate();
  }, [isHydrated, runEstimate]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <Calculator className="h-3.5 w-3.5" />
            Healthcare Cost Intelligence
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {isHi ? "पारदर्शी उपचार खर्च अनुमान" : "Transparent Treatment Cost Estimator"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare indicative government and private procedure cost ranges
            using transparent rule-based benchmarks.
          </p>
        </div>

        {/* DEMO DATA Banner */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>{isHi ? "डेमो डेटा (DEMO DATA):" : "DEMO DATA:"}</strong>{" "}
            {isHi
              ? "नीचे दिए गए सभी खर्च नियम-आधारित अनुमान हैं, आधिकारिक अस्पताल कोटेशन नहीं।"
              : "All cost figures below are illustrative rule-based demo benchmarks for planning awareness, not official hospital quotations."}
          </div>
        </div>

        {/* Selector Controls */}
        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3">
          <div>
            <label
              htmlFor="est-proc"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              {isHi ? "प्रक्रिया चुनें" : "Select Procedure"}
            </label>
            <select
              id="est-proc"
              value={procedure}
              onChange={(e) => setProcedure(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-xs font-semibold focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {(
                meta?.procedures || [
                  { procedure_name: "Normal Delivery", specialty: "Gynecology" },
                ]
              ).map((p) => (
                <option key={p.procedure_name} value={p.procedure_name}>
                  {p.procedure_name} ({p.specialty})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="est-city"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              {isHi ? "शहर / क्षेत्र" : "City / Region"}
            </label>
            <select
              id="est-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-xs font-semibold focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {(meta?.cities || ["Bhopal", "Varanasi", "Lucknow", "Delhi"]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={hasAyushman}
                onChange={(e) => setHasAyushman(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              {isHi ? "मेरे पास आयुष्मान भारत कार्ड है" : "I have an Ayushman Bharat Card"}
            </label>
          </div>
        </section>

        {/* Results */}
        {loading ? (
          <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-14 text-sm text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-700" />
            Calculating indicative cost breakdown...
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-rose-600" />
            <p className="mt-2 text-sm font-bold text-slate-900">{error}</p>
          </div>
        ) : estimate ? (
          <div className="space-y-6">
            {/* Govt vs Private Comparison Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              {estimate.government_range && (
                <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                      {isHi ? "सरकारी अस्पताल" : "Government Facility"}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                      {isHi ? "डेमो डेटा" : "DEMO DATA"}
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <BadgeIndianRupee className="h-5 w-5 text-emerald-600" />
                    <span className="text-2xl font-extrabold text-slate-900">
                      ₹{estimate.government_range.min_cost_inr.toLocaleString("en-IN")} – ₹
                      {estimate.government_range.max_cost_inr.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {estimate.government_range.city},{" "}
                    {estimate.government_range.state} • Verified:{" "}
                    {estimate.government_range.last_verified_date}
                  </p>
                </div>
              )}

              {estimate.private_range && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                      {isHi ? "निजी अस्पताल" : "Private Facility"}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                      {isHi ? "डेमो डेटा" : "DEMO DATA"}
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <BadgeIndianRupee className="h-5 w-5 text-teal-700" />
                    <span className="text-2xl font-extrabold text-slate-900">
                      ₹{estimate.private_range.min_cost_inr.toLocaleString("en-IN")} – ₹
                      {estimate.private_range.max_cost_inr.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {estimate.private_range.city},{" "}
                    {estimate.private_range.state} • Verified:{" "}
                    {estimate.private_range.last_verified_date}
                  </p>
                </div>
              )}
            </div>

            {/* Scheme Savings Guidance */}
            <div className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-teal-950">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <strong>Scheme Guidance:</strong> {estimate.scheme_guidance_note}
                {estimate.estimated_ayushman_savings_inr != null && (
                  <span className="ml-1 font-bold text-emerald-800">
                    (Indicative PM-JAY coverage value up to ~₹
                    {estimate.estimated_ayushman_savings_inr.toLocaleString("en-IN")}
                    , subject to official eligibility &amp; empanelment.)
                  </span>
                )}
              </div>
            </div>

            {/* Recharts Cost Breakdown */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  {isHi
                    ? `संभावित खर्च विवरण (${estimate.procedure_name})`
                    : `Indicative Cost Breakdown (${estimate.procedure_name})`}
                </h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                  DEMO DATA
                </span>
              </div>
              <CostChart data={estimate.breakdown} />
            </div>

            {/* Connected Facilities from Discovery Engine */}
            {estimate.related_facilities.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isHi
                    ? `${estimate.selected_city} में संबंधित केंद्र (डेमो)`
                    : `Related Facilities in ${estimate.selected_city} (Demo)`}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {estimate.related_facilities.map((fac) => (
                    <FacilityCard key={fac.id} facility={fac} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
