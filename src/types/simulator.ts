import type { HouseholdPricing, MedicalAidPlan } from './medicalAid';

export type ScenarioId =
  | 'healthy'
  | 'planned_procedure'
  | 'maternity'
  | 'major_emergency'
  | 'chronic_care';

export type SpecialistBillingPercent = 100 | 200 | 250 | 300;

export interface SimulationConfig {
  scenarioId: ScenarioId;
  gpVisitsPerYear: number;
  dentalOpticalSpend: number;
  specialistVisitsPerYear: number;
  nonPmbChronicMonthly: number;
  specialistBillingPercent: SpecialistBillingPercent;
  useNetworkHospital: boolean;
  includeGapCover: boolean;
  gapCoverMonthly: number;
  includeSarsTaxCredit: boolean;
  creditUnusedMsa: boolean;
}

export interface ScenarioPreset {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: 'heart' | 'scissors' | 'baby' | 'ambulance' | 'pill';
  hasHospitalEvent: boolean;
  isEmergencyPmb: boolean;
  specialistBaseTariff: number;
  antenatalPackageCost: number;
  privateWardUpgradeCost: number;
  defaultGpPerMember: number;
  defaultDentalOptical: number;
  defaultSpecialistVisits: number;
  defaultNonPmbChronicMonthly: number;
}

export interface PlanSimulationResult {
  plan: MedicalAidPlan;
  pricing: HouseholdPricing;
  annualPremiums: number;
  sarsTaxCredit: number;
  netAnnualPremiums: number;
  routineTotalDemand: number;
  schemeRiskDayToDayPaid: number;
  msaUsed: number;
  unusedMsa: number;
  msaDepletionMonth: number | null;
  selfPaymentGapPaid: number;
  atbCovered: number;
  dayToDayOutOfPocket: number;
  rawHospitalCopay: number;
  rawSpecialistShortfall: number;
  maternityWardOutOfPocket: number;
  annualGapCoverPremium: number;
  gapCoverSaved: number;
  netHospitalCopay: number;
  netSpecialistShortfall: number;
  totalOutOfPocket: number;
  annualCashOutflow: number;
  effectiveAnnualCost: number;
  effectiveMonthlyCost: number;
  warnings: string[];
}

export interface SimulationInsight {
  id: string;
  tone: 'emerald' | 'amber' | 'sky';
  title: string;
  body: string;
  actionLabel?: string;
  actionType?: 'enable_gap_cover';
}
