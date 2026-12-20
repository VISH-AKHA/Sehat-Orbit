"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Facility } from "@/types/sehat";

interface FacilityMapProps {
  facilities: Facility[];
  userLat?: number | null;
  userLng?: number | null;
  selectedId?: string | null;
  heightClass?: string;
}

export function FacilityMap({
  facilities,
  userLat,
  userLng,
  selectedId,
  heightClass = "h-[420px]",
}: FacilityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const defaultCenter: [number, number] =
      userLat != null && userLng != null
        ? [userLat, userLng]
        : facilities.length > 0
          ? [facilities[0].lat, facilities[0].lng]
          : [23.2599, 77.4126];

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 11,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const bounds: [number, number][] = [];

    if (userLat != null && userLng != null) {
      bounds.push([userLat, userLng]);
      L.circleMarker([userLat, userLng], {
        radius: 8,
        color: "#1E293B",
        fillColor: "#38BDF8",
        fillOpacity: 1,
        weight: 2,
      })
        .addTo(map)
        .bindPopup("<strong>Your Location</strong>");
    }

    facilities.forEach((fac) => {
      bounds.push([fac.lat, fac.lng]);
      const isSelected = fac.id === selectedId;
      const color =
        fac.ownership === "government"
          ? "#059669"
          : fac.facility_type === "doctor"
            ? "#0284C7"
            : "#0F766E";

      const feeLabel =
        fac.consultation_fee_inr === 0
          ? "Free (₹0)"
          : fac.consultation_fee_inr != null
            ? `₹${fac.consultation_fee_inr}`
            : "Fee N/A";

      const marker = L.circleMarker([fac.lat, fac.lng], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? "#E11D48" : "#FFFFFF",
        fillColor: color,
        fillOpacity: 0.92,
        weight: isSelected ? 3 : 2,
      }).addTo(map);

      marker.bindPopup(
        `<div style="min-width:180px;font-family:sans-serif">
          <div style="font-weight:700;font-size:13px;color:#0F172A">${fac.name}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px">${fac.district}, ${fac.state}</div>
          <div style="font-size:11px;margin-top:4px"><strong>Fee:</strong> ${feeLabel}</div>
          <a href="/discover/${fac.id}" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:700;color:#0F766E;text-decoration:underline">View Facility Details →</a>
        </div>`
      );
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [facilities, userLat, userLng, selectedId]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${heightClass}`}
      aria-label="OpenStreetMap healthcare facilities map"
    />
  );
}
