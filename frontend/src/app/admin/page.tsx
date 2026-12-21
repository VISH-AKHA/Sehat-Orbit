"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  FileWarning,
  Loader2,
  LogOut,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Logo } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useApp } from "@/context/AppContext";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

type AdminTab =
  | "overview"
  | "facilities"
  | "costs_schemes"
  | "referrals"
  | "business"
  | "logs_roles";

interface OverviewData {
  stats: {
    total_facilities: number;
    verified_facilities: number;
    unverified_facilities: number;
    rejected_facilities: number;
    demo_facilities: number;
    real_facilities: number;
    total_costs: number;
    demo_costs: number;
    total_schemes: number;
    active_schemes: number;
    users_by_role: Record<string, number>;
  };
  data_quality: {
    unverified_facilities_count: number;
    missing_info_facilities_count: number;
    missing_info_facilities: Array<{
      id: string;
      name: string;
      district: string;
      missing_fields: string[];
    }>;
    outdated_costs_count: number;
    missing_source_urls_count: number;
    records_requiring_review: Array<{
      id: string;
      name: string;
      district: string;
      verification_status: string;
      is_demo: boolean;
    }>;
  };
  facilities_by_type: Array<{ facility_type: string; count: number }>;
}

interface AdminFacilityRow {
  id: string;
  name: string;
  facility_type: string;
  ownership: string;
  district: string;
  state: string;
  is_verified: boolean;
  is_demo: boolean;
  verification_status: string;
  services: string[];
}

