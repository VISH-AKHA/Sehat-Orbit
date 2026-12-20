from app.schemas.facility import FacilityOut
from app.schemas.referral_planner import (
    PathwayStage,
    ReferralPathwaysResponse,
    ReferralSuggestRequest,
    ReferralSuggestResponse,
)
from app.services.facility_service import search_facilities

PATHWAY_STAGES = [
    PathwayStage(
        stage_id="village",
        order=1,
        title="Village / Home Level",
        facility_types=["community"],
        when_to_visit="Initial symptoms, preventive awareness, or ASHA/ANM guidance.",
        typical_services=["ASHA home visit", "Symptom check", "Emergency 108 call"],
    ),
    PathwayStage(
        stage_id="phc_aam",
        order=2,
        title="PHC / Ayushman Arogya Mandir",
        facility_types=["ayushman_arogya_mandir", "phc"],
        when_to_visit="Routine fever, maternal checkups, immunization, BP/sugar screening.",
        typical_services=["Free OPD", "Basic Lab", "Immunization", "Essential Medicines", "Teleconsultation"],
    ),
    PathwayStage(
        stage_id="chc",
        order=3,
        title="Community Health Centre (CHC)",
        facility_types=["chc"],
        when_to_visit="24x7 delivery, X-Ray, basic emergency stabilization, or general specialist review.",
        typical_services=["Emergency", "Ambulance", "X-Ray", "24x7 Delivery", "Basic Surgery"],
    ),
    PathwayStage(
        stage_id="district_hospital",
        order=4,
        title="District Hospital",
        facility_types=["hospital"],
        when_to_visit="Inpatient admission, blood bank, ICU, orthopedics, pediatrics, or secondary surgery.",
        typical_services=["ICU", "Blood Bank", "Emergency", "Secondary Specialists", "Ayushman Bharat"],
    ),
    PathwayStage(
        stage_id="tertiary_specialist",
        order=5,
        title="Medical College / Tertiary Specialist Facility",
        facility_types=["hospital", "doctor", "diagnostic_centre"],
        when_to_visit="Complex cardiology, neurology, oncology, or advanced MRI/CT diagnostics.",
        typical_services=["Cardiology", "Neurology", "MRI/CT", "Tertiary ICU", "Ayushman Bharat"],
    ),
]


def get_referral_pathways() -> ReferralPathwaysResponse:
    return ReferralPathwaysResponse(
        flow_summary=(
            "Village → PHC / Ayushman Arogya Mandir → CHC → District Hospital → "
            "Medical College / Specialist Facility"
        ),
        stages=PATHWAY_STAGES,
        emergency_notice=(
            "Emergency bypass: For chest pain, severe breathing trouble, heavy bleeding, "
            "or stroke signs, call 108 / 112 immediately and go straight to the nearest "
            "emergency facility—never wait for a stepwise referral."
        ),
        disclaimer=(
            "Guidance only — Sehat Orbit referral pathways do not constitute an "
            "officially confirmed referral or hospital appointment."
        ),
    )


def suggest_referral(req: ReferralSuggestRequest) -> ReferralSuggestResponse:
    # Emergency guidance must never be delayed by the referral workflow
    if req.is_urgent:
        emergency_facs = search_facilities(
            area_type=req.area_type,
            lat=req.lat,
            lng=req.lng,
            district=req.district,
            state=req.state,
            emergency_only=True,
        )
        top = FacilityOut(**emergency_facs[0]) if emergency_facs else None
        alts = [FacilityOut(**f) for f in emergency_facs[1:4]]
        return ReferralSuggestResponse(
            emergency_bypass=True,
            emergency_message=(
                "URGENT: Call 108 (Ambulance) or 112 immediately. Bypass routine "
                "referral steps and proceed to the nearest emergency hospital."
            ),
            recommended_facility=top,
            reason="Immediate emergency stabilization prioritized over routine referral steps.",
            next_pathway_stage="Emergency Facility (Immediate Bypass)",
            alternative_facilities=alts,
            missing_facility_notice=(
                None
                if top
                else "No emergency facility found in the selected filter. Call 108 / 112 immediately."
            ),
        )

    # Search existing facilities matching the required service or specialty
    all_in_area = search_facilities(
        area_type=req.area_type,
        lat=req.lat,
        lng=req.lng,
        district=req.district,
        state=req.state,
    )

    service_q = req.required_service.strip().lower()
    matching = [
        f
        for f in all_in_area
        if any(service_q in s.lower() for s in f["services"])
        or any(service_q in sp.lower() for sp in f["specialties"])
        or service_q in f["name"].lower()
    ]

    if not matching:
        return ReferralSuggestResponse(
            emergency_bypass=False,
            recommended_facility=None,
            reason=(
                f"No facility in the current location filter lists '{req.required_service}'. "
                "Try expanding to a nearby district or District Hospital."
            ),
            next_pathway_stage="District Hospital / Tertiary Specialist Facility",
            alternative_facilities=[FacilityOut(**f) for f in all_in_area[:3]],
            missing_facility_notice=(
                f"No matching facility found for '{req.required_service}' in "
                f"{req.district or req.state or 'your current filter'}."
            ),
        )

    # Prioritize primary & government facilities for rural users or when prefer_government=True
    def score_facility(fac: dict) -> tuple:
        is_primary = fac["facility_type"] in {"ayushman_arogya_mandir", "phc", "chc"}
        is_govt = fac["ownership"] == "government"
        tier_order = {"primary": 0, "secondary": 1, "tertiary": 2}.get(
            fac["tier_level"], 2
        )
        dist = fac["distance_km"] if fac["distance_km"] is not None else 9999.0

        if req.area_type == "rural":
            return (
                0 if (is_primary and is_govt) else (1 if is_govt else 2),
                tier_order,
                dist,
            )
        return (
            0 if (req.prefer_government and is_govt) else 1,
            -(fac["rating"] or 0.0),
            dist,
        )

    matching.sort(key=score_facility)
    best = matching[0]
    alts = [FacilityOut(**f) for f in matching[1:4]]

    stage_map = {
        "ayushman_arogya_mandir": "PHC / Ayushman Arogya Mandir",
        "phc": "PHC / Ayushman Arogya Mandir",
        "chc": "Community Health Centre (CHC)",
        "hospital": (
            "District Hospital"
            if best["ownership"] == "government"
            else "Specialist / Private Facility"
        ),
        "doctor": "Specialist / Clinic Consultation",
        "clinic": "Primary Clinic Consultation",
        "diagnostic_centre": "Diagnostic Laboratory / Imaging",
    }
    next_stage = stage_map.get(best["facility_type"], "District Hospital")

    reason = (
        f"Prioritized {best['ownership']} {best['facility_type'].replace('_', ' ')} "
        f"supporting '{req.required_service}' for {req.area_type} access"
    )
    if best["distance_km"] is not None:
        reason += f" ({best['distance_km']} km away)"
    reason += "."

    return ReferralSuggestResponse(
        emergency_bypass=False,
        recommended_facility=FacilityOut(**best),
        reason=reason,
        next_pathway_stage=next_stage,
        alternative_facilities=alts,
    )
