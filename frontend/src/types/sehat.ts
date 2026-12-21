export type Language = "en" | "hi" | "hinglish";
export type AreaType = "rural" | "urban";
export type AgeRange = "" | "under_18" | "18_35" | "36_55" | "56_69" | "70_plus";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  mode: "local_development" | "supabase";
}

export interface UserProfile {
  fullName: string;
  ageRange: AgeRange;
  preferredLanguage: Language;
  areaType: AreaType;
  state: string;
  district: string;
  pincode: string;
  lat: number | null;
  lng: number | null;
  locationSource: "gps" | "manual" | null;
  locationConsent: boolean;
  accessibilityPreferences: {
    largeText: boolean;
    highContrast: boolean;
    voiceFirst: boolean;
  };
  preferences: {
    preferGovernmentFacilities: boolean;
    hasAyushmanCard: boolean;
    needLowCostOptions: boolean;
    emergencyAlerts: boolean;
  };
  consentAccepted: boolean;
  onboardingCompleted: boolean;
}

export interface BackendHealth {
  status: string;
  service: string;
  version: string;
  environment: string;
  supabase_configured: boolean;
  llm_provider: string;
}

export type FacilityType =
  | "hospital"
  | "clinic"
  | "phc"
  | "chc"
  | "ayushman_arogya_mandir"
  | "diagnostic_centre"
  | "doctor";

export interface Facility {
  id: string;
  name: string;
  facility_type: FacilityType;
  ownership: "government" | "private" | "trust";
  address: string;
  district: string;
  state: string;
  pincode?: string | null;
  lat: number;
  lng: number;
  phone?: string | null;
  specialties: string[];
  services: string[];
  consultation_fee_inr?: number | null;
  emergency_available: boolean;
  ambulance_available: boolean;
  ayushman_empanelled: boolean;
  tier_level: "primary" | "secondary" | "tertiary";
  rating?: number | null;
  opening_hours?: string | null;
  is_verified: boolean;
  is_demo: boolean;
  source_url?: string | null;
  last_verified_date?: string | null;
  distance_km?: number | null;
  recommendation_reason?: string | null;
}

export interface FacilityListResponse {
  items: Facility[];
  total: number;
  area_type: string;
  is_demo_dataset: boolean;
  disclaimer: string;
}

export interface FacilityFilterMeta {
  facility_types: string[];
  specialties: string[];
  services: string[];
  districts: string[];
  states: string[];
}

export interface GovernmentScheme {
  id: string;
  short_code: string;
  name: string;
  name_hi?: string | null;
  level: "central" | "state";
  state_applicability: string[];
  description: string;
  description_hi?: string | null;
  benefits_summary: string;
  benefits_summary_hi?: string | null;
  coverage_amount_inr: number;
  eligibility_criteria: string[];
  required_documents: string[];
  source_url: string;
  application_url: string;
  helpline?: string | null;
  last_verified_date: string;
  is_active: boolean;
}

export interface SchemeEligibilityMatch {
  scheme: GovernmentScheme;
  indicative_status: "universal_access" | "likely_eligible" | "check_criteria";
  guidance_note: string;
}

export interface ProcedureMetaItem {
  procedure_name: string;
  specialty: string;
}

export interface ProceduresMetaResponse {
  procedures: ProcedureMetaItem[];
  cities: string[];
  states: string[];
  is_demo_dataset: boolean;
}

export interface CategoryCostRange {
  facility_category: string;
  city: string;
  state: string;
  min_cost_inr: number;
  max_cost_inr: number;
  midpoint_inr: number;
  ayushman_covered: boolean;
  source: string;
  last_verified_date: string;
  is_demo: boolean;
}

export interface CostBreakdownItem {
  component: string;
  government_inr: number;
  private_inr: number;
}

export interface CostEstimateResponse {
  procedure_name: string;
  specialty: string;
  selected_city: string;
  selected_state: string;
  government_range?: CategoryCostRange | null;
  private_range?: CategoryCostRange | null;
  breakdown: CostBreakdownItem[];
  scheme_guidance_note: string;
  estimated_ayushman_savings_inr?: number | null;
  related_facilities: Facility[];
  is_demo: boolean;
  disclaimer: string;
}
