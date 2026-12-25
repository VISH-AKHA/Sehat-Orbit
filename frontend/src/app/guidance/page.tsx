"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  HeartHandshake,
  Info,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface GuidanceSessionItem {
  id: string;
  topic: string;
  is_sponsored: boolean;
  fee_inr: number;
  payment_status: string;
  summary: {
    recommended_facilities: string[];
    relevant_schemes: string[];
    next_pathway_stage: string;
    note: string;
  };
  created_at: string;
}

export default function GuidancePage() {
  const { user, profile, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";
  const [topic, setTopic] = useState("Normal Delivery");
  const [requestSponsorship, setRequestSponsorship] = useState(false);
  const [sessions, setSessions] = useState<GuidanceSessionItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = async () => {
    if (!user) return;
    const res = await fetch(`${API_BASE}/guidance/sessions`, {
      credentials: "include",
    });
    if (res.ok) {
      setSessions((await res.json()).items || []);
    }
  };

  useEffect(() => {
    if (isHydrated && user) loadSessions();
  }, [isHydrated, user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/guidance/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          topic,
          area_type: profile.areaType || "rural",
          district: profile.district || "Bhopal",
          state: profile.state || "Madhya Pradesh",
          request_sponsorship: requestSponsorship,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Could not create session.");
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Optional Personalised Guidance Session
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {isHi
              ? "निःशुल्क व्यक्तिगत स्वास्थ्य मार्गदर्शन सारांश"
              : "Free Personalised Healthcare Access Summary"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Facility discovery, government schemes, emergency help, AI guidance,
            and personalised summaries are <strong>100% free</strong> for all
            patients.
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>
            <strong>Free Healthcare Access:</strong> All guidance summaries are
            free (₹0). No payments or online transactions are required.
          </span>
        </div>

        {isHydrated && !user ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
            <Lock className="mx-auto h-8 w-8 text-teal-700" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              Sign In to Generate a Personalised Guidance Summary
            </h2>
            <Link
              href="/auth?mode=login"
              className="mt-4 inline-block rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <>
            <form
              onSubmit={handleCreate}
              className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Healthcare Topic / Need
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold"
                  >
                    <option value="Normal Delivery">Maternal / Normal Delivery</option>
                    <option value="Cardiology">Cardiology Specialist Care</option>
                    <option value="Cataract Surgery">Cataract Surgery</option>
                    <option value="Free OPD">Primary OPD / Fever Care</option>
                    <option value="MRI/CT">MRI / CT Diagnostics</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                    <input
                      type="checkbox"
                      checked={requestSponsorship}
                      onChange={(e) => setRequestSponsorship(e.target.checked)}
                      className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
                    />
                    <HeartHandshake className="h-4 w-4 text-emerald-700" />
                    Request Sponsored Free Access (₹0)
                  </label>
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-rose-600">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {requestSponsorship
                  ? "Generate Sponsored Guidance (Free)"
                  : "Generate Free Guidance Summary"}
              </button>
            </form>

            {sessions.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  Your Guidance Summaries
                </h2>
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {s.topic}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {s.is_sponsored ? "Sponsored Free" : "Free Access"}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600">
                      <strong>Next Pathway Stage:</strong>{" "}
                      {s.summary.next_pathway_stage}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      <strong>Facilities:</strong>{" "}
                      {s.summary.recommended_facilities.join(", ") || "See Discover"}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      <strong>Relevant Schemes:</strong>{" "}
                      {s.summary.relevant_schemes.join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
