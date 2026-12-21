"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface PlanItem {
  id: string;
  code: string;
  name: string;
  monthly_price_inr: number;
  features: string[];
  is_hypothetical_pricing: boolean;
}

interface PortalData {
  staff_role: string;
  account: {
    id: string;
    organisation_name: string;
    registration_number: string;
    institution_type: string;
    approval_status: string;
    contact_email: string;
    contact_phone: string;
  };
  facility: {
    id: string;
    name: string;
    address: string;
    phone: string | null;
    specialties: string[];
    services: string[];
    consultation_fee_inr: number | null;
    opening_hours: string | null;
    is_verified: boolean;
    verification_status: string;
  } | null;
  active_subscription: {
    plan_code: string;
    plan_name: string;
    monthly_price_inr: number;
  } | null;
  available_plans: PlanItem[];
  invoices: Array<{
    id: string;
    invoice_number: string;
    amount_inr: number;
    status: string;
    issued_at: string;
  }>;
  payment_transactions?: Array<{
    id: string;
    reference_id?: string | null;
    amount_inr: number;
    status: string;
    gateway_provider: string;
    gateway_order_id?: string | null;
    is_simulated?: number;
    created_at: string;
  }>;
  analytics: {
    period_month: string;
    profile_views: number;
    discovery_impressions: number;
    referral_clicks: number;
    top_searched_services?: string[];
  };
}

