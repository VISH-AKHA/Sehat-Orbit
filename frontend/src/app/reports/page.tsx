"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BellPlus,
  CheckCircle2,
  FileSearch,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface ExtractedTestItem {
  test_name: string;
  value: string;
  unit: string;
}

interface MedicalReportItem {
  id: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  report_date: string | null;
  extracted_tests: ExtractedTestItem[];
  follow_up_instructions: string | null;
  follow_up_date: string | null;
  summary_en: string;
  summary_hi: string;
  extraction_status: string;
  created_at: string;
  disclaimer: string;
}

export default function ReportsPage() {
  const { user, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const [reports, setReports] = useState<MedicalReportItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Reminder creation state per report
  const [remReportId, setRemReportId] = useState<string | null>(null);
  const [remTitle, setRemTitle] = useState("");
  const [remDue, setRemDue] = useState("");
  const [remSaving, setRemSaving] = useState(false);

  // Review / edit extracted info state
  const [revReportId, setRevReportId] = useState<string | null>(null);
  const [revDate, setRevDate] = useState("");
  const [revFollowUp, setRevFollowUp] = useState("");
  const [revFollowDate, setRevFollowDate] = useState("");
  const [revSaving, setRevSaving] = useState(false);

  const loadReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/reports`, {
        credentials: "include",
      });
      if (res.ok) {
        setReports((await res.json()).items || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isHydrated && user) loadReports();
  }, [isHydrated, user, loadReports]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    if (!selectedFile) {
      setError(
        isHi
          ? "कृपया PDF, JPG या PNG रिपोर्ट फ़ाइल चुनें।"
          : "Please select a PDF, JPG, or PNG report file."
      );
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError(
        isHi ? "फ़ाइल का आकार 5 MB से कम होना चाहिए।" : "File must be under 5 MB."
      );
      return;
    }
    if (!consentAccepted) {
      setError(
        isHi
          ? "रिपोर्ट अपलोड करने से पहले कृपया सहमति स्वीकार करें।"
          : "Please accept the privacy consent before uploading."
      );
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("consent_accepted", "true");

      const res = await fetch(`${API_BASE}/reports/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Upload failed.");
      setSelectedFile(null);
      setStatusMsg(
        isHi
          ? "रिपोर्ट सुरक्षित रूप से अपलोड और विश्लेषित की गई।"
          : "Report securely uploaded and analysed."
      );
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remReportId || !remTitle.trim() || !remDue) return;
    setRemSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/reports/${remReportId}/create-reminder`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            title: remTitle.trim(),
            due_at: remDue,
            notes: "Confirmed from Medical Report Analyser",
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Could not create reminder.");
      setRemReportId(null);
      setRemTitle("");
      setRemDue("");
      setStatusMsg(
        isHi
          ? "फॉलो-अप रिमाइंडर आपके हेल्थ प्लानर में जोड़ दिया गया।"
          : "Follow-up reminder added to your Health Planner."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reminder creation failed.");
    } finally {
      setRemSaving(false);
    }
  };

  const handleSaveReview = async (e: React.FormEvent, existingTests: ExtractedTestItem[]) => {
    e.preventDefault();
    if (!revReportId) return;
    setRevSaving(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/reports/${revReportId}/review`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          report_date: revDate.trim() || null,
          extracted_tests: existingTests,
          follow_up_instructions: revFollowUp.trim() || null,
          follow_up_date: revFollowDate.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("Could not save review.");
      setRevReportId(null);
      setStatusMsg(
        isHi ? "रिपोर्ट विवरण की पुष्टि और अपडेट किया गया।" : "Report details reviewed and confirmed."
      );
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review update failed.");
    } finally {
      setRevSaving(false);
    }
  };

  const handleDeleteReport = async (id: string) => {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      setStatusMsg(
        isHi ? "रिपोर्ट और फ़ाइल स्थायी रूप से हटा दी गई।" : "Report and stored file permanently deleted."
      );
      await loadReports();
    }
  };

  if (isHydrated && !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Lock className="mx-auto h-8 w-8 text-teal-700" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">
            {isHi ? "साइन इन आवश्यक है" : "Sign In Required"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isHi
              ? "आपकी मेडिकल रिपोर्ट निजी और संवेदनशील हैं। अपलोड और विश्लेषण के लिए साइन इन करें।"
              : "Medical reports are private personal health information. Sign in to upload and manage your reports."}
          </p>
          <Link
            href="/auth?mode=login"
            className="mt-5 inline-block rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white"
          >
            {isHi ? "साइन इन करें" : "Sign In"}
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <FileSearch className="h-3.5 w-3.5" />
            {isHi ? "मेडिकल रिपोर्ट विश्लेषक" : "Medical Report Analyser"}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {isHi
              ? "अपनी लैब रिपोर्ट सरल भाषा में समझें"
              : "Understand Your Lab Reports in Simple Language"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isHi
              ? "PDF, JPG या PNG रिपोर्ट अपलोड करें। यह केवल जानकारी के लिए है—बीमारी की पहचान या दवा की सलाह नहीं देता।"
              : "Upload PDF, JPG, or PNG reports for plain-language explanations and follow-up reminders. Never diagnoses or prescribes."}
          </p>
        </div>

        {/* Upload Card */}
        <form
          onSubmit={handleUpload}
          className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start gap-2 rounded-2xl border border-teal-200 bg-teal-50/60 p-3.5 text-xs text-teal-950">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <span>
              {isHi
                ? "गोपनीयता सुरक्षा: आपकी रिपोर्ट केवल आपके खाते से जुड़ी रहती हैं और किसी अस्पताल, संस्थान या एडमिन को नहीं दिखाई जातीं।"
                : "Privacy Protection: Your uploaded reports are strictly private to your account and are never exposed to hospitals, institutions, or other users."}
            </span>
          </div>

          <div>
            <label
              htmlFor="report-file"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              {isHi
                ? "रिपोर्ट फ़ाइल चुनें (PDF, JPG, PNG — अधिकतम 5 MB)"
                : "Select Report File (PDF, JPG, PNG — Max 5 MB)"}
            </label>
            <input
              id="report-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            <span>
              {isHi
                ? "मैं अपनी रिपोर्ट को सुरक्षित विश्लेषण और रिमाइंडर बनाने के लिए प्रोसेस करने की सहमति देता/देती हूँ।"
                : "I consent to securely storing and analysing this report solely for my personal understanding and follow-up reminders."}
            </span>
          </label>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {statusMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {isHi ? "रिपोर्ट अपलोड व विश्लेषण करें" : "Upload & Analyse Report"}
          </button>
        </form>

        {/* Reports List */}
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">
            {isHi ? "रिपोर्ट लोड हो रही हैं..." : "Loading reports..."}
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            {isHi
              ? "अभी तक कोई रिपोर्ट अपलोड नहीं की गई है।"
              : "No medical reports uploaded yet."}
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((rep) => (
              <article
                key={rep.id}
                className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      {rep.original_filename}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {rep.report_date
                        ? `Report Date: ${rep.report_date}`
                        : "Report Date: Not detected"}{" "}
                      • Status: {rep.extraction_status}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await fetch(
                            `${API_BASE}/reports/${rep.id}/presigned-url`,
                            { credentials: "include" }
                          );
                          if (res.ok) {
                            const data = await res.json();
                            const target =
                              data.storage_backend === "s3"
                                ? data.url
                                : `${API_BASE}/reports/${rep.id}/file`;
                            window.open(target, "_blank", "noopener,noreferrer");
                            return;
                          }
                        } catch {
                          // fallback below
                        }
                        window.open(
                          `${API_BASE}/reports/${rep.id}/file`,
                          "_blank",
                          "noopener,noreferrer"
                        );
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {isHi ? "मूल रिपोर्ट देखें" : "View Original"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setRevReportId(rep.id);
                        setRevDate(rep.report_date || "");
                        setRevFollowUp(rep.follow_up_instructions || "");
                        setRevFollowDate(rep.follow_up_date || "");
                      }}
                      className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
                    >
                      {isHi ? "समीक्षा / संपादन" : "Review / Confirm"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setRemReportId(rep.id);
                        setRemTitle(
                          rep.follow_up_instructions
                            ? `Follow-up: ${rep.follow_up_instructions.slice(0, 60)}`
                            : `Doctor follow-up (${rep.original_filename})`
                        );
                        setRemDue(
                          rep.follow_up_date && /^\d{4}-\d{2}-\d{2}$/.test(rep.follow_up_date)
                            ? `${rep.follow_up_date}T10:00`
                            : ""
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <BellPlus className="h-3.5 w-3.5" />
                      {isHi ? "रिमाइंडर जोड़ें" : "Create Reminder"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteReport(rep.id)}
                      title="Delete report"
                      className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
                  {isHi ? rep.summary_hi : rep.summary_en}
                </div>

                {rep.extracted_tests.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-1.5 pr-3">
                            {isHi ? "जांच का नाम" : "Test Name"}
                          </th>
                          <th className="py-1.5 pr-3">
                            {isHi ? "मान" : "Value"}
                          </th>
                          <th className="py-1.5">
                            {isHi ? "इकाई" : "Unit"}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rep.extracted_tests.map((t, idx) => (
                          <tr key={`${rep.id}-t-${idx}`}>
                            <td className="py-1.5 pr-3 font-semibold">{t.test_name}</td>
                            <td className="py-1.5 pr-3">{t.value}</td>
                            <td className="py-1.5 text-slate-500">{t.unit || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {revReportId === rep.id && (
                  <form
                    onSubmit={(e) => handleSaveReview(e, rep.extracted_tests)}
                    className="grid gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 sm:grid-cols-3"
                  >
                    <input
                      type="text"
                      value={revDate}
                      onChange={(e) => setRevDate(e.target.value)}
                      placeholder={isHi ? "रिपोर्ट तिथि (YYYY-MM-DD)" : "Report date (YYYY-MM-DD)"}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={revFollowDate}
                      onChange={(e) => setRevFollowDate(e.target.value)}
                      placeholder={isHi ? "फॉलो-अप तिथि (YYYY-MM-DD)" : "Follow-up date (YYYY-MM-DD)"}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={revFollowUp}
                      onChange={(e) => setRevFollowUp(e.target.value)}
                      placeholder={isHi ? "फॉलो-अप निर्देश" : "Follow-up instructions"}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex gap-2 sm:col-span-3">
                      <button
                        type="submit"
                        disabled={revSaving}
                        className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
                      >
                        {revSaving ? "..." : isHi ? "विवरण की पुष्टि करें" : "Confirm Details"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevReportId(null)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                      >
                        {isHi ? "रद्द करें" : "Cancel"}
                      </button>
                    </div>
                  </form>
                )}

                {remReportId === rep.id && (
                  <form
                    onSubmit={handleCreateReminder}
                    className="grid gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-3"
                  >
                    <input
                      type="text"
                      value={remTitle}
                      onChange={(e) => setRemTitle(e.target.value)}
                      placeholder="Reminder title *"
                      required
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
                    />
                    <input
                      type="datetime-local"
                      value={remDue}
                      onChange={(e) => setRemDue(e.target.value)}
                      required
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex gap-2 sm:col-span-3">
                      <button
                        type="submit"
                        disabled={remSaving}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                      >
                        {remSaving ? "Saving..." : isHi ? "प्लानर में सहेजें" : "Save to Health Planner"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemReportId(null)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                      >
                        {isHi ? "रद्द करें" : "Cancel"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex items-start gap-2 text-[11px] text-slate-500">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{rep.disclaimer}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
