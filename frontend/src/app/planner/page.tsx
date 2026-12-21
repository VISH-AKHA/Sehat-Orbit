"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarHeart,
  CheckCircle2,
  Clock,
  Info,
  List,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface Appointment {
  id: string;
  title: string;
  facility_name: string;
  purpose: string;
  scheduled_at: string;
  status: "upcoming" | "completed" | "cancelled";
}

interface Reminder {
  id: string;
  reminder_type: "personal" | "diagnostic_test" | "prescription_ref" | "followup";
  title: string;
  due_at: string;
  notes: string;
  is_completed: boolean;
}

export default function PlannerPage() {
  const { user, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [disclaimer, setDisclaimer] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const [apptFilter, setApptFilter] = useState<"upcoming" | "past">("upcoming");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  // Appointment form
  const [editingApptId, setEditingApptId] = useState<string | null>(null);
  const [apptTitle, setApptTitle] = useState("");
  const [apptFacility, setApptFacility] = useState("");
  const [apptPurpose, setApptPurpose] = useState("");
  const [apptDateTime, setApptDateTime] = useState("");
  const [apptSaving, setApptSaving] = useState(false);

  // Reminder form
  const [remType, setRemType] = useState<Reminder["reminder_type"]>("personal");
  const [remTitle, setRemTitle] = useState("");
  const [remDue, setRemDue] = useState("");
  const [remNotes, setRemNotes] = useState("");
  const [remSaving, setRemSaving] = useState(false);

  const loadPlanner = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/planner`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAppointments(data.appointments || []);
      setReminders(data.reminders || []);
      setDisclaimer(data.disclaimer || "");
    } catch {
      setError("Could not load your healthcare planner. Please ensure you are signed in.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isHydrated && user) loadPlanner();
  }, [isHydrated, user, loadPlanner]);

  const handleSaveAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptTitle.trim() || !apptFacility.trim() || !apptPurpose.trim() || !apptDateTime) {
      setError("Please fill in all appointment fields.");
      return;
    }
    setApptSaving(true);
    setError(null);
    try {
      const url = editingApptId
        ? `${API_BASE}/planner/appointments/${editingApptId}`
        : `${API_BASE}/planner/appointments`;
      const method = editingApptId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: apptTitle.trim(),
          facility_name: apptFacility.trim(),
          purpose: apptPurpose.trim(),
          scheduled_at: apptDateTime,
        }),
      });
      if (!res.ok) throw new Error("Failed to save appointment");
      setEditingApptId(null);
      setApptTitle("");
      setApptFacility("");
      setApptPurpose("");
      setApptDateTime("");
      await loadPlanner();
    } catch {
      setError("Could not save appointment.");
    } finally {
      setApptSaving(false);
    }
  };

  const handleToggleApptComplete = async (appt: Appointment) => {
    const nextStatus = appt.status === "completed" ? "upcoming" : "completed";
    await fetch(`${API_BASE}/planner/appointments/${appt.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadPlanner();
  };

  const handleDeleteAppt = async (id: string) => {
    await fetch(`${API_BASE}/planner/appointments/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    await loadPlanner();
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remDue) {
      setError("Please enter a reminder title and due date/time.");
      return;
    }
    setRemSaving(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/planner/reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          reminder_type: remType,
          title: remTitle.trim(),
          due_at: remDue,
          notes: remNotes.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed to add reminder");
      setRemTitle("");
      setRemDue("");
      setRemNotes("");
      await loadPlanner();
    } catch {
      setError("Could not add reminder.");
    } finally {
      setRemSaving(false);
    }
  };

  const handleToggleReminder = async (rem: Reminder) => {
    await fetch(`${API_BASE}/planner/reminders/${rem.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ is_completed: !rem.is_completed }),
    });
    await loadPlanner();
  };

  const handleNotifyReminder = async (rem: Reminder) => {
    setNotifyMsg(null);
    const res = await fetch(`${API_BASE}/planner/reminders/${rem.id}/notify`, {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json();
    setNotifyMsg(
      res.ok
        ? data.sent
          ? `Email notification sent for "${rem.title}".`
          : data.detail || "Reminder saved locally (SMTP not configured)."
        : data.detail || "Could not trigger notification."
    );
  };

  if (isHydrated && !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Lock className="mx-auto h-8 w-8 text-teal-700" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">
            Sign In to Access Health Planner
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Personal appointments and reminders are private to your
            authenticated patient account.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/auth?mode=login"
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              Sign In
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const filteredAppointments = appointments.filter((a) =>
    apptFilter === "upcoming" ? a.status === "upcoming" : a.status !== "upcoming"
  );

  // Group appointments by date for Calendar view
  const groupedByDate = filteredAppointments.reduce<Record<string, Appointment[]>>(
    (acc, appt) => {
      const dateKey = appt.scheduled_at.slice(0, 10);
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(appt);
      return acc;
    },
    {}
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              <CalendarHeart className="h-3.5 w-3.5" />
              Personal Healthcare Planner
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {isHi ? "अपॉइंटमेंट और स्वास्थ्य रिमाइंडर" : "Appointments & Care Reminders"}
            </h1>
          </div>

          <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 ${
                viewMode === "list" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 ${
                viewMode === "calendar" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              By Date
            </button>
          </div>
        </div>

        {disclaimer && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{disclaimer}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl bg-rose-50 p-3.5 text-xs font-semibold text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Appointments Column */}
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isHi ? "अपॉइंटमेंट्स" : "Appointments"}
                </h2>
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setApptFilter("upcoming")}
                    className={`rounded-lg px-3 py-1 ${
                      apptFilter === "upcoming" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    {isHi ? "आगामी" : "Upcoming"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setApptFilter("past")}
                    className={`rounded-lg px-3 py-1 ${
                      apptFilter === "past" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    {isHi ? "पूर्ण / पिछले" : "Completed / Past"}
                  </button>
                </div>
            </div>

            <form onSubmit={handleSaveAppointment} className="grid gap-2.5 rounded-2xl bg-slate-50 p-4">
              <div className="text-xs font-bold text-slate-700">
                {editingApptId
                  ? isHi
                    ? "अपॉइंटमेंट संपादित करें"
                    : "Edit Appointment"
                  : isHi
                    ? "नया अपॉइंटमेंट जोड़ें"
                    : "Add New Appointment"}
              </div>
              <input
                type="text"
                value={apptTitle}
                onChange={(e) => setApptTitle(e.target.value)}
                placeholder={isHi ? "शीर्षक (जैसे सामान्य जांच)" : "Title (e.g. General Checkup)"}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
              />
              <input
                type="text"
                value={apptFacility}
                onChange={(e) => setApptFacility(e.target.value)}
                placeholder={isHi ? "अस्पताल / डॉक्टर का नाम" : "Facility / Doctor Name"}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={apptPurpose}
                  onChange={(e) => setApptPurpose(e.target.value)}
                  placeholder={isHi ? "उद्देश्य (जैसे फॉलो-अप)" : "Purpose (e.g. Follow-up)"}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                />
                <input
                  type="datetime-local"
                  value={apptDateTime}
                  onChange={(e) => setApptDateTime(e.target.value)}
                  aria-label="Appointment date and time"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={apptSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {apptSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {editingApptId
                    ? isHi
                      ? "अपॉइंटमेंट अपडेट करें"
                      : "Update Appointment"
                    : isHi
                      ? "अपॉइंटमेंट सहेजें"
                      : "Save Appointment"}
                </button>
                {editingApptId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingApptId(null);
                      setApptTitle("");
                      setApptFacility("");
                      setApptPurpose("");
                      setApptDateTime("");
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            {loading ? (
              <div className="py-6 text-center text-xs text-slate-500">
                Loading appointments...
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No {apptFilter} appointments found.
              </div>
            ) : viewMode === "list" ? (
              <div className="space-y-3">
                {filteredAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900">
                        {appt.title}
                      </div>
                      <div className="text-xs text-slate-600">
                        {appt.facility_name} • {appt.purpose}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                        <Clock className="h-3 w-3" />
                        {appt.scheduled_at.replace("T", " ")}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleApptComplete(appt)}
                        title="Toggle completed"
                        className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingApptId(appt.id);
                          setApptTitle(appt.title);
                          setApptFacility(appt.facility_name);
                          setApptPurpose(appt.purpose);
                          setApptDateTime(appt.scheduled_at.slice(0, 16));
                        }}
                        title="Edit appointment"
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAppt(appt.id)}
                        title="Delete appointment"
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(groupedByDate).map(([dateKey, list]) => (
                  <div key={dateKey} className="rounded-2xl border border-slate-200 p-3">
                    <div className="mb-2 text-xs font-extrabold text-teal-800">
                      {dateKey}
                    </div>
                    <div className="space-y-2">
                      {list.map((a) => (
                        <div key={a.id} className="flex items-center justify-between text-xs">
                          <span>
                            <strong>{a.title}</strong> ({a.facility_name})
                          </span>
                          <span className="text-slate-500">
                            {a.scheduled_at.slice(11, 16)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Reminders Column */}
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900">
              {isHi ? "स्वास्थ्य और जांच रिमाइंडर" : "Health & Diagnostic Reminders"}
            </h2>

            <form onSubmit={handleAddReminder} className="grid gap-2.5 rounded-2xl bg-slate-50 p-4">
              <div className="text-xs font-bold text-slate-700">
                Add Reminder (no auto-generated medication instructions)
              </div>
              <select
                value={remType}
                onChange={(e) =>
                  setRemType(e.target.value as Reminder["reminder_type"])
                }
                aria-label="Reminder type"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
              >
                <option value="personal">Personal Care Reminder</option>
                <option value="diagnostic_test">Diagnostic Test Reminder</option>
                <option value="prescription_ref">
                  Existing Prescription Reminder (Doctor-prescribed)
                </option>
                <option value="followup">Follow-up Visit</option>
              </select>
              <input
                type="text"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Reminder title (e.g. Fasting blood test)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="datetime-local"
                  value={remDue}
                  onChange={(e) => setRemDue(e.target.value)}
                  aria-label="Reminder due date and time"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  placeholder="Brief personal note (optional)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={remSaving}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {remSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {isHi ? "रिमाइंडर जोड़ें" : "Add Reminder"}
              </button>
            </form>

            {notifyMsg && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900">
                {notifyMsg}
              </div>
            )}

            {reminders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No reminders yet. Add a diagnostic test or follow-up reminder above.
              </div>
            ) : (
              <div className="space-y-2.5">
                {reminders.map((rem) => (
                  <label
                    key={rem.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                      rem.is_completed
                        ? "border-slate-200 bg-slate-50 opacity-70"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={rem.is_completed}
                      onChange={() => handleToggleReminder(rem)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    <div className="flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`text-sm font-bold ${
                            rem.is_completed
                              ? "text-slate-500 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {rem.title}
                        </div>
                        {!rem.is_completed && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              handleNotifyReminder(rem);
                            }}
                            className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                          >
                            {isHi ? "ईमेल सूचना" : "Notify"}
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {rem.reminder_type.replace("_", " ")} •{" "}
                        {rem.due_at.replace("T", " ")}
                      </div>
                      {rem.notes && (
                        <div className="text-xs text-slate-600">{rem.notes}</div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