export default function AdminDashboardPage() {
  const { user, backendHealth, isHydrated, loginUser, logoutUser, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [facilities, setFacilities] = useState<AdminFacilityRow[]>([]);
  const [facTotal, setFacTotal] = useState(0);
  const [facPage, setFacPage] = useState(1);
  const [facSearch, setFacSearch] = useState("");
  const [facStatusFilter, setFacStatusFilter] = useState("");

  const [costs, setCosts] = useState<Array<Record<string, unknown>>>([]);
  const [schemes, setSchemes] = useState<Array<Record<string, unknown>>>([]);
  const [referralStages, setReferralStages] = useState<
    Array<{ order: number; title: string; when_to_visit: string }>
  >([]);
  const [bizAnalytics, setBizAnalytics] = useState<Record<
    string,
    string | number
  > | null>(null);
  const [users, setUsers] = useState<
    Array<{ id: string; email: string; full_name: string; role: string }>
  >([]);
  const [logs, setLogs] = useState<
    Array<{
      id: string;
      action: string;
      status: string;
      detail: string | null;
      created_at: string;
    }>
  >([]);
  const [institutions, setInstitutions] = useState<
    Array<{
      id: string;
      organisation_name: string;
      institution_type: string;
      approval_status: string;
      contact_email: string;
    }>
  >([]);

  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Add Facility form
  const [showAddFac, setShowAddFac] = useState(false);
  const [newFacName, setNewFacName] = useState("");
  const [newFacType, setNewFacType] = useState("clinic");
  const [newFacOwnership, setNewFacOwnership] = useState("private");
  const [newFacAddress, setNewFacAddress] = useState("");
  const [newFacDistrict, setNewFacDistrict] = useState("Bhopal");
  const [newFacState, setNewFacState] = useState("Madhya Pradesh");
  const [newFacServices, setNewFacServices] = useState("General OPD");

  const isAdmin = user?.role === "admin";

  const loadOverview = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/overview`, {
        credentials: "include",
      });
      if (res.ok) setOverview(await res.json());
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  const loadFacilities = useCallback(async () => {
    if (!isAdmin) return;
    const params = new URLSearchParams({
      page: String(facPage),
      page_size: "8",
    });
    if (facSearch.trim()) params.set("search", facSearch.trim());
    if (facStatusFilter) params.set("verification_status", facStatusFilter);
    const res = await fetch(`${API_BASE}/admin/facilities?${params.toString()}`, {
      credentials: "include",
    });
    if (res.ok) {
      const data = await res.json();
      setFacilities(data.items || []);
      setFacTotal(data.total || 0);
    }
  }, [isAdmin, facPage, facSearch, facStatusFilter]);

  const loadTabAuxData = useCallback(async () => {
    if (!isAdmin) return;
    if (tab === "costs_schemes") {
      const [cRes, sRes] = await Promise.all([
        fetch(`${API_BASE}/admin/costs`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/schemes`, { credentials: "include" }),
      ]);
      if (cRes.ok) setCosts((await cRes.json()).items || []);
      if (sRes.ok) setSchemes((await sRes.json()).items || []);
    } else if (tab === "referrals") {
      const rRes = await fetch(`${API_BASE}/admin/referrals`, {
        credentials: "include",
      });
      if (rRes.ok) setReferralStages((await rRes.json()).stages || []);
    } else if (tab === "business") {
      const bRes = await fetch(`${API_BASE}/admin/business-analytics`, {
        credentials: "include",
      });
      if (bRes.ok) setBizAnalytics(await bRes.json());
    } else if (tab === "logs_roles") {
      const [uRes, lRes, iRes] = await Promise.all([
        fetch(`${API_BASE}/admin/users`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/logs`, { credentials: "include" }),
        fetch(`${API_BASE}/admin/institutions`, { credentials: "include" }),
      ]);
      if (uRes.ok) setUsers((await uRes.json()).items || []);
      if (lRes.ok) setLogs((await lRes.json()).items || []);
      if (iRes.ok) setInstitutions((await iRes.json()).items || []);
    }
  }, [isAdmin, tab]);

  useEffect(() => {
    if (!isHydrated || !isAdmin) return;
    loadOverview();
    loadFacilities();
    loadTabAuxData();
  }, [isHydrated, isAdmin, loadOverview, loadFacilities, loadTabAuxData]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    setLoggingIn(true);
    try {
      await loginUser(loginEmail.trim(), loginPassword);
    } catch (err) {
      setLoginErr(err instanceof Error ? err.message : "Admin login failed.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleVerify = async (id: string, decision: "verified" | "rejected") => {
    setActionMsg(null);
    const res = await fetch(`${API_BASE}/admin/facilities/${id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ decision, notes: `Admin marked ${decision}` }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.detail || "Verification action failed.");
      return;
    }
    setActionMsg(`Facility marked as ${decision}.`);
    await Promise.all([loadOverview(), loadFacilities()]);
  };

  const handleDeleteFacility = async (id: string) => {
    const res = await fetch(`${API_BASE}/admin/facilities/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    setConfirmDelete(null);
    if (res.ok) {
      setActionMsg("Facility deleted.");
      await Promise.all([loadOverview(), loadFacilities()]);
    }
  };

  const handleAddFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFacName.trim() || !newFacAddress.trim()) {
      setActionMsg("Name and address are required.");
      return;
    }
    const res = await fetch(`${API_BASE}/admin/facilities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: newFacName.trim(),
        facility_type: newFacType,
        ownership: newFacOwnership,
        address: newFacAddress.trim(),
        district: newFacDistrict.trim(),
        state: newFacState.trim(),
        lat: 23.2599,
        lng: 77.4126,
        services: newFacServices
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        is_demo: true,
      }),
    });
    if (res.ok) {
      setShowAddFac(false);
      setNewFacName("");
      setNewFacAddress("");
      setActionMsg("Facility added as pending verification.");
      await Promise.all([loadOverview(), loadFacilities()]);
    }
  };

  const handleToggleDemo = async (
    targetType: "facility" | "cost",
    targetId: string,
    nextIsDemo: boolean
  ) => {
    await fetch(`${API_BASE}/admin/demo/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        target_type: targetType,
        target_id: targetId,
        is_demo: nextIsDemo,
      }),
    });
    await Promise.all([loadOverview(), loadFacilities(), loadTabAuxData()]);
  };

  const handleRoleChange = async (userId: string, role: string) => {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionMsg(data.detail || "Role change failed.");
      return;
    }
    setActionMsg(`Updated role to ${role}.`);
    await loadTabAuxData();
  };

  const handleApproveInstitution = async (
    accountId: string,
    decision: "approved" | "rejected"
  ) => {
    const res = await fetch(
      `${API_BASE}/admin/institutions/${accountId}/approve`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ decision, notes: `Admin ${decision}` }),
      }
    );
    if (res.ok) {
      setActionMsg(`Institution ${decision}.`);
      await loadTabAuxData();
    }
  };

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Checking administrator session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
          <div className="mb-5 flex justify-center">
            <Logo href="/" />
          </div>
          <h1 className="text-center text-xl font-extrabold text-slate-900">
            Sehat Orbit Admin Portal
          </h1>
          <p className="mt-1 text-center text-xs text-slate-500">
            Authorized administrators only. Patient data remains private.
          </p>

          {loginErr && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{loginErr}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
            <input
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Admin email"
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In as Administrator
            </button>
          </form>
          <p className="mt-4 text-center text-xs text-slate-500">
            <Link href="/" className="font-semibold text-teal-700 hover:underline">
              ← Return to Public Site
            </Link>
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">
            403 — Administrator Access Required
          </h1>
          <p className="mt-2 text-xs text-slate-600">
            You are signed in as <strong>{user.email}</strong> ({user.role}).
            Only authorized administrators can access this console.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
            >
              Go to Patient Dashboard
            </Link>
            <button
              type="button"
              onClick={logoutUser}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <div>
              <h1 className="text-base font-extrabold tracking-tight">
                {isHi
                  ? "सेहत ऑर्बिट — एडमिन और डेटा गुणवत्ता कंसोल"
                  : "SEHAT ORBIT — Admin & Data Quality Console"}
              </h1>
              <p className="text-[11px] text-slate-400">
                Signed in as {user.email} • System:{" "}
                {backendHealth ? "Healthy" : "Checking..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher compact />
            <Link
              href="/"
              className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={logoutUser}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "overview", label: isHi ? "अवलोकन व डेटा गुणवत्ता" : "Overview & Data Quality" },
              { id: "facilities", label: isHi ? "सुविधाएं व सत्यापन" : "Facilities & Verification" },
              { id: "costs_schemes", label: isHi ? "खर्च व योजनाएं" : "Costs & Schemes" },
              { id: "referrals", label: isHi ? "रेफरल मार्ग" : "Referral Pathways" },
              { id: "business", label: isHi ? "व्यवसाय विश्लेषण" : "Business Analytics" },
              { id: "logs_roles", label: isHi ? "भूमिकाएं व ऑडिट लॉग" : "Roles & Audit Logs" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                tab === t.id
                  ? "bg-teal-700 text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {actionMsg && (
          <div className="flex items-center justify-between rounded-2xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900">
            <span>{actionMsg}</span>
            <button
              type="button"
              onClick={() => setActionMsg(null)}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: Overview & Data Quality */}
        {tab === "overview" && overview && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Total Facilities
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {overview.stats.total_facilities}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {overview.stats.verified_facilities} verified •{" "}
                  {overview.stats.unverified_facilities} unverified
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Demo vs Real Records
                </div>
                <div className="mt-1 text-2xl font-extrabold text-amber-700">
                  {overview.stats.demo_facilities} Demo
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {overview.stats.real_facilities} non-demo facilities
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Cost Benchmarks
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {overview.stats.total_costs}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {overview.data_quality.outdated_costs_count} outdated (&gt;90d)
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Government Schemes
                </div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {overview.stats.active_schemes} / {overview.stats.total_schemes}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {overview.data_quality.missing_source_urls_count} missing URLs
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Institutional Registration Requests ({institutions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {institutions.length === 0 ? (
                  <p className="text-slate-500">No institutional registrations yet.</p>
                ) : (
                  institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <strong>{inst.organisation_name}</strong> ({inst.institution_type}) •{" "}
                        {inst.contact_email} — Status:{" "}
                        <span className="font-bold">{inst.approval_status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "rejected")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="mb-4 text-sm font-extrabold text-slate-900">
                  Facilities by Type (Real Database Counts)
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.facilities_by_type}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="facility_type" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Institutional Registration Requests ({institutions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {institutions.length === 0 ? (
                  <p className="text-slate-500">No institutional registrations yet.</p>
                ) : (
                  institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <strong>{inst.organisation_name}</strong> ({inst.institution_type}) •{" "}
                        {inst.contact_email} — Status:{" "}
                        <span className="font-bold">{inst.approval_status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "rejected")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <FileWarning className="h-4 w-4 text-amber-600" />
                  Data Quality &amp; Records Requiring Review
                </h2>
                <div className="mt-3 space-y-2 text-xs text-slate-700">
                  <p>
                    • Unverified facilities:{" "}
                    <strong>{overview.data_quality.unverified_facilities_count}</strong>
                  </p>
                  <p>
                    • Missing phone/pincode/services:{" "}
                    <strong>{overview.data_quality.missing_info_facilities_count}</strong>
                  </p>
                  <p>
                    • Outdated cost benchmarks:{" "}
                    <strong>{overview.data_quality.outdated_costs_count}</strong>
                  </p>
                </div>
                <div className="mt-4 max-h-44 space-y-1.5 overflow-y-auto">
                  {overview.data_quality.records_requiring_review.slice(0, 6).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {r.name} ({r.district})
                      </span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {r.verification_status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Facilities & Verification */}
        {tab === "facilities" && (
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={facSearch}
                    onChange={(e) => {
                      setFacSearch(e.target.value);
                      setFacPage(1);
                    }}
                    placeholder="Search facilities..."
                    className="rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-xs"
                  />
                </div>
                <select
                  value={facStatusFilter}
                  onChange={(e) => {
                    setFacStatusFilter(e.target.value);
                    setFacPage(1);
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">All Verification Status</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowAddFac((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Facility
              </button>
            </div>

            {showAddFac && (
              <form
                onSubmit={handleAddFacility}
                className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3"
              >
                <input
                  type="text"
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  placeholder="Facility Name *"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={newFacType}
                  onChange={(e) => setNewFacType(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="clinic">Clinic</option>
                  <option value="hospital">Hospital</option>
                  <option value="phc">PHC</option>
                  <option value="chc">CHC</option>
                  <option value="diagnostic_centre">Diagnostic Centre</option>
                </select>
                <select
                  value={newFacOwnership}
                  onChange={(e) => setNewFacOwnership(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="private">Private</option>
                  <option value="government">Government</option>
                  <option value="trust">Trust</option>
                </select>
                <input
                  type="text"
                  value={newFacAddress}
                  onChange={(e) => setNewFacAddress(e.target.value)}
                  placeholder="Address *"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newFacDistrict}
                  onChange={(e) => setNewFacDistrict(e.target.value)}
                  placeholder="District"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newFacServices}
                  onChange={(e) => setNewFacServices(e.target.value)}
                  placeholder="Services (comma-separated)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
                >
                  Create Facility
                </button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Location</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Dataset</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {facilities.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {f.name}
                      </td>
                      <td className="py-2.5 pr-3 capitalize">
                        {f.facility_type.replace(/_/g, " ")}
                      </td>
                      <td className="py-2.5 pr-3">
                        {f.district}, {f.state}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            f.is_verified
                              ? "bg-emerald-100 text-emerald-800"
                              : f.verification_status === "rejected"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {f.verification_status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleDemo("facility", f.id, !f.is_demo)
                          }
                          className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                        >
                          {f.is_demo ? "DEMO" : "REAL"}
                        </button>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleVerify(f.id, "verified")}
                            title="Verify"
                            className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerify(f.id, "rejected")}
                            title="Reject"
                            className="rounded-lg p-1 text-amber-700 hover:bg-amber-50"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ id: f.id, name: f.name })
                            }
                            title="Delete"
                            className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                Showing page {facPage} ({facTotal} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={facPage <= 1}
                  onClick={() => setFacPage((p) => p - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={facPage * 8 >= facTotal}
                  onClick={() => setFacPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Costs & Schemes */}
        {tab === "costs_schemes" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Institutional Registration Requests ({institutions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {institutions.length === 0 ? (
                  <p className="text-slate-500">No institutional registrations yet.</p>
                ) : (
                  institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <strong>{inst.organisation_name}</strong> ({inst.institution_type}) •{" "}
                        {inst.contact_email} — Status:{" "}
                        <span className="font-bold">{inst.approval_status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "rejected")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Database className="h-4 w-4 text-teal-700" />
                Procedure Cost Reference Data ({costs.length})
              </h2>
              <div className="max-h-80 space-y-2 overflow-y-auto text-xs">
                {costs.map((c) => (
                  <div
                    key={String(c.id)}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {String(c.procedure_name)} ({String(c.city)})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {String(c.facility_category)} • ₹{String(c.min_cost_inr)}–₹
                        {String(c.max_cost_inr)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleDemo("cost", String(c.id), !Boolean(c.is_demo))
                      }
                      className="rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                    >
                      {c.is_demo ? "DEMO" : "REAL"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Institutional Registration Requests ({institutions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {institutions.length === 0 ? (
                  <p className="text-slate-500">No institutional registrations yet.</p>
                ) : (
                  institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <strong>{inst.organisation_name}</strong> ({inst.institution_type}) •{" "}
                        {inst.contact_email} — Status:{" "}
                        <span className="font-bold">{inst.approval_status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "rejected")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Government Schemes ({schemes.length})
              </h2>
              <div className="space-y-2 text-xs">
                {schemes.map((s) => (
                  <div
                    key={String(s.id)}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {String(s.short_code)} — {String(s.name)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Verified: {String(s.last_verified_date)} • Helpline:{" "}
                        {String(s.helpline || "N/A")}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        s.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {s.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Referrals */}
        {tab === "referrals" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-sm font-extrabold text-slate-900">
              Configured Rural-to-Urban Referral Pathway Stages
            </h2>
            <div className="grid gap-3 sm:grid-cols-5">
              {referralStages.map((st) => (
                <div
                  key={st.order}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs"
                >
                  <div className="font-extrabold text-teal-800">
                    {st.order}. {st.title}
                  </div>
                  <p className="mt-1 text-slate-600">{st.when_to_visit}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4B: Business Analytics */}
        {tab === "business" && bizAnalytics && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              {String(bizAnalytics.disclaimer)}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Actual Revenue vs Projected
                </div>
                <div className="mt-1 text-xl font-extrabold text-emerald-700">
                  ₹{String(bizAnalytics.actual_revenue_inr)} Actual
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Projected: ₹{String(bizAnalytics.projected_revenue_inr)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Institutional Customers &amp; MRR
                </div>
                <div className="mt-1 text-xl font-extrabold text-slate-900">
                  {String(bizAnalytics.institutional_customers)} Accounts
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Active Subs: {String(bizAnalytics.active_subscriptions)} • MRR: ₹
                  {String(bizAnalytics.monthly_recurring_revenue_inr)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Guidance Sessions (₹30 vs Sponsored)
                </div>
                <div className="mt-1 text-xl font-extrabold text-teal-700">
                  {String(bizAnalytics.paid_guidance_sessions_count)} Paid /{" "}
                  {String(bizAnalytics.sponsored_guidance_sessions_count)}{" "}
                  Sponsored
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Pending ₹{String(bizAnalytics.supplementary_patient_revenue_pending_inr)} •
                  Quota Left: {String(bizAnalytics.sponsored_quota_remaining ?? "—")} •
                  Paid Invoices: {String(bizAnalytics.paid_invoices_count ?? 0)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">
                  Expenses &amp; Contribution Margin
                </div>
                <div className="mt-1 text-xl font-extrabold text-slate-900">
                  ₹{String(bizAnalytics.contribution_margin_inr)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Ops: ₹{String(bizAnalytics.operational_expenses_inr)} • AI: ₹
                  {String(bizAnalytics.ai_api_expenses_inr)} • Failures:{" "}
                  {String(bizAnalytics.payment_failures_count)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Roles & Audit Logs */}
        {tab === "logs_roles" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Institutional Registration Requests ({institutions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {institutions.length === 0 ? (
                  <p className="text-slate-500">No institutional registrations yet.</p>
                ) : (
                  institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <strong>{inst.organisation_name}</strong> ({inst.institution_type}) •{" "}
                        {inst.contact_email} — Status:{" "}
                        <span className="font-bold">{inst.approval_status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "rejected")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Users className="h-4 w-4 text-teal-700" />
                User Role Management
              </h2>
              <div className="space-y-2 text-xs">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{u.email}</div>
                      <div className="text-[11px] text-slate-500">{u.full_name}</div>
                    </div>
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                    >
                      <option value="patient">patient</option>
                      <option value="caregiver">caregiver</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Institutional Registration Requests ({institutions.length})
              </h2>
              <div className="space-y-2 text-xs">
                {institutions.length === 0 ? (
                  <p className="text-slate-500">No institutional registrations yet.</p>
                ) : (
                  institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <div>
                        <strong>{inst.organisation_name}</strong> ({inst.institution_type}) •{" "}
                        {inst.contact_email} — Status:{" "}
                        <span className="font-bold">{inst.approval_status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveInstitution(inst.id, "rejected")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                Operational Audit Logs (No Private Medical Data)
              </h2>
              <div className="max-h-80 space-y-1.5 overflow-y-auto text-[11px]">
                {logs.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5"
                  >
                    <span>
                      <strong>{l.action}</strong> ({l.status}){" "}
                      {l.detail ? `— ${l.detail}` : ""}
                    </span>
                    <span className="text-slate-400">
                      {l.created_at.slice(0, 19).replace("T", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center text-xs text-slate-500">
            Refreshing admin metrics...
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-extrabold">
                {isHi ? "हटाने की पुष्टि करें" : "Confirm Deletion"}
              </h2>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              {isHi
                ? `क्या आप वाकई "${confirmDelete.name}" को स्थायी रूप से हटाना चाहते हैं? यह क्रिया ऑडिट लॉग में दर्ज होगी।`
                : `Are you sure you want to permanently delete "${confirmDelete.name}"? This action is recorded in the audit log.`}
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => handleDeleteFacility(confirmDelete.id)}
                className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white"
              >
                {isHi ? "हाँ, हटाएं" : "Yes, Delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700"
              >
                {isHi ? "रद्द करें" : "Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
