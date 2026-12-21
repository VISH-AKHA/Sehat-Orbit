"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Ambulance,
  ArrowLeft,
  BadgeIndianRupee,
  Clock,
  Info,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Siren,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import type { Facility } from "@/types/sehat";

const FacilityMap = dynamic(
  () => import("@/components/FacilityMap").then((m) => m.FacilityMap),
  { ssr: false }
);

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function FacilityDetailPage() {
  const params = useParams<{ id: string }>();
  const { profile, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enqName, setEnqName] = useState("");
  const [enqPhone, setEnqPhone] = useState("");
  const [enqDate, setEnqDate] = useState("");
  const [enqNotes, setEnqNotes] = useState("");
  const [enqStatus, setEnqStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    setError(null);

    const query =
      profile.lat != null && profile.lng != null
        ? `?lat=${profile.lat}&lng=${profile.lng}`
        : "";

    fetch(`${API_BASE}/facilities/${params.id}${query}`)
      .then((res) => {
        if (res.status === 404) throw new Error("Facility not found");
        if (!res.ok) throw new Error("Failed to load facility");
        return res.json();
      })
      .then((data: Facility) => setFacility(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params?.id, profile.lat, profile.lng]);

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          {isHi ? "अस्पताल खोज पर वापस जाएं" : "Back to Find Healthcare"}
        </Link>

        {loading ? (
          <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-16 text-sm text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-700" />
            Loading facility details...
          </div>
        ) : error || !facility ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
            <h1 className="mt-3 text-lg font-bold text-slate-900">
              {error || "Facility not found"}
            </h1>
            <Link
              href="/discover"
              className="mt-4 inline-block rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
            >
              Return to Discovery
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>Demo Data:</strong> This listing is simulated for
                demonstration. Consultation fees, phone numbers, and
                availability are not verified real-time clinical data.
              </span>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase text-teal-800">
                      {facility.facility_type.replace(/_/g, " ")}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                      {facility.ownership} • {facility.tier_level} care
                    </span>
                    {facility.is_demo && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        Demo Listing
                      </span>
                    )}
                  </div>
                  <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {facility.name}
                  </h1>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="h-4 w-4 text-teal-700" />
                    {facility.address}, {facility.district}, {facility.state}{" "}
                    {facility.pincode || ""}
                    {facility.distance_km != null && (
                      <strong className="ml-1 text-teal-700">
                        ({facility.distance_km} km away)
                      </strong>
                    )}
                  </p>
                </div>

                {facility.rating != null && (
                  <div className="flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3.5 py-2 text-sm font-extrabold text-amber-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    {facility.rating.toFixed(1)}
                  </div>
                )}
              </div>

              <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
                <div className="flex items-center gap-2.5">
                  <BadgeIndianRupee className="h-5 w-5 text-emerald-600" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Consultation Fee
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {facility.consultation_fee_inr === 0
                        ? "Free (₹0)"
                        : facility.consultation_fee_inr != null
                          ? `₹${facility.consultation_fee_inr}`
                          : "Not listed"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-teal-700" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Hours
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {facility.opening_hours || "09:00 AM - 05:00 PM"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Phone className="h-5 w-5 text-sky-600" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Contact (Demo)
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {facility.phone || "Not listed"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {facility.ayushman_empanelled && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                    <ShieldCheck className="h-4 w-4" />
                    Ayushman Bharat Empanelled
                  </span>
                )}
                {facility.emergency_available && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">
                    <Siren className="h-4 w-4" />
                    Emergency Care Available
                  </span>
                )}
                {facility.ambulance_available && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800">
                    <Ambulance className="h-4 w-4" />
                    Ambulance Support
                  </span>
                )}
              </div>

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Specialties
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {facility.specialties.map((sp) => (
                      <span
                        key={sp}
                        className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Available Services
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {facility.services.map((sv) => (
                      <span
                        key={sv}
                        className="rounded-xl bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800"
                      >
                        {sv}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                Location on OpenStreetMap
              </h2>
              <FacilityMap
                facilities={[facility]}
                userLat={profile.lat}
                userLng={profile.lng}
                selectedId={facility.id}
                heightClass="h-[320px]"
              />
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">
                {isHi
                  ? "अपॉइंटमेंट पूछताछ भेजें (पुष्ट अपॉइंटमेंट नहीं)"
                  : "Send Appointment Enquiry (Not a Confirmed Appointment)"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {isHi
                  ? "इस केंद्र को कॉलबैक पूछताछ भेजें। यह पुष्ट अपॉइंटमेंट नहीं है।"
                  : "Submit a callback enquiry to this facility. Enquiries are not confirmed appointments."}
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setEnqStatus(null);
                  const res = await fetch(
                    `${API_BASE}/facilities/${facility.id}/enquiries`,
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        patient_name: enqName,
                        contact_phone: enqPhone,
                        preferred_date: enqDate,
                        notes: enqNotes,
                      }),
                    }
                  );
                  const data = await res.json();
                  setEnqStatus(
                    res.ok
                      ? data.notice
                      : data.detail || "Could not submit enquiry."
                  );
                  if (res.ok) {
                    setEnqName("");
                    setEnqPhone("");
                    setEnqDate("");
                    setEnqNotes("");
                  }
                }}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                <input
                  type="text"
                  value={enqName}
                  onChange={(e) => setEnqName(e.target.value)}
                  placeholder="Patient Name *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={enqPhone}
                  onChange={(e) => setEnqPhone(e.target.value)}
                  placeholder="Contact Phone *"
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  value={enqDate}
                  onChange={(e) => setEnqDate(e.target.value)}
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={enqNotes}
                  onChange={(e) => setEnqNotes(e.target.value)}
                  placeholder="Brief note (optional)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white sm:w-fit"
                >
                  Submit Enquiry
                </button>
              </form>
              {enqStatus && (
                <p className="mt-3 text-xs font-semibold text-teal-800">
                  {enqStatus}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