export default function InstitutionPortalPage() {
  const { user, isHydrated, loginUser, logoutUser, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  // Public auth/registration mode
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [disclaimer, setDisclaimer] = useState("");

  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Registration form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [regNum, setRegNum] = useState("");
  const [instType, setInstType] = useState<"hospital" | "clinic" | "diagnostic_centre">("hospital");
  const [contactPhone, setContactPhone] = useState("");
  const [facAddress, setFacAddress] = useState("");
  const [district, setDistrict] = useState("Bhopal");

  const [authErr, setAuthErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Authenticated portal state
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [tab, setTab] = useState<
    "facility" | "staff" | "subscription" | "analytics" | "enquiries"
  >("facility");
  const [portalMsg, setPortalMsg] = useState<string | null>(null);

  // Facility edit fields
  const [facPhone, setFacPhone] = useState("");
  const [facSpecs, setFacSpecs] = useState("");
  const [facServs, setFacServs] = useState("");
  const [facFee, setFacFee] = useState("");
  const [facHours, setFacHours] = useState("");

  // Staff & Enquiries
  const [staffList, setStaffList] = useState<
    Array<{ id: string; email: string; full_name: string; staff_role: string }>
  >([]);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPass, setNewStaffPass] = useState("");
  const [newStaffRole, setNewStaffRole] = useState<"manager" | "editor" | "viewer">("editor");
  const [enquiries, setEnquiries] = useState<
    Array<{
      id: string;
      patient_name: string;
      contact_phone: string;
      preferred_date: string;
      notes: string;
      status: string;
    }>
  >([]);

  useEffect(() => {
    fetch(`${API_BASE}/business/plans`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setPlans(data.items || []);
          setDisclaimer(data.disclaimer || "");
        }
      })
      .catch(() => {});
  }, []);

  const loadPortal = useCallback(async () => {
    if (!user || user.role !== "institution") return;
    const res = await fetch(`${API_BASE}/institution/portal`, {
      credentials: "include",
    });
    if (res.ok) {
      const data: PortalData = await res.json();
      setPortal(data);
      if (data.facility) {
        setFacPhone(data.facility.phone || "");
        setFacSpecs(data.facility.specialties.join(", "));
        setFacServs(data.facility.services.join(", "));
        setFacFee(
          data.facility.consultation_fee_inr != null
            ? String(data.facility.consultation_fee_inr)
            : ""
        );
        setFacHours(data.facility.opening_hours || "");
      }
      if (data.staff_role === "owner" || data.staff_role === "manager") {
        const [stRes, enqRes] = await Promise.all([
          fetch(`${API_BASE}/institution/staff`, { credentials: "include" }),
          fetch(`${API_BASE}/institution/enquiries`, { credentials: "include" }),
        ]);
        if (stRes.ok) setStaffList((await stRes.json()).items || []);
        if (enqRes.ok) setEnquiries((await enqRes.json()).items || []);
      }
    }
  }, [user]);

  useEffect(() => {
    if (isHydrated && user?.role === "institution") {
      loadPortal();
    }
  }, [isHydrated, user, loadPortal]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/institution/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          full_name: regName,
          email: regEmail,
          password: regPassword,
          organisation_name: orgName,
          registration_number: regNum,
          institution_type: instType,
          contact_phone: contactPhone,
          facility_address: facAddress || "MP Nagar, Bhopal",
          district,
          state: "Madhya Pradesh",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Registration failed.");
      window.location.reload();
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setSubmitting(true);
    try {
      await loginUser(loginEmail.trim(), loginPassword);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setPortalMsg(null);
    const res = await fetch(`${API_BASE}/institution/facility`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        phone: facPhone,
        specialties: facSpecs.split(",").map((s) => s.trim()).filter(Boolean),
        services: facServs.split(",").map((s) => s.trim()).filter(Boolean),
        consultation_fee_inr: facFee !== "" ? Number(facFee) : null,
        opening_hours: facHours,
      }),
    });
    const data = await res.json();
    setPortalMsg(
      res.ok
        ? "Facility details updated."
        : data.detail || "Could not update facility."
    );
    if (res.ok) await loadPortal();
  };

  const handlePayInvoice = async (invoiceId: string) => {
    setPortalMsg(null);
    const res = await fetch(`${API_BASE}/payments/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        target_type: "institutional_invoice",
        reference_id: invoiceId,
      }),
    });
    const data = await res.json();
    setPortalMsg(
      res.ok
        ? `Payment order ${data.order_id} created (₹${data.amount_inr}, ${data.mode}).`
        : data.detail || "Unable to create payment order."
    );
    if (res.ok) await loadPortal();
  };

  const handleSubmitVerification = async () => {
    setPortalMsg(null);
    const res = await fetch(`${API_BASE}/institution/facility/submit-verification`, {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json();
    setPortalMsg(
      res.ok
        ? "Facility submitted for independent Admin verification."
        : data.detail || "Submission failed."
    );
    if (res.ok) await loadPortal();
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setPortalMsg(null);
    const res = await fetch(`${API_BASE}/institution/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        full_name: newStaffName,
        email: newStaffEmail,
        password: newStaffPass,
        staff_role: newStaffRole,
      }),
    });
    const data = await res.json();
    setPortalMsg(res.ok ? "Staff account added." : data.detail || "Failed to add staff.");
    if (res.ok) {
      setNewStaffName("");
      setNewStaffEmail("");
      setNewStaffPass("");
      await loadPortal();
    }
  };

  const handleSelectPlan = async (planCode: string) => {
    const res = await fetch(`${API_BASE}/institution/subscription/select`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ plan_code: planCode }),
    });
    const data = await res.json();
    setPortalMsg(
      res.ok
        ? `Selected ${planCode} (illustrative plan). Draft invoice generated.`
        : data.detail || "Plan update failed."
    );
    if (res.ok) await loadPortal();
  };

  const handleUpdateEnquiry = async (id: string, status: string) => {
    await fetch(`${API_BASE}/institution/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    await loadPortal();
  };

  // Unauthenticated or non-institution view
  if (!isHydrated || !user || user.role !== "institution") {
    return (
      <AppShell>
        <div className="mx-auto max-w-5xl space-y-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
              <Building2 className="h-3.5 w-3.5" />
              Hospital &amp; Diagnostic Lab Portal
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {isHi ? "संस्थान भागीदार पोर्टल" : "Institutional Partner Portal"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {isHi
                ? "एडमिन स्वीकृति, सुविधा प्रबंधन और गोपनीयता-सुरक्षित विश्लेषण के लिए अपना अस्पताल, क्लिनिक या लैब पंजीकृत करें।"
                : "Register your hospital, clinic, or diagnostic lab for admin approval, facility management, and aggregated analytics."}
            </p>
          </div>

          {user && user.role !== "institution" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              You are currently signed in as a <strong>{user.role}</strong>. Sign
              out or register a separate institutional account below.
            </div>
          )}

          {/* Auth / Registration Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex gap-2">
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${
                  authMode === "register"
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                Register Institution
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${
                  authMode === "login"
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                Institution Sign In
              </button>
            </div>

            {authErr && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authErr}</span>
              </div>
            )}

            {authMode === "register" ? (
              <form onSubmit={handleRegister} className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Organisation / Hospital Name *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={regNum}
                  onChange={(e) => setRegNum(e.target.value)}
                  placeholder="Registration / Clinical Est. No."
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={instType}
                  onChange={(e) =>
                    setInstType(
                      e.target.value as "hospital" | "clinic" | "diagnostic_centre"
                    )
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="hospital">Hospital</option>
                  <option value="clinic">Clinic</option>
                  <option value="diagnostic_centre">Diagnostic Laboratory</option>
                </select>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Official Contact Phone *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={facAddress}
                  onChange={(e) => setFacAddress(e.target.value)}
                  placeholder="Facility Street Address *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="District / City *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Primary Contact Person Name *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Official Email *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Password (min 8 chars) *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white sm:col-span-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Institutional Registration Request
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="grid gap-3 sm:max-w-md">
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Institutional email"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Sign In to Institutional Portal
                </button>
              </form>
            )}
          </div>

          {/* Illustrative Plans */}
          {disclaimer && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{disclaimer}</span>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900">
                    {p.name}
                  </h2>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Illustrative
                  </span>
                </div>
                <div className="mt-2 text-2xl font-extrabold text-teal-700">
                  {p.monthly_price_inr === 0
                    ? "Free"
                    : `₹${p.monthly_price_inr.toLocaleString("en-IN")}/mo`}
                </div>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {p.features.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  const isApproved = portal?.account.approval_status === "approved";

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                Institutional Portal • {portal?.staff_role || "staff"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isApproved
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Approval: {portal?.account.approval_status || "pending"}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              {portal?.account.organisation_name || "Institutional Dashboard"}
            </h1>
          </div>

          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {!isApproved && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Your institutional registration is currently{" "}
              <strong>{portal?.account.approval_status}</strong>. Facility
              updates, staff management, and subscriptions unlock once an
              authorised administrator approves your account.
            </span>
          </div>
        )}

        {portalMsg && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900">
            {portalMsg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "facility", label: isHi ? "सुविधा व सत्यापन" : "Facility & Verification" },
              { id: "staff", label: isHi ? "स्टाफ व अनुमतियां" : "Staff & Permissions" },
              { id: "subscription", label: isHi ? "सदस्यता व चालान" : "Subscription & Invoices" },
              { id: "analytics", label: isHi ? "समेकित विश्लेषण" : "Aggregated Analytics" },
              { id: "enquiries", label: isHi ? "अपॉइंटमेंट पूछताछ" : "Appointment Enquiries" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                tab === t.id
                  ? "bg-teal-700 text-white"
                  : "bg-white text-slate-700 ring-1 ring-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "facility" && portal?.facility && (
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {portal.facility.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Verification Status:{" "}
                  <strong>{portal.facility.verification_status}</strong>{" "}
                  (Only independent admins can verify facilities)
                </p>
              </div>
              <button
                type="button"
                disabled={!isApproved}
                onClick={handleSubmitVerification}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                Submit for Admin Verification
              </button>
            </div>

            <form onSubmit={handleSaveFacility} className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={facPhone}
                onChange={(e) => setFacPhone(e.target.value)}
                placeholder="Contact Phone"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                value={facFee}
                onChange={(e) => setFacFee(e.target.value)}
                placeholder="Consultation Fee (₹)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={facSpecs}
                onChange={(e) => setFacSpecs(e.target.value)}
                placeholder="Specialties (comma-separated)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={facHours}
                onChange={(e) => setFacHours(e.target.value)}
                placeholder="Operating Hours"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={facServs}
                onChange={(e) => setFacServs(e.target.value)}
                placeholder="Services (comma-separated)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              />
              <button
                type="submit"
                disabled={!isApproved}
                className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50 sm:w-fit"
              >
                Save Facility Changes
              </button>
            </form>
          </div>
        )}

        {tab === "staff" && (
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Users className="h-4 w-4 text-teal-700" />
              Institutional Staff Accounts
            </h2>
            {portal?.staff_role === "owner" && isApproved && (
              <form onSubmit={handleAddStaff} className="grid gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Staff Name"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="Staff Email"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  value={newStaffPass}
                  onChange={(e) => setNewStaffPass(e.target.value)}
                  placeholder="Password (min 8)"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <select
                    value={newStaffRole}
                    onChange={(e) =>
                      setNewStaffRole(e.target.value as "manager" | "editor" | "viewer")
                    }
                    className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
                  >
                    <option value="manager">manager</option>
                    <option value="editor">editor</option>
                    <option value="viewer">viewer</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </form>
            )}
            <div className="space-y-2 text-xs">
              {staffList.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                >
                  <span>
                    <strong>{s.full_name}</strong> ({s.email})
                  </span>
                  <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                    {s.staff_role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "subscription" && portal && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              {portal.available_plans.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-slate-900">{p.name}</h3>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Illustrative
                      </span>
                    </div>
                    <div className="mt-2 text-xl font-extrabold text-teal-700">
                      {p.monthly_price_inr === 0
                        ? "Free"
                        : `₹${p.monthly_price_inr}/mo`}
                    </div>
                    <ul className="mt-3 space-y-1 text-xs text-slate-600">
                      {p.features.map((f) => (
                        <li key={f}>• {f}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    disabled={!isApproved || portal.staff_role !== "owner"}
                    onClick={() => handleSelectPlan(p.code)}
                    className="mt-4 rounded-xl bg-teal-700 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {portal.active_subscription?.plan_code === p.code
                      ? "Active Plan"
                      : "Select Plan"}
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h3 className="mb-3 text-sm font-extrabold text-slate-900">
                Invoices &amp; Payment History
              </h3>
              {portal.invoices.length === 0 ? (
                <p className="text-xs text-slate-500">No invoices generated yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {portal.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <span>
                        <strong>{inv.invoice_number}</strong> — ₹{inv.amount_inr}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold">
                          {inv.status}
                        </span>
                        {inv.status === "pending_integration" &&
                          isApproved &&
                          portal.staff_role === "owner" && (
                            <button
                              type="button"
                              onClick={() => handlePayInvoice(inv.id)}
                              className="rounded-lg bg-teal-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-teal-800"
                            >
                              {isHi ? "सैंडबॉक्स भुगतान ऑर्डर" : "Create Payment Order"}
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "analytics" && portal && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <BarChart3 className="h-4 w-4 text-teal-700" />
              Aggregated Privacy-Protected Engagement ({portal.analytics.period_month})
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Profile Views</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {portal.analytics.profile_views}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Discovery Appearances</div>
                <div className="mt-1 text-2xl font-extrabold text-teal-700">
                  {portal.analytics.discovery_impressions}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Referral Clicks</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {portal.analytics.referral_clicks}
                </div>
              </div>
            </div>
            <p className="mt-4 text-[11px] text-slate-500">
              Privacy Guarantee: Aggregated counts only—no patient identities or
              private health queries are ever exposed.
            </p>
          </div>
        )}

        {tab === "enquiries" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-extrabold text-slate-900">
              Appointment Enquiries
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enquiries are initial patient callbacks only — never confirmed
              appointments until your facility contacts the patient.
            </p>
            <div className="mt-4 space-y-2 text-xs">
              {enquiries.length === 0 ? (
                <p className="text-slate-500">No enquiries received yet.</p>
              ) : (
                enquiries.map((e) => (
                  <div
                    key={e.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"
                  >
                    <div>
                      <strong>{e.patient_name}</strong> ({e.contact_phone}) •{" "}
                      Preferred: {e.preferred_date}
                      {e.notes && <div className="text-slate-600">{e.notes}</div>}
                    </div>
                    <select
                      value={e.status}
                      onChange={(ev) => handleUpdateEnquiry(e.id, ev.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                    >
                      <option value="enquiry_received">Enquiry Received</option>
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
