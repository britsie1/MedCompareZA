import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaId,
  PlanYear,
  ScoredPlanEntry,
} from '../types/medicalAid';
import { formatRand, formatYoYPercent } from './pricing';

export type ComparisonCategory =
  | 'Pricing & Value'
  | 'Hospital & Specialist Cover'
  | 'Day-to-Day & Out-of-Hospital'
  | 'Chronic & Oncology'
  | 'Maternity & Family';

export interface CellEvaluation {
  primary: string;
  secondary?: string;
  cautionBadge?: string;
  comparableKey: string;
}

export interface ComparisonRowDef {
  id: string;
  category: ComparisonCategory;
  label: string;
  tooltip: string;
  renderCell: (plan: MedicalAidPlan, entry: ScoredPlanEntry) => CellEvaluation;
  getWinnerIds: (
    plans: MedicalAidPlan[],
    scoredMap: Record<string, ScoredPlanEntry>,
  ) => string[];
}

export const COMPARISON_CATEGORIES: ComparisonCategory[] = [
  'Pricing & Value',
  'Hospital & Specialist Cover',
  'Day-to-Day & Out-of-Hospital',
  'Chronic & Oncology',
  'Maternity & Family',
];

function findMinWinners(
  plans: MedicalAidPlan[],
  getValue: (plan: MedicalAidPlan) => number,
): string[] {
  if (plans.length < 2) return [];
  const values = plans.map((p) => ({ id: p.id, val: getValue(p) }));
  const minVal = Math.min(...values.map((v) => v.val));
  const maxVal = Math.max(...values.map((v) => v.val));
  if (minVal === maxVal) return [];
  return values.filter((v) => v.val === minVal).map((v) => v.id);
}

function findMaxWinners(
  plans: MedicalAidPlan[],
  getValue: (plan: MedicalAidPlan) => number,
): string[] {
  if (plans.length < 2) return [];
  const values = plans.map((p) => ({ id: p.id, val: getValue(p) }));
  const maxVal = Math.max(...values.map((v) => v.val));
  const minVal = Math.min(...values.map((v) => v.val));
  if (minVal === maxVal) return [];
  return values.filter((v) => v.val === maxVal).map((v) => v.id);
}

const ONCOLOGY_RANK: Record<MedicalAidPlan['oncologyTier'], number> = {
  pmb_only: 1,
  standard_250k: 2,
  enhanced_375k: 3,
  comprehensive_500k: 4,
  unlimited_protocol: 5,
};

const HOSPITAL_ACCESS_RANK: Record<MedicalAidPlan['hospitalAccess'], number> = {
  dynamic: 1,
  network: 2,
  configurable: 3,
  any: 4,
};

const COPAY_RANK: Record<MedicalAidPlan['plannedAdmissionCopaySeverity'], number> = {
  none: 3,
  low: 2,
  high: 1,
};

