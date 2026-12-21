"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  GitBranch,
  Info,
  Loader2,
  PhoneCall,
} from "lucide-react";
import { FacilityCard } from "@/components/FacilityCard";
import { useApp } from "@/context/AppContext";
import type { AreaType, Facility } from "@/types/sehat";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface PathwayStage {
  stage_id: string;
  order: number;
  title: string;
  when_to_visit: string;
}

interface ReferralSuggestResult {
  emergency_bypass: boolean;
  emergency_message?: string | null;
  recommended_facility?: Facility | null;
  reason: string;
  next_pathway_stage: string;
  alternative_facilities: Facility[];
  missing_facility_notice?: string | null;
  disclaimer: string;
}

export function ReferralNavigator({
  areaType,
  district,
  userLat,
  userLng,
}: {
  areaType: AreaType;
  district: string;
  userLat: number | null;
  userLng: number | null;
}) {
  const { uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";
  const [stages, setStages] = useState<PathwayStage[]>([]);
  const [flowSummary, setFlowSummary] = useState("");
  const [requiredService, setRequiredService] = useState("Normal Delivery");
  const [currentStage, setCurrentStage] = useState("village");
  const [isUrgent, setIsUrgent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReferralSuggestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/referrals/pathways`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setStages(data.stages || []);
          setFlowSummary(data.flow_summary || "");
        }
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const handleSuggest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/referrals/suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          required_service: requiredService,
          current_stage: currentStage,
          area_type: areaType,
          district: district || undefined,
          lat: userLat,
          lng: userLng,
          prefer_government: areaType === "rural",
          is_urgent: isUrgent,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setResult(await res.json());
    } catch {
      setError("Could not generate referral suggestion. Ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-teal-200/80 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <GitBranch className="h-3.5 w-3.5" />
            {isHi ? "ग्रामीण-से-शहरी रेफरल मार्ग" : "Rural-to-Urban Referral Pathways"}
          </span>
          <h2 className="mt-2 text-lg font-extrabold text-slate-900">
            {isHi ? "अगले स्तर का इलाज और रेफरल मार्गदर्शन" : "Next-Level Care & Referral Guidance"}
          </h2>
          {flowSummary && (
            <p className="mt-1 text-xs font-semibold text-teal-700">
              {flowSummary}
            </p>
          )}
        </div>
      </div>

      {stages.length > 0 && (
        <div className="mt-4 grid gap-2 sm:grid-cols-5">
          {stages.map((st) => (
            <div
              key={st.stage_id}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-[11px]"
            >
              <div className="font-extrabold text-teal-800">
                {st.order}. {st.title}
              </div>
              <p className="mt-1 text-slate-600">{st.when_to_visit}</p>
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSuggest}
        className="mt-5 grid gap-3 sm:grid-cols-4"
      >
        <select
          value={requiredService}
          onChange={(e) => setRequiredService(e.target.value)}
          aria-label="Required healthcare service"
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold focus:border-teal-600 focus:bg-white focus:outline-none"
        >
          <option value="Free OPD">Primary OPD / Fever</option>
          <option value="Normal Delivery">Maternal / Normal Delivery</option>
          <option value="X-Ray">X-Ray / Basic Imaging</option>
          <option value="Cardiology">Cardiology Specialist</option>
          <option value="Orthopedics">Orthopedics</option>
          <option value="MRI/CT">MRI / CT Diagnostics</option>
          <option value="Emergency">Emergency Care</option>
        </select>

        <select
          value={currentStage}
          onChange={(e) => setCurrentStage(e.target.value)}
          aria-label="Current care stage"
          className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold focus:border-teal-600 focus:bg-white focus:outline-none"
        >
          <option value="village">Currently at: Village / Home</option>
          <option value="phc_aam">Currently at: PHC / AAM</option>
          <option value="chc">Currently at: CHC</option>
          <option value="district_hospital">Currently at: District Hospital</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-xs font-bold text-rose-800">
          <input
            type="checkbox"
            checked={isUrgent}
            onChange={(e) => setIsUrgent(e.target.checked)}
            className="h-4 w-4 rounded border-rose-300 text-rose-600"
          />
          Urgent / Red-Flag Symptoms
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
          {isHi ? "रेफरल सुझाव देखें" : "Suggest Referral"}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-xs font-semibold text-rose-600">{error}</p>
      )}

      {result && (
        <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
          {result.emergency_bypass && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{result.emergency_message}</span>
              </div>
              <a
                href="tel:108"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call 108 Now
              </a>
            </div>
          )}

          <div className="rounded-2xl bg-slate-50 p-4 text-xs">
            <div className="font-bold text-slate-900">
              Suggested Stage: {result.next_pathway_stage}
            </div>
            <p className="mt-1 text-slate-700">{result.reason}</p>
            {result.missing_facility_notice && (
              <p className="mt-1 font-semibold text-amber-800">
                {result.missing_facility_notice}
              </p>
            )}
          </div>

          {result.recommended_facility && (
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Suggested Facility
              </div>
              <FacilityCard facility={result.recommended_facility} />
            </div>
          )}

          {result.alternative_facilities.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Alternative Options
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {result.alternative_facilities.map((alt) => (
                  <FacilityCard key={alt.id} facility={alt} />
                ))}
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{result.disclaimer}</span>
          </div>
        </div>
      )}
    </section>
  );
}
