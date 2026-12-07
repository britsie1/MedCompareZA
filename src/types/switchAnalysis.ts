import type { HouseholdPricing, MedicalAidPlan } from './medicalAid';

export type CoverHistoryStatus =
  | 'continuous_24m_plus'
  | 'continuous_under_24m'
  | 'gap_over_90_days';

export interface LjpInput {
  applicantAge: number;
  creditableYearsSince35: number;
  coverStatus: CoverHistoryStatus;
}

export interface LjpResult {
  uncoveredYearsAfter35: number;
  penaltyPercent: 0 | 5 | 25 | 50 | 75;
  bandLabel: string;
  applies: boolean;
}

export interface WaitingPeriodAssessment {
  sameScheme: boolean;
  generalWaitingMonths: 0 | 3;
  conditionSpecificMonths: 0 | 12;
  pmbCoveredDuringWait: boolean;
  headline: string;
  explanation: string;
  severity: 'none' | 'low' | 'high';
}

export interface SwitchDiffItem {
  category: string;
  label: string;
  detail: string;
}

export type SwitchVerdictTag =
  | 'save_and_upgrade'
  | 'save_with_tradeoffs'
  | 'upgrade_more_cost'
  | 'costly_downgrade'
  | 'similar';

export interface PlanSwitchAnalysis {
  currentPlan: MedicalAidPlan;
  candidatePlan: MedicalAidPlan;
  currentPricing: HouseholdPricing;
  candidatePricing: HouseholdPricing;
  sameScheme: boolean;
  monthlyDiff: number;
  annualDiff: number;
  msaAnnualDiff: number;
  netRiskMonthlyDiff: number;
  estimatedMonthlyLjpRand: number;
  gains: SwitchDiffItem[];
  losses: SwitchDiffItem[];
  verdictTag: SwitchVerdictTag;
  verdictLabel: string;
}
