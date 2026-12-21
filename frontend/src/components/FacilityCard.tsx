"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeIndianRupee,
  MapPin,
  ShieldCheck,
  Siren,
  Star,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { Facility } from "@/types/sehat";

const TYPE_LABELS_EN: Record<string, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  phc: "PHC",
  chc: "CHC",
  ayushman_arogya_mandir: "Ayushman Arogya Mandir",
  diagnostic_centre: "Diagnostic Centre",
  doctor: "Doctor",
};

const TYPE_LABELS_HI: Record<string, string> = {
  hospital: "अस्पताल",
  clinic: "क्लिनिक",
  phc: "PHC",
  chc: "CHC",
  ayushman_arogya_mandir: "आयुष्मान आरोग्य मंदिर",
  diagnostic_centre: "डायग्नोस्टिक सेंटर",
  doctor: "डॉक्टर",
};

export function FacilityCard({
  facility,
  onHover,
  isCompared,
  onToggleCompare,
}: {
  facility: Facility;
  onHover?: (id: string | null) => void;
  isCompared?: boolean;
  onToggleCompare?: (id: string) => void;
}) {
  const { uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";
  const typeLabels = isHi ? TYPE_LABELS_HI : TYPE_LABELS_EN;

  const feeText =
    facility.consultation_fee_inr === 0
      ? isHi
        ? "निःशुल्क (₹0)"
        : "Free (₹0)"
      : facility.consultation_fee_inr != null
        ? `₹${facility.consultation_fee_inr}`
        : isHi
          ? "उपलब्ध नहीं"
          : "Not listed";

  return (
    <article
      onMouseEnter={() => onHover?.(facility.id)}
      onMouseLeave={() => onHover?.(null)}
      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-teal-300 hover:shadow-md"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
              {typeLabels[facility.facility_type] || facility.facility_type}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                facility.ownership === "government"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {isHi
                ? facility.ownership === "government"
                  ? "सरकारी"
                  : "निजी"
                : facility.ownership}
            </span>
            {facility.is_demo ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                {isHi ? "डेमो डेटा" : "Demo Data"}
              </span>
            ) : facility.is_verified ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 ring-1 ring-emerald-300">
                {isHi ? "सत्यापित आधिकारिक" : "Verified Official"}
              </span>
            ) : null}
          </div>

          {facility.rating != null && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {facility.rating.toFixed(1)}
            </span>
          )}
        </div>

        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            {facility.name}
          </h3>
          <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {facility.address}, {facility.district}, {facility.state}
              {facility.distance_km != null && (
                <strong className="ml-1.5 text-teal-700">
                  ({facility.distance_km} {isHi ? "किमी दूर" : "km away"})
                </strong>
              )}
            </span>
          </p>
        </div>

        {facility.recommendation_reason && (
          <p className="text-[11px] font-semibold text-teal-700">
            ★ {facility.recommendation_reason}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {facility.specialties.slice(0, 3).map((sp) => (
            <span
              key={sp}
              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {sp}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
          <span className="inline-flex items-center gap-1 font-semibold">
            <BadgeIndianRupee className="h-3.5 w-3.5 text-emerald-600" />
            {isHi ? "शुल्क:" : "Fee:"} {feeText}
          </span>
          {facility.ayushman_empanelled && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isHi ? "आयुष्मान भारत" : "Ayushman Bharat"}
            </span>
          )}
          {facility.emergency_available && (
            <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
              <Siren className="h-3.5 w-3.5" />
              {isHi ? "आपातकालीन" : "Emergency"}
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-500">
          <strong>{isHi ? "सेवाएं:" : "Services:"}</strong>{" "}
          {facility.services.join(" • ")}
        </p>
        {facility.last_verified_date && (
          <p className="text-[10px] text-slate-400">
            {isHi ? "सत्यापित तिथि:" : "Verified:"} {facility.last_verified_date}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <Link
          href={`/discover/${facility.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
        >
          {isHi ? "विवरण और मैप देखें" : "View Details & Map"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        {onToggleCompare && (
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={Boolean(isCompared)}
              onChange={() => onToggleCompare(facility.id)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700"
            />
            {isHi ? "तुलना करें" : "Compare"}
          </label>
        )}
      </div>
    </article>
  );
}
