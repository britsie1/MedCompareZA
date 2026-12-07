export type PlanYear = 2026 | 2027;

export const AVAILABLE_YEARS: readonly PlanYear[] = [2026, 2027] as const;

export const DEFAULT_PLAN_YEAR: PlanYear = 2027;

export type SchemeId =
  | 'discovery'
  | 'bonitas'
  | 'momentum'
  | 'bestmed'
  | 'medihelp'
  | 'fedhealth';

export type PlanTier =
  | 'income_banded'
  | 'hospital'
  | 'smart_digital'
  | 'savings'
  | 'comprehensive';

export type HospitalAccess = 'any' | 'configurable' | 'network' | 'dynamic';

export type DayToDayModel =
  | 'hospital_only'
  | 'network_copay'
  | 'medivault'
  | 'msa_only'
  | 'insured_risk'
  | 'msa_plus_risk'
  | 'msa_plus_atb';

export type ChronicChannel = 'any' | 'dsp' | 'state_only';

export type OncologyTier =
  | 'pmb_only'
  | 'standard_250k'
  | 'enhanced_375k'
  | 'comprehensive_500k'
  | 'unlimited_protocol';

export interface IncomeBandRate {
  label: string;
  minIncome: number;
  maxIncome: number | null;
  principal: number;
  adult: number;
  child: number;
}

export interface MedicalAidPlan {
  id: string;
  schemeId: SchemeId;
  schemeName: string;
  name: string;
  tier: PlanTier;
  tagline: string;
  effectiveDate: string;
  rates?: {
    principal: number;
    adult: number;
    child: number;
  };
  incomeBands?: IncomeBandRate[];
  maxBilledChildren: number | null;
  maxChildAge: number;
  msaPercentage: number;
  msaMonthly?: {
    principal: number;
    adult: number;
    child: number;
  };
  hasAtb: boolean;
  atbSummary: string;
  hospitalLimit: string;
  hospitalAccess: HospitalAccess;
  hospitalNetworkLabel: string;
  specialistRatePercent: 100 | 150 | 200 | 300;
  plannedAdmissionCopay: string;
  plannedAdmissionCopaySeverity: 'none' | 'low' | 'high';
  dayToDayModel: DayToDayModel;
  dayToDaySummary: string;
  gpConsultations: string;
  dentistryOptometry: string;
  dentistryOptometryRating: 1 | 2 | 3 | 4 | 5;
  wellnessProgram: string;
  chronicConditionsCount: number;
  chronicChannel: ChronicChannel;
  chronicSummary: string;
  oncologyTier: OncologyTier;
  oncologySummary: string;
  maternityRating: 1 | 2 | 3 | 4 | 5;
  maternitySummary: string;
  maternityPrivateWard: boolean;
  pediatricBenefit: string;
  highlights: string[];
  watchOuts: string[];
  brochureUrl?: string;
  year?: PlanYear;
  isNewInYear?: boolean;
  discontinuedAfterYear?: PlanYear;
  discontinuedNote?: string;
  replacedByPlanId?: string;
}

export type PlanYearOverride = Partial<
  Omit<MedicalAidPlan, 'id' | 'schemeId' | 'schemeName'>
>;

export interface Scheme2027Overlay {
  overrides: Record<string, PlanYearOverride>;
  newPlans?: MedicalAidPlan[];
  retired?: Record<string, { note: string; replacementId?: string }>;
}

export interface HouseholdConfig {
  adults: number;
  children: number;
  monthlyIncome: number;
}

export type PersonaId =
  | 'balanced'
  | 'young_healthy'
  | 'family_kids'
  | 'maternity'
  | 'chronic_care'
  | 'senior_comprehensive';

export interface PriorityWeights {
  affordability: number;
  hospital: number;
  dayToDay: number;
  chronicOncology: number;
  maternityFamily: number;
  networkFreedom: number;
}

export interface HouseholdPricing {
  monthlyTotal: number;
  monthlyMsa: number;
  annualMsa: number;
  monthlyNetRiskCost: number;
  principalRate: number;
  adultRate: number;
  childRate: number;
  billableChildren: number;
  freeChildrenCount: number;
  activeIncomeBandLabel: string | null;
}

export type FitLabel =
  | 'Top Pick'
  | 'Great Fit'
  | 'Good Fit'
  | 'Fair Fit'
  | 'Trade-offs';

export interface PlanScore {
  overall: number;
  fitLabel: FitLabel;
  subScores: {
    affordability: number;
    hospital: number;
    dayToDay: number;
    chronicOncology: number;
    maternityFamily: number;
    networkFreedom: number;
  };
}

export interface YoYChange {
  previousYear: PlanYear;
  previousMonthlyTotal: number;
  monthlyDiff: number;
  percentChange: number;
}

export interface ScoredPlanEntry {
  pricing: HouseholdPricing;
  score: PlanScore;
  yoy?: YoYChange | null;
}

export interface PersonaDefinition {
  id: PersonaId;
  title: string;
  subtitle: string;
  icon: 'compass' | 'zap' | 'users' | 'baby' | 'heart-pulse' | 'shield-check';
  weights: PriorityWeights;
}

export interface SchemeMetadata {
  id: SchemeId;
  name: string;
  shortName: string;
  websiteUrl: string;
  effectiveNotes: Record<PlanYear, string>;
  averageIncrease2027: string;
  badgeBgClass: string;
  badgeTextClass: string;
  badgeBorderClass: string;
  accentBarClass: string;
  dotClass: string;
}

export interface ComparisonPreset {
  id: string;
  label: string;
  description: string;
  planIds: string[];
}