export const COMPARISON_ROWS: ComparisonRowDef[] = [
  // 1. PRICING & VALUE (5 rows)
  {
    id: 'monthly-contribution',
    category: 'Pricing & Value',
    label: 'Monthly Household Contribution',
    tooltip:
      'Total monthly premium for your exact household (Main member + adult & billable child dependants, including any Medical Savings portion).',
    renderCell: (plan, entry) => {
      const yoySuffix = entry.yoy
        ? ` · ${formatYoYPercent(entry.yoy.percentChange)} (${
            entry.yoy.monthlyDiff >= 0 ? '+' : '-'
          }${formatRand(Math.abs(entry.yoy.monthlyDiff))}) vs ${entry.yoy.previousYear}`
        : plan.isNewInYear
          ? ' · New for 2027'
          : '';
      return {
        primary: `${formatRand(entry.pricing.monthlyTotal)}/mo`,
        secondary: `${formatRand(entry.pricing.principalRate)} main${
          entry.pricing.activeIncomeBandLabel
            ? ` · Band: ${entry.pricing.activeIncomeBandLabel}`
            : ''
        }${yoySuffix}`,
        comparableKey: String(entry.pricing.monthlyTotal),
      };
    },
    getWinnerIds: (plans, scoredMap) =>
      findMinWinners(plans, (p) => scoredMap[p.id]!.pricing.monthlyTotal),
  },
  {
    id: 'effective-risk-cost',
    category: 'Pricing & Value',
    label: 'Hospital & Cover Cost (excl. Savings)',
    tooltip:
      'Your monthly premium MINUS the portion put into your personal Medical Savings Account (MSA) — shows the true insurance cost of hospital & risk cover.',
    renderCell: (plan, entry) => ({
      primary: `${formatRand(entry.pricing.monthlyNetRiskCost)}/mo`,
      secondary:
        entry.pricing.monthlyMsa > 0
          ? `Excludes ${formatRand(entry.pricing.monthlyMsa)}/mo MSA`
          : `100% risk premium (Effective ${plan.effectiveDate})`,
      comparableKey: String(entry.pricing.monthlyNetRiskCost),
    }),
    getWinnerIds: (plans, scoredMap) =>
      findMinWinners(plans, (p) => scoredMap[p.id]!.pricing.monthlyNetRiskCost),
  },
  {
    id: 'annual-msa',
    category: 'Pricing & Value',
    label: 'Yearly Medical Savings (MSA)',
    tooltip:
      'Medical Savings Account (MSA): personal day-to-day funds allocated from your contributions that roll over with interest if unused.',
    renderCell: (plan, entry) => ({
      primary:
        entry.pricing.annualMsa > 0
          ? `${formatRand(entry.pricing.annualMsa)}/yr`
          : 'R0 (No MSA)',
      secondary:
        plan.msaPercentage > 0
          ? `${plan.msaPercentage}% of monthly contribution (${formatRand(entry.pricing.monthlyMsa)}/mo)`
          : plan.dayToDayModel === 'insured_risk'
            ? 'Uses risk-funded insured limits instead'
            : plan.dayToDayModel === 'medivault'
              ? 'Uses optional pay-as-you-use MediVault'
              : 'Hospital / network risk funding only',
      comparableKey: `${entry.pricing.annualMsa}-${plan.msaPercentage}`,
    }),
    getWinnerIds: (plans, scoredMap) =>
      findMaxWinners(plans, (p) => scoredMap[p.id]!.pricing.annualMsa),
  },
  {
    id: 'child-cap-age',
    category: 'Pricing & Value',
    label: 'Child Billing Cap & Max Age',
    tooltip:
      'Most SA schemes cap child billing at 2 or 3 children (4th+ child free) and define the maximum age (21–27) before adult rates apply.',
    renderCell: (plan, entry) => {
      const capText =
        plan.maxBilledChildren === null
          ? 'All children billed (no cap)'
          : `Max ${plan.maxBilledChildren} children billed`;
      return {
        primary: `${capText} · Up to age ${plan.maxChildAge}`,
        secondary:
          entry.pricing.freeChildrenCount > 0
            ? `${entry.pricing.freeChildrenCount} child covered FREE in your household`
            : `${formatRand(entry.pricing.childRate)}/mo per billable child`,
        cautionBadge:
          plan.maxBilledChildren === null ? 'No child billing cap' : undefined,
        comparableKey: `${plan.maxBilledChildren ?? 'none'}-${plan.maxChildAge}`,
      };
    },
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => {
        const capScore =
          p.maxBilledChildren === 2 ? 20 : p.maxBilledChildren === 3 ? 10 : 0;
        return capScore + p.maxChildAge;
      }),
  },
  {
    id: 'income-banded',
    category: 'Pricing & Value',
    label: 'Income-Banded Pricing',
    tooltip:
      'Income-banded plans charge lower contributions if you submit payslips proving household income falls into a lower salary bracket.',
    renderCell: (plan, entry) => ({
      primary: plan.incomeBands ? 'Yes — Salary-banded' : 'No — Standard fixed rates',
      secondary: entry.pricing.activeIncomeBandLabel
        ? `Active bracket: ${entry.pricing.activeIncomeBandLabel} (income proof required)`
        : 'Same contribution regardless of salary',
      comparableKey: plan.incomeBands ? 'yes' : 'no',
    }),
    getWinnerIds: () => [],
  },

  // 2. HOSPITAL & SPECIALIST COVER (5 rows)
  {
    id: 'hospital-limit',
    category: 'Hospital & Specialist Cover',
    label: 'Annual Hospital Limit',
    tooltip:
      'Maximum annual benefit for approved in-hospital ward, theatre, ICU, and hospital-account expenses.',
    renderCell: (plan) => ({
      primary: plan.hospitalLimit,
      secondary: 'Subject to pre-authorisation & clinical protocols',
      comparableKey: plan.hospitalLimit,
    }),
    getWinnerIds: () => [],
  },
  {
    id: 'hospital-network',
    category: 'Hospital & Specialist Cover',
    label: 'Hospital Access & Network',
    tooltip:
      'Whether you can be admitted to ANY private hospital in South Africa for planned procedures, or must use a specific hospital network.',
    renderCell: (plan) => ({
      primary:
        plan.hospitalAccess === 'any'
          ? 'Any Private Hospital'
          : plan.hospitalNetworkLabel,
      secondary:
        plan.hospitalAccess === 'any'
          ? 'Full freedom of hospital choice nationwide'
          : plan.hospitalAccess === 'configurable'
            ? 'Choose Associated network discount or Any hospital'
            : 'Planned admissions must use designated network',
      cautionBadge:
        plan.hospitalAccess === 'network' || plan.hospitalAccess === 'dynamic'
          ? 'Network hospital lock'
          : undefined,
      comparableKey: `${plan.hospitalAccess}-${plan.hospitalNetworkLabel}`,
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => HOSPITAL_ACCESS_RANK[p.hospitalAccess]),
  },
  {
    id: 'specialist-rate',
    category: 'Hospital & Specialist Cover',
    label: 'Hospital Specialist Pay Rate',
    tooltip:
      'Scheme Tariff / DHR % paid to surgeons, anaesthetists & specialists in hospital. Many SA private specialists charge 200%–300% of scheme rate.',
    renderCell: (plan) => ({
      primary: `${plan.specialistRatePercent}% of Scheme Tariff`,
      secondary:
        plan.specialistRatePercent === 300
          ? 'Covers almost all private specialists in full'
          : plan.specialistRatePercent === 200
            ? 'Covers up to double scheme rate (strong protection)'
            : plan.specialistRatePercent === 150
              ? 'Covers up to 150% of scheme rate (moderate shortfall buffer)'
              : 'DSP/network specialists covered in full; others at 100%',
      cautionBadge:
        plan.specialistRatePercent === 100 ? '100% rate — Gap Cover advised' : undefined,
      comparableKey: String(plan.specialistRatePercent),
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => p.specialistRatePercent),
  },
  {
    id: 'planned-copay',
    category: 'Hospital & Specialist Cover',
    label: 'Planned Hospital Co-payments',
    tooltip:
      'Upfront excess/co-payment required when booking a planned hospital admission or choosing a non-network hospital.',
    renderCell: (plan) => ({
      primary:
        plan.plannedAdmissionCopaySeverity === 'none'
          ? 'R0 hospital admission co-pay'
          : plan.plannedAdmissionCopay,
      secondary:
        plan.plannedAdmissionCopaySeverity === 'none'
          ? plan.plannedAdmissionCopay
          : undefined,
      cautionBadge:
        plan.plannedAdmissionCopaySeverity === 'high'
          ? 'Upfront co-pay / network penalty'
          : undefined,
      comparableKey: `${plan.plannedAdmissionCopaySeverity}-${plan.plannedAdmissionCopay}`,
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => COPAY_RANK[p.plannedAdmissionCopaySeverity]),
  },
  {
    id: 'gap-cover',
    category: 'Hospital & Specialist Cover',
    label: 'Gap Cover Recommendation',
    tooltip:
      'Short-term insurance (~R250–R550/mo) that pays the difference when in-hospital doctors charge above your medical aid tariff.',
    renderCell: (plan) => {
      const rec =
        plan.specialistRatePercent === 300
          ? 'Optional (300% cover already strong)'
          : plan.specialistRatePercent === 200
            ? 'Nice-to-have (covers 200%+ & scopes)'
            : plan.specialistRatePercent === 150
              ? 'Recommended (covers above 150% & co-pays)'
              : 'Strongly recommended (100% rate)';
      return {
        primary: rec,
        secondary:
          plan.specialistRatePercent <= 150
            ? 'Protects against 200%–500% specialist bills'
            : 'Helps cover co-payments & oncology shortfalls',
        comparableKey: String(plan.specialistRatePercent),
      };
    },
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => p.specialistRatePercent),
  },

  // 3. DAY-TO-DAY & OUT-OF-HOSPITAL (5 rows)
  {
    id: 'day-to-day-model',
    category: 'Day-to-Day & Out-of-Hospital',
    label: 'Day-to-Day Funding Model',
    tooltip:
      'How routine GP, acute medicine, physio, dental & blood tests are paid: pure hospital, network GP risk, personal MSA, MediVault credit, or insured risk limits.',
    renderCell: (plan) => ({
      primary: plan.dayToDaySummary,
      comparableKey: `${plan.dayToDayModel}-${plan.dayToDaySummary}`,
    }),
    getWinnerIds: (plans, scoredMap) =>
      findMaxWinners(plans, (p) => scoredMap[p.id]!.score.subScores.dayToDay),
  },
  {
    id: 'gp-consultations',
    category: 'Day-to-Day & Out-of-Hospital',
    label: 'GP Consultations',
    tooltip: 'How general practitioner (GP) doctor visits are funded out of hospital.',
    renderCell: (plan) => ({
      primary: plan.gpConsultations,
      comparableKey: plan.gpConsultations,
    }),
    getWinnerIds: () => [],
  },
  {
    id: 'atb-safety-net',
    category: 'Day-to-Day & Out-of-Hospital',
    label: 'Extra Day-to-Day Safety Net (ATB)',
    tooltip:
      'Above Threshold Benefit (ATB) / Extended Cover: insured day-to-day cover that kicks in after your MSA and self-payment gap are exhausted.',
    renderCell: (plan) => ({
      primary: plan.hasAtb ? 'Yes — Safety net included' : 'No Above Threshold Benefit',
      secondary: plan.atbSummary,
      comparableKey: `${plan.hasAtb}-${plan.atbSummary}`,
    }),
    getWinnerIds: (plans) => findMaxWinners(plans, (p) => (p.hasAtb ? 1 : 0)),
  },
  {
    id: 'dentistry-optometry',
    category: 'Day-to-Day & Out-of-Hospital',
    label: 'Dentistry & Optometry',
    tooltip: 'Out-of-hospital dental check-ups, fillings, crowns, eye tests & spectacles.',
    renderCell: (plan) => ({
      primary: plan.dentistryOptometry,
      secondary: `Cover depth: ${plan.dentistryOptometryRating}/5`,
      comparableKey: `${plan.dentistryOptometryRating}-${plan.dentistryOptometry}`,
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => p.dentistryOptometryRating),
  },
  {
    id: 'wellness-rewards',
    category: 'Day-to-Day & Out-of-Hospital',
    label: 'Wellness & Screening Rewards',
    tooltip:
      'Preventive screenings, wellness programmes (e.g. Vitality, Multiply, Tempo, Benefit Booster) and extra day-to-day wallets unlocked by health checks.',
    renderCell: (plan) => ({
      primary: plan.wellnessProgram,
      comparableKey: plan.wellnessProgram,
    }),
    getWinnerIds: () => [],
  },

  // 4. CHRONIC & ONCOLOGY (3 rows)
  {
    id: 'chronic-conditions',
    category: 'Chronic & Oncology',
    label: 'Chronic Conditions Covered',
    tooltip:
      'All SA schemes must cover 27 Prescribed Minimum Benefit (PMB) CDL chronic conditions; higher plans cover 34 to 62 conditions.',
    renderCell: (plan) => ({
      primary: `${plan.chronicConditionsCount} chronic conditions`,
      secondary:
        plan.chronicConditionsCount > 27
          ? `27 statutory PMBs + ${plan.chronicConditionsCount - 27} extra scheme conditions`
          : '27 statutory PMB Chronic Disease List (CDL) conditions',
      comparableKey: String(plan.chronicConditionsCount),
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => p.chronicConditionsCount),
  },
  {
    id: 'chronic-channel',
    category: 'Chronic & Oncology',
    label: 'Chronic Medicine Channel',
    tooltip:
      'Designated Service Provider (DSP) pharmacy rules. Watch out for State-only restrictions where chronic scripts must be collected at public clinics.',
    renderCell: (plan) => ({
      primary:
        plan.chronicChannel === 'state_only'
          ? 'State facilities ONLY'
          : plan.chronicChannel === 'any'
            ? 'Any / Preferred pharmacy'
            : 'Designated DSP / Courier pharmacy',
      secondary: plan.chronicSummary,
      cautionBadge:
        plan.chronicChannel === 'state_only'
          ? 'State chronic only — big caveat'
          : undefined,
      comparableKey: `${plan.chronicChannel}-${plan.chronicSummary}`,
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) =>
        p.chronicChannel === 'any' ? 3 : p.chronicChannel === 'dsp' ? 2 : 1,
      ),
  },
  {
    id: 'oncology-cover',
    category: 'Chronic & Oncology',
    label: 'Oncology (12-Month Cycle)',
    tooltip:
      'Cancer treatment cover (chemo, radiation, biologicals). PMB cancers are always legally protected within DSP protocols; higher plans add higher limits and newer drugs.',
    renderCell: (plan) => ({
      primary: plan.oncologySummary,
      comparableKey: `${plan.oncologyTier}-${plan.oncologySummary}`,
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => ONCOLOGY_RANK[p.oncologyTier]),
  },

  // 5. MATERNITY & FAMILY (3 rows)
  {
    id: 'maternity-risk',
    category: 'Maternity & Family',
    label: 'Antenatal & Maternity Risk',
    tooltip:
      'Dedicated maternity consultations, 2D scans, blood tests, and postnatal care paid from scheme risk so they do not drain your MSA.',
    renderCell: (plan) => ({
      primary: plan.maternitySummary,
      secondary: `Maternity cover rating: ${plan.maternityRating}/5`,
      comparableKey: `${plan.maternityRating}-${plan.maternitySummary}`,
    }),
    getWinnerIds: (plans) => findMaxWinners(plans, (p) => p.maternityRating),
  },
  {
    id: 'maternity-private-ward',
    category: 'Maternity & Family',
    label: 'Private Ward for Maternity',
    tooltip:
      'Whether the plan pays for a private maternity ward at delivery instead of a standard general/semi-private ward.',
    renderCell: (plan) => ({
      primary: plan.maternityPrivateWard
        ? 'Included (Private maternity ward)'
        : 'General / Semi-private ward (upgrade self-funded)',
      comparableKey: plan.maternityPrivateWard ? 'yes' : 'no',
    }),
    getWinnerIds: (plans) =>
      findMaxWinners(plans, (p) => (p.maternityPrivateWard ? 1 : 0)),
  },
  {
    id: 'pediatric-care',
    category: 'Maternity & Family',
    label: 'Early Childhood & Pediatric Care',
    tooltip:
      'Under-2 GP/paediatrician risk visits, immunisations, newborn hearing checks, and how long child rates last.',
    renderCell: (plan) => ({
      primary: plan.pediatricBenefit,
      comparableKey: plan.pediatricBenefit,
    }),
    getWinnerIds: () => [],
  },
];

export const YOY_INCREASE_ROW: ComparisonRowDef = {
  id: 'yoy-increase',
  category: 'Pricing & Value',
  label: '2027 Price Change (vs 2026)',
  tooltip:
    'Household-specific year-on-year monthly premium change compared to 2026 rates (reflects income band shifts and child rate changes).',
  renderCell: (plan, entry) => {
    if (!entry.yoy) {
      return {
        primary: plan.isNewInYear ? 'New for 2027' : '—',
        secondary: plan.isNewInYear
          ? 'Newly introduced — no 2026 comparator'
          : undefined,
        comparableKey: plan.isNewInYear ? 'new-2027' : 'none',
      };
    }
    const sign = entry.yoy.monthlyDiff >= 0 ? '+' : '-';
    return {
      primary: `${formatYoYPercent(entry.yoy.percentChange)} (${sign}${formatRand(
        Math.abs(entry.yoy.monthlyDiff),
      )}/mo)`,
      secondary: `2026: ${formatRand(entry.yoy.previousMonthlyTotal)}/mo`,
      cautionBadge:
        entry.yoy.percentChange > 10 ? '>10% increase' : undefined,
      comparableKey: String(entry.yoy.percentChange),
    };
  },
  getWinnerIds: (plans, scoredMap) => {
    const withYoy = plans.filter((p) => Boolean(scoredMap[p.id]?.yoy));
    if (withYoy.length < 2) return [];
    return findMinWinners(withYoy, (p) => scoredMap[p.id]!.yoy!.percentChange);
  },
};

export function getComparisonRows(year: PlanYear): ComparisonRowDef[] {
  if (year === 2027) {
    return [
      COMPARISON_ROWS[0]!,
      YOY_INCREASE_ROW,
      ...COMPARISON_ROWS.slice(1),
    ];
  }
  return COMPARISON_ROWS;
}

export interface EvaluatedRow {
  row: ComparisonRowDef;
  cells: Record<string, CellEvaluation>;
  winnerIds: string[];
  isDifferent: boolean;
}

export function evaluateRow(
  row: ComparisonRowDef,
  plans: MedicalAidPlan[],
  scoredMap: Record<string, ScoredPlanEntry>,
): EvaluatedRow {
  const cells: Record<string, CellEvaluation> = {};
  const keys = new Set<string>();

  for (const plan of plans) {
    const entry = scoredMap[plan.id]!;
    const cell = row.renderCell(plan, entry);
    cells[plan.id] = cell;
    keys.add(cell.comparableKey);
  }

  const winnerIds = row.getWinnerIds(plans, scoredMap);
  const isDifferent = plans.length <= 1 ? true : keys.size > 1;

  return {
    row,
    cells,
    winnerIds,
    isDifferent,
  };
}

const CORE_ESSENTIAL_ROW_IDS = [
  'monthly-contribution',
  'annual-msa',
  'hospital-network',
  'specialist-rate',
  'planned-copay',
  'day-to-day-model',
  'chronic-conditions',
] as const;

export function getEssentialRowIds(
  personaId: PersonaId,
  household: HouseholdConfig,
  comparedPlans: MedicalAidPlan[],
  year: PlanYear = 2026,
): string[] {
  const idSet = new Set<string>(CORE_ESSENTIAL_ROW_IDS);

  if (personaId === 'maternity') {
    idSet.add('maternity-risk');
    idSet.add('maternity-private-ward');
  }

  if (personaId === 'family_kids' || household.children >= 2) {
    idSet.add('child-cap-age');
    idSet.add('pediatric-care');
  }

  if (
    personaId === 'chronic_care' ||
    comparedPlans.some((p) => p.chronicChannel === 'state_only')
  ) {
    idSet.add('chronic-channel');
    idSet.add('oncology-cover');
  }

  if (personaId === 'senior_comprehensive') {
    idSet.add('atb-safety-net');
    idSet.add('oncology-cover');
  }

  if (comparedPlans.some((p) => Boolean(p.incomeBands?.length))) {
    idSet.add('income-banded');
  }

  return getComparisonRows(year)
    .filter((row) => idSet.has(row.id))
    .map((row) => row.id);
}
