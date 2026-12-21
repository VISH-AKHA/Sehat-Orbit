"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Filter,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Trees,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { FacilityCard } from "@/components/FacilityCard";
import { ReferralNavigator } from "@/components/ReferralNavigator";
import { useApp } from "@/context/AppContext";
import type {
  AreaType,
  Facility,
  FacilityFilterMeta,
  FacilityListResponse,
} from "@/types/sehat";

const FacilityMap = dynamic(
  () => import("@/components/FacilityMap").then((m) => m.FacilityMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-xs text-slate-500">
        Loading OpenStreetMap...
      </div>
    ),
  }
);

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const BHOPAL_AREAS = [
  "Kolar Road",
  "MP Nagar",
  "Hoshangabad Road",
  "Bairagarh",
  "Ayodhya Bypass",
  "Govindpura",
];

export default function DiscoverPage() {
  const { profile, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const [areaType, setAreaType] = useState<AreaType>("rural");
  const [district, setDistrict] = useState<string>("Bhopal");
  const [areaLocality, setAreaLocality] = useState<string>("");
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [locStatus, setLocStatus] = useState<string | null>(null);
  const [locDenied, setLocDenied] = useState(false);

  const [search, setSearch] = useState("");
  const [facilityType, setFacilityType] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [service, setService] = useState("");
  const [maxDistance, setMaxDistance] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [ayushmanOnly, setAyushmanOnly] = useState(false);
  const [emergencyOnly, setEmergencyOnly] = useState(false);

  const [meta, setMeta] = useState<FacilityFilterMeta | null>(null);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [disclaimer, setDisclaimer] = useState<string>(
    "Demo dataset for demonstration only. Simulated doctors, fees, and availability are not verified real-time clinical listings."
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparedFacilities, setComparedFacilities] = useState<Facility[] | null>(null);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 4
          ? [...prev, id]
          : prev
    );
  };

  const runCompare = async () => {
    if (compareIds.length < 2) return;
    const res = await fetch(`${API_BASE}/facilities/compare`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        facility_ids: compareIds,
        lat: userLat,
        lng: userLng,
      }),
    });
    if (res.ok) {
      setComparedFacilities((await res.json()).items || []);
    }
  };

  useEffect(() => {
    if (!isHydrated) return;
    setAreaType(profile.areaType || "rural");
    if (profile.district) {
      setDistrict(profile.district);
    } else {
      setDistrict("Bhopal");
    }
    if (profile.lat != null && profile.lng != null) {
      setUserLat(profile.lat);
      setUserLng(profile.lng);
    }
  }, [isHydrated, profile]);

  useEffect(() => {
    fetch(`${API_BASE}/facilities/meta/filters`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: FacilityFilterMeta | null) => {
        if (data) setMeta(data);
      })
      .catch(() => {
        // Metadata fallback handled gracefully
      });
  }, []);

  const fetchFacilities = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set("area_type", areaType);
    if (userLat != null && userLng != null) {
      params.set("lat", String(userLat));
      params.set("lng", String(userLng));
    } else if (district) {
      params.set("district", district);
    }
    const combinedSearch = [search.trim(), areaLocality].filter(Boolean).join(" ");
    if (combinedSearch) params.set("search", combinedSearch);
    if (facilityType) params.set("facility_type", facilityType);
    if (specialty) params.set("specialty", specialty);
    if (service) params.set("service", service);
    if (maxDistance && userLat != null) {
      params.set("max_distance_km", maxDistance);
    }
    if (maxFee !== "") params.set("max_fee_inr", maxFee);
    if (ayushmanOnly) params.set("ayushman_only", "true");
    if (emergencyOnly) params.set("emergency_only", "true");

    try {
      const res = await fetch(`${API_BASE}/facilities?${params.toString()}`);
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const data: FacilityListResponse = await res.json();
      setFacilities(data.items);
      if (data.disclaimer) setDisclaimer(data.disclaimer);
    } catch {
      setError(
        "Unable to load healthcare facilities. Please ensure the FastAPI backend is running on port 8000."
      );
      setFacilities([]);
    } finally {
      setLoading(false);
    }
  }, [
    areaType,
    district,
    areaLocality,
    userLat,
    userLng,
    search,
    facilityType,
    specialty,
    service,
    maxDistance,
    maxFee,
    ayushmanOnly,
    emergencyOnly,
  ]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchFacilities();
  }, [isHydrated, fetchFacilities]);

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setLocDenied(true);
      setLocStatus("Geolocation is not supported by your browser.");
      return;
    }
    setLocDenied(false);
    setLocStatus("Requesting GPS location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(Number(pos.coords.latitude.toFixed(5)));
        setUserLng(Number(pos.coords.longitude.toFixed(5)));
        setLocDenied(false);
        setLocStatus("Using live GPS coordinates for distance sorting.");
      },
      () => {
        setLocDenied(true);
        setLocStatus(
          "Location permission denied. Showing results by selected city/district instead."
        );
      },
      { timeout: 8000 }
    );
  };

  const resetFilters = () => {
    setSearch("");
    setFacilityType("");
    setSpecialty("");
    setService("");
    setMaxDistance("");
    setMaxFee("");
    setAyushmanOnly(false);
    setEmergencyOnly(false);
    setDistrict("Bhopal");
    setAreaLocality("");
    setUserLat(null);
    setUserLng(null);
    setLocStatus(null);
    setLocDenied(false);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header & Personalization Controls */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
              <MapPin className="h-3.5 w-3.5" />
              Healthcare Discovery Engine
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {isHi
                ? "अस्पताल, PHC, क्लिनिक और डॉक्टर खोजें"
                : "Find Hospitals, PHCs, Clinics & Doctors"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {areaType === "rural"
                ? "Rural mode: prioritizing local PHCs, CHCs, Ayushman Arogya Mandirs & government centres first."
                : "Urban mode: discovering doctors, clinics, diagnostics & hospitals across your selected city."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAreaType("rural")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                  areaType === "rural"
                    ? "bg-white text-teal-800 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                <Trees className="h-3.5 w-3.5" />
                {isHi ? "ग्रामीण" : "Rural"}
              </button>
              <button
                type="button"
                onClick={() => setAreaType("urban")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                  areaType === "urban"
                    ? "bg-white text-teal-800 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                {isHi ? "शहरी" : "Urban"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleRequestGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-teal-700 shadow-sm hover:bg-teal-50"
            >
              <MapPin className="h-3.5 w-3.5" />
              {isHi ? "GPS स्थान उपयोग करें" : "Use GPS Location"}
            </button>
          </div>
        </div>

        {/* Demo Data Disclaimer */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>{isHi ? "डेमो डेटा सूचना:" : "Demo Dataset Notice:"}</strong>{" "}
            {isHi
              ? "यह सूची प्रदर्शन के लिए है; दिखाए गए डॉक्टर, शुल्क और उपलब्धता सत्यापित वास्तविक डेटा नहीं हैं।"
              : disclaimer}
          </div>
        </div>

        {/* Location Permission Denied / Status Banner */}
        {locStatus && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 text-xs font-medium ${
              locDenied
                ? "border border-rose-200 bg-rose-50 text-rose-800"
                : "border border-teal-200 bg-teal-50 text-teal-800"
            }`}
          >
            <span>{locStatus}</span>
            {userLat != null && (
              <button
                type="button"
                onClick={() => {
                  setUserLat(null);
                  setUserLng(null);
                  setLocStatus(null);
                }}
                className="font-bold underline"
              >
                Clear GPS
              </button>
            )}
          </div>
        )}

        {/* Filter Bar */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              {isHi ? "फ़िल्टर" : "Filters"}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              {isHi ? "सभी रीसेट करें" : "Reset All"}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isHi ? "डॉक्टर, अस्पताल, PHC खोजें..." : "Search doctor, hospital, PHC..."}
                aria-label="Search facilities"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                if (e.target.value !== "Bhopal") setAreaLocality("");
                setUserLat(null);
                setUserLng(null);
              }}
              aria-label="Filter by city or district"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">{isHi ? "सभी शहर / ज़िले" : "All Cities / Districts"}</option>
              {(
                meta?.districts || [
                  "Bhopal",
                  "Sehore",
                  "Raisen",
                  "Vidisha",
                  "Narmadapuram",
                  "Varanasi",
                  "Lucknow",
                  "Delhi",
                ]
              ).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {district === "Bhopal" && (
              <select
                value={areaLocality}
                onChange={(e) => setAreaLocality(e.target.value)}
                aria-label="Filter by Bhopal area"
                className="rounded-xl border border-teal-200 bg-teal-50/40 px-3 py-2 text-xs font-medium text-teal-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">{isHi ? "भोपाल के सभी क्षेत्र" : "All Bhopal Areas"}</option>
                {BHOPAL_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            )}

            <select
              value={facilityType}
              onChange={(e) => setFacilityType(e.target.value)}
              aria-label="Filter by facility type"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">{isHi ? "सभी प्रकार के केंद्र" : "All Facility Types"}</option>
              <option value="ayushman_arogya_mandir">
                {isHi ? "आयुष्मान आरोग्य मंदिर" : "Ayushman Arogya Mandir"}
              </option>
              <option value="phc">{isHi ? "PHC (प्राथमिक स्वास्थ्य केंद्र)" : "PHC (Primary Health Centre)"}</option>
              <option value="chc">{isHi ? "CHC (सामुदायिक स्वास्थ्य केंद्र)" : "CHC (Community Health Centre)"}</option>
              <option value="hospital">{isHi ? "अस्पताल" : "Hospital"}</option>
              <option value="clinic">{isHi ? "क्लिनिक" : "Clinic"}</option>
              <option value="diagnostic_centre">{isHi ? "डायग्नोस्टिक सेंटर" : "Diagnostic Centre"}</option>
              <option value="doctor">{isHi ? "व्यक्तिगत डॉक्टर" : "Individual Doctor"}</option>
            </select>

            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              aria-label="Filter by specialty"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">{isHi ? "सभी विशेषज्ञताएं" : "All Specialties"}</option>
              {(meta?.specialties || []).map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>

            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
              aria-label="Filter by available service"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">{isHi ? "सभी उपलब्ध सेवाएं" : "All Available Services"}</option>
              {(meta?.services || []).map((sv) => (
                <option key={sv} value={sv}>
                  {sv}
                </option>
              ))}
            </select>

            <select
              value={maxFee}
              onChange={(e) => setMaxFee(e.target.value)}
              aria-label="Filter by consultation fee"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">{isHi ? "कोई भी परामर्श शुल्क" : "Any Consultation Fee"}</option>
              <option value="0">{isHi ? "केवल मुफ़्त (₹0)" : "Free Only (₹0)"}</option>
              <option value="300">{isHi ? "₹300 तक" : "Up to ₹300"}</option>
              <option value="600">{isHi ? "₹600 तक" : "Up to ₹600"}</option>
            </select>

            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(e.target.value)}
              disabled={userLat == null}
              aria-label="Filter by distance"
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs disabled:opacity-50 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="">
                {userLat != null
                  ? isHi
                    ? "कोई भी दूरी"
                    : "Any Distance"
                  : isHi
                    ? "दूरी के लिए GPS चालू करें"
                    : "Enable GPS for Distance"}
              </option>
              <option value="5">{isHi ? "5 किमी के भीतर" : "Within 5 km"}</option>
              <option value="15">{isHi ? "15 किमी के भीतर" : "Within 15 km"}</option>
              <option value="30">{isHi ? "30 किमी के भीतर" : "Within 30 km"}</option>
              <option value="60">{isHi ? "60 किमी के भीतर" : "Within 60 km"}</option>
            </select>

            <div className="flex items-center gap-4 px-1 text-xs font-semibold text-slate-700">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={ayushmanOnly}
                  onChange={(e) => setAyushmanOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                {isHi ? "आयुष्मान" : "Ayushman"}
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={emergencyOnly}
                  onChange={(e) => setEmergencyOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-rose-600"
                />
                {isHi ? "आपातकालीन" : "Emergency"}
              </label>
            </div>
          </div>
        </section>

        {/* Results + Map */}
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center"
          >
            <AlertCircle className="h-8 w-8 text-rose-600" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Could Not Load Facilities
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-600">{error}</p>
            <button
              type="button"
              onClick={fetchFacilities}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>
                  {loading
                    ? "Searching facilities..."
                    : `${facilities.length} healthcare option(s) found`}
                </span>
                {loading && <Loader2 className="h-4 w-4 animate-spin text-teal-700" />}
              </div>

              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                    />
                  ))}
                </div>
              ) : facilities.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <p className="text-sm font-bold text-slate-900">
                    No matching healthcare facilities found
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try clearing one or more filters or switching cities.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {facilities.map((fac) => (
                    <FacilityCard
                      key={fac.id}
                      facility={fac}
                      onHover={setHoveredId}
                      isCompared={compareIds.includes(fac.id)}
                      onToggleCompare={toggleCompare}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <div className="sticky top-20 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>OpenStreetMap Discovery</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Click any pin for details
                  </span>
                </div>
                <FacilityMap
                  facilities={facilities}
                  userLat={userLat}
                  userLng={userLng}
                  selectedId={hoveredId}
                  heightClass="h-[460px]"
                />
              </div>
            </div>
          </div>
        )}

        <ReferralNavigator
          areaType={areaType}
          district={district}
          userLat={userLat}
          userLng={userLng}
        />

        {compareIds.length >= 2 && (
          <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-slate-900 px-5 py-3 text-xs font-bold text-white shadow-xl">
            <span>{compareIds.length} facilities selected</span>
            <button
              type="button"
              onClick={runCompare}
              className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-slate-950 hover:bg-emerald-400"
            >
              Compare Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-slate-300 underline"
            >
              Clear
            </button>
          </div>
        )}

        {comparedFacilities && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          >
            <div className="max-h-[85vh] w-full max-w-4xl overflow-auto rounded-3xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Side-by-Side Facility Comparison (Demo Data)
                </h2>
                <button
                  type="button"
                  onClick={() => setComparedFacilities(null)}
                  className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-bold"
                >
                  Close
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Attribute</th>
                      {comparedFacilities.map((f) => (
                        <th key={f.id} className="py-2 pr-3 text-slate-900">
                          {f.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Type &amp; Ownership</td>
                      {comparedFacilities.map((f) => (
                        <td key={f.id} className="py-2 pr-3 capitalize">
                          {f.facility_type.replace(/_/g, " ")} ({f.ownership})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Consultation Fee</td>
                      {comparedFacilities.map((f) => (
                        <td key={f.id} className="py-2 pr-3">
                          {f.consultation_fee_inr === 0
                            ? "Free (₹0)"
                            : f.consultation_fee_inr != null
                              ? `₹${f.consultation_fee_inr}`
                              : "N/A"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Ayushman Bharat</td>
                      {comparedFacilities.map((f) => (
                        <td key={f.id} className="py-2 pr-3">
                          {f.ayushman_empanelled ? "Yes" : "No"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Emergency</td>
                      {comparedFacilities.map((f) => (
                        <td key={f.id} className="py-2 pr-3">
                          {f.emergency_available ? "Available" : "No"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Services</td>
                      {comparedFacilities.map((f) => (
                        <td key={f.id} className="py-2 pr-3">
                          {f.services.join(", ")}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
