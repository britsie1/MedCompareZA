import type {
  FitLabel,
  HouseholdConfig,
  HouseholdPricing,
  MedicalAidPlan,
  PersonaDefinition,
  PersonaId,
  PlanScore,
  PlanYear,
  PriorityWeights,
  ScoredPlanEntry,
} from '../types/medicalAid';
import {
  calculateHouseholdPricing,
  calculateYoYChange,
  formatRand,
} from './pricing';

export const PERSONAS: PersonaDefinition[] = [
  {
    id: 'balanced',
    title: 'Balanced All-Rounder',
    subtitle: 'Smart mix of value, solid hospital cover & day-to-day',
    icon: 'compass',
    weights: {
      affordability: 24,
      hospital: 22,
      dayToDay: 18,
      chronicOncology: 14,
      maternityFamily: 10,
      networkFreedom: 12,
    },
  },
  {
    id: 'young_healthy',
    title: 'Young & Healthy',
    subtitle: 'Keep monthly cost low with solid emergency hospital backup',
    icon: 'zap',
    weights: {
      affordability: 38,
      hospital: 22,
      dayToDay: 14,
      chronicOncology: 8,
      maternityFamily: 4,
      networkFreedom: 14,
    },
  },
  {
    id: 'family_kids',
    title: 'Family with Kids',
    subtitle: 'Child billing caps, GP visits, dental & pediatric care',
    icon: 'users',
    weights: {
      affordability: 22,
      hospital: 20,
      dayToDay: 22,
      chronicOncology: 10,
      maternityFamily: 16,
      networkFreedom: 10,
    },
  },
  {
    id: 'maternity',
    title: 'Planning Maternity',
    subtitle: 'Antenatal visits, 2D scans, private ward & newborn cover',
    icon: 'baby',
    weights: {
      affordability: 14,
      hospital: 20,
      dayToDay: 16,
      chronicOncology: 10,
      maternityFamily: 32,
      networkFreedom: 8,
    },
  },
  {
    id: 'chronic_care',
    title: 'Chronic & Oncology',
    subtitle: 'Expanded chronic lists, private pharmacy DSP & high cancer limits',
    icon: 'heart-pulse',
    weights: {
      affordability: 12,
      hospital: 18,
      dayToDay: 16,
      chronicOncology: 38,
      maternityFamily: 4,
      networkFreedom: 12,
    },
  },
  {
    id: 'senior_comprehensive',
    title: 'Max Cover / Senior',
    subtitle: 'Any hospital, 200–300% specialists, deep day-to-day & chronic',
    icon: 'shield-check',
    weights: {
      affordability: 8,
      hospital: 26,
      dayToDay: 20,
      chronicOncology: 30,
      maternityFamily: 2,
      networkFreedom: 14,
    },
  },
];

export function getPersonaById(id: PersonaId): PersonaDefinition {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0]!;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computeHospitalSubScore(plan: MedicalAidPlan): number {
  let score = 52;

  if (plan.specialistRatePercent === 300) score += 38;
  else if (plan.specialistRatePercent === 200) score += 22;
  else if (plan.specialistRatePercent === 150) score += 11;

  if (plan.hospitalAccess === 'any') score += 12;
  else if (plan.hospitalAccess === 'configurable') score += 6;
  else if (plan.hospitalAccess === 'dynamic') score -= 4;

  if (plan.plannedAdmissionCopaySeverity === 'none') score += 4;
  else if (plan.plannedAdmissionCopaySeverity === 'low') score -= 4;
  else if (plan.plannedAdmissionCopaySeverity === 'high') score -= 14;

  return Math.round(clamp(score, 20, 100));
}

function computeDayToDaySubScore(plan: MedicalAidPlan): number {
  let score = 20;

  switch (plan.dayToDayModel) {
    case 'hospital_only':
      score = plan.atbSummary.toLowerCase().includes('booster') ? 28 : 18;
      break;
    case 'network_copay':
      score = 56;
      break;
    case 'medivault':
      score = 64;
      break;
    case 'msa_only':
      score = 42 + plan.msaPercentage * 1.4;
      break;
    case 'insured_risk':
      score = plan.hasAtb ? 90 : 76;
      break;
    case 'msa_plus_risk':
      score = 66 + plan.msaPercentage * 1.0 + (plan.hasAtb ? 10 : 0);
      break;
    case 'msa_plus_atb':
      score = 74 + plan.msaPercentage * 0.9;
      break;
  }

  return Math.round(clamp(score, 15, 100));
}

function computeChronicOncologySubScore(plan: MedicalAidPlan): number {
  let score = 46;

  if (plan.chronicConditionsCount >= 50) score = 88;
  else if (plan.chronicConditionsCount >= 40) score = 78;
  else if (plan.chronicConditionsCount >= 31) score = 64;
  else if (plan.chronicConditionsCount >= 28) score = 52;

  if (plan.chronicChannel === 'any') score += 6;
  else if (plan.chronicChannel === 'state_only') score -= 28;

  switch (plan.oncologyTier) {
    case 'pmb_only':
      score += 0;
      break;
    case 'standard_250k':
      score += 6;
      break;
    case 'enhanced_375k':
      score += 10;
      break;
    case 'comprehensive_500k':
      score += 13;
      break;
    case 'unlimited_protocol':
      score += 16;
      break;
  }

  return Math.round(clamp(score, 15, 100));
}

function computeMaternityFamilySubScore(plan: MedicalAidPlan): number {
  let score = plan.maternityRating * 14;

  if (plan.maternityPrivateWard) score += 10;

  if (plan.maxBilledChildren === 2) score += 12;
  else if (plan.maxBilledChildren === 3) score += 6;

  if (plan.maxChildAge >= 26) score += 10;
  else if (plan.maxChildAge >= 24) score += 6;
  else score += 2;

  return Math.round(clamp(score, 15, 100));
}

function computeNetworkFreedomSubScore(plan: MedicalAidPlan): number {
  let score = 48;

  if (plan.hospitalAccess === 'any') score = 95;
  else if (plan.hospitalAccess === 'configurable') score = 76;
  else if (plan.hospitalAccess === 'network') score = 48;
  else if (plan.hospitalAccess === 'dynamic') score = 36;

  if (plan.specialistRatePercent === 300) score += 5;
  else if (plan.specialistRatePercent === 200) score += 3;
  else if (plan.specialistRatePercent === 150) score += 2;

  return Math.round(clamp(score, 20, 100));
}

function getFitLabel(overall: number): FitLabel {
  if (overall >= 82) return 'Top Pick';
  if (overall >= 72) return 'Great Fit';
  if (overall >= 60) return 'Good Fit';
  if (overall >= 48) return 'Fair Fit';
  return 'Trade-offs';
}

export function scoreAllPlans(
  plans: MedicalAidPlan[],
  household: HouseholdConfig,
  weights: PriorityWeights,
  previousYearPlans?: MedicalAidPlan[],
  previousYear: PlanYear = 2026,
): Record<string, ScoredPlanEntry> {
  const previousPlanById = previousYearPlans
    ? new Map(previousYearPlans.map((p) => [p.id, p]))
    : null;
  const pricings = new Map<string, HouseholdPricing>();
  let minCost = Infinity;
  let maxCost = -Infinity;

  for (const plan of plans) {
    const pricing = calculateHouseholdPricing(plan, household);
    pricings.set(plan.id, pricing);
    if (pricing.monthlyTotal < minCost) minCost = pricing.monthlyTotal;
    if (pricing.monthlyTotal > maxCost) maxCost = pricing.monthlyTotal;
  }

  const costSpan = Math.max(1, maxCost - minCost);
  const weightSum =
    weights.affordability +
    weights.hospital +
    weights.dayToDay +
    weights.chronicOncology +
    weights.maternityFamily +
    weights.networkFreedom;

  const normalizedWeights: PriorityWeights =
    weightSum > 0
      ? weights
      : {
          affordability: 1,
          hospital: 1,
          dayToDay: 1,
          chronicOncology: 1,
          maternityFamily: 1,
          networkFreedom: 1,
        };
  const activeWeightSum =
    normalizedWeights.affordability +
    normalizedWeights.hospital +
    normalizedWeights.dayToDay +
    normalizedWeights.chronicOncology +
    normalizedWeights.maternityFamily +
    normalizedWeights.networkFreedom;

  const result: Record<string, ScoredPlanEntry> = {};

  for (const plan of plans) {
    const pricing = pricings.get(plan.id)!;
    const ratio = (pricing.monthlyTotal - minCost) / costSpan;
    const affordability = Math.round(clamp(100 - Math.pow(ratio, 0.7) * 90, 8, 100));

    const hospital = computeHospitalSubScore(plan);
    const dayToDay = computeDayToDaySubScore(plan);
    const chronicOncology = computeChronicOncologySubScore(plan);
    const maternityFamily = computeMaternityFamilySubScore(plan);
    const networkFreedom = computeNetworkFreedomSubScore(plan);

    const weightedTotal =
      affordability * normalizedWeights.affordability +
      hospital * normalizedWeights.hospital +
      dayToDay * normalizedWeights.dayToDay +
      chronicOncology * normalizedWeights.chronicOncology +
      maternityFamily * normalizedWeights.maternityFamily +
      networkFreedom * normalizedWeights.networkFreedom;

    const overall = Math.round(weightedTotal / activeWeightSum);

    const score: PlanScore = {
      overall,
      fitLabel: getFitLabel(overall),
      subScores: {
        affordability,
        hospital,
        dayToDay,
        chronicOncology,
        maternityFamily,
        networkFreedom,
      },
    };

    const previousPlan = previousPlanById?.get(plan.id);
    const yoy = previousPlanById
      ? previousPlan
        ? calculateYoYChange(pricing, previousPlan, household, previousYear)
        : null
      : undefined;

    result[plan.id] = previousPlanById ? { pricing, score, yoy } : { pricing, score };
  }

  return result;
}

export interface CategoryWinner {
  category: string;
  plan: MedicalAidPlan;
  stat: string;
}

export interface ComparisonVerdict {
  topPlan: MedicalAidPlan;
  runnerUp: MedicalAidPlan | null;
  headline: string;
  summary: string;
  categoryWinners: CategoryWinner[];
}

export function generateComparisonVerdict(
  comparedPlans: MedicalAidPlan[],
  scoredMap: Record<string, ScoredPlanEntry>,
  persona: PersonaDefinition,
  household: HouseholdConfig,
): ComparisonVerdict | null {
  if (comparedPlans.length === 0) return null;

  const sortedByScore = [...comparedPlans].sort((a, b) => {
    const entryA = scoredMap[a.id];
    const entryB = scoredMap[b.id];
    const scoreDiff = (entryB?.score.overall ?? 0) - (entryA?.score.overall ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (entryA?.pricing.monthlyTotal ?? 0) - (entryB?.pricing.monthlyTotal ?? 0);
  });

  const topPlan = sortedByScore[0]!;
  const runnerUp = sortedByScore[1] ?? null;
  const topEntry = scoredMap[topPlan.id]!;
  const runnerEntry = runnerUp ? scoredMap[runnerUp.id] : null;

  const cheapestPlan = [...comparedPlans].sort(
    (a, b) =>
      (scoredMap[a.id]?.pricing.monthlyTotal ?? 0) -
      (scoredMap[b.id]?.pricing.monthlyTotal ?? 0),
  )[0]!;

  const bestHospitalPlan = [...comparedPlans].sort((a, b) => {
    const diff =
      (scoredMap[b.id]?.score.subScores.hospital ?? 0) -
      (scoredMap[a.id]?.score.subScores.hospital ?? 0);
    if (diff !== 0) return diff;
    const specDiff = b.specialistRatePercent - a.specialistRatePercent;
    if (specDiff !== 0) return specDiff;
    return (
      (scoredMap[a.id]?.pricing.monthlyTotal ?? 0) -
      (scoredMap[b.id]?.pricing.monthlyTotal ?? 0)
    );
  })[0]!;

  const bestDayToDayPlan = [...comparedPlans].sort((a, b) => {
    const diff =
      (scoredMap[b.id]?.score.subScores.dayToDay ?? 0) -
      (scoredMap[a.id]?.score.subScores.dayToDay ?? 0);
    if (diff !== 0) return diff;
    return (
      (scoredMap[b.id]?.pricing.annualMsa ?? 0) -
      (scoredMap[a.id]?.pricing.annualMsa ?? 0)
    );
  })[0]!;

  const bestChronicPlan = [...comparedPlans].sort((a, b) => {
    const diff =
      (scoredMap[b.id]?.score.subScores.chronicOncology ?? 0) -
      (scoredMap[a.id]?.score.subScores.chronicOncology ?? 0);
    if (diff !== 0) return diff;
    return b.chronicConditionsCount - a.chronicConditionsCount;
  })[0]!;

  const categoryWinners: CategoryWinner[] = [
    {
      category: 'Lowest Monthly Cost',
      plan: cheapestPlan,
      stat: `${formatRand(scoredMap[cheapestPlan.id]!.pricing.monthlyTotal)}/mo`,
    },
    {
      category: 'Strongest Hospital Cover',
      plan: bestHospitalPlan,
      stat: `${bestHospitalPlan.specialistRatePercent}% tariff · ${
        bestHospitalPlan.hospitalAccess === 'any' ? 'Any hospital' : 'Network/Config'
      }`,
    },
    {
      category: 'Richest Day-to-Day & MSA',
      plan: bestDayToDayPlan,
      stat:
        scoredMap[bestDayToDayPlan.id]!.pricing.annualMsa > 0
          ? `${formatRand(scoredMap[bestDayToDayPlan.id]!.pricing.annualMsa)}/yr MSA`
          : bestDayToDayPlan.hasAtb
            ? 'Insured risk + threshold'
            : bestDayToDayPlan.dayToDayModel === 'network_copay'
              ? 'Network GP risk cover'
              : 'MediVault / Risk pool',
    },
    {
      category: 'Best Chronic & Oncology',
      plan: bestChronicPlan,
      stat: `${bestChronicPlan.chronicConditionsCount} conditions · ${
        bestChronicPlan.oncologyTier === 'unlimited_protocol'
          ? 'Unlimited oncology'
          : bestChronicPlan.oncologyTier === 'comprehensive_500k'
            ? 'R500k+ oncology'
            : bestChronicPlan.oncologyTier === 'enhanced_375k'
              ? 'R375k+ oncology'
              : 'PMB / R250k'
      }`,
    },
  ];

  const householdSizeText =
    household.adults === 0 && household.children === 0
      ? 'single member'
      : `household (${1 + household.adults} adult${1 + household.adults > 1 ? 's' : ''}${
          household.children > 0
            ? `, ${household.children} child${household.children > 1 ? 'ren' : ''}`
            : ''
        })`;

  const headline = `${topPlan.schemeName} ${topPlan.name} is your #1 match (${topEntry.score.overall}/100) for the ${persona.title} profile`;

  const reasons: string[] = [];

  if (runnerUp && runnerEntry) {
    const priceDiff = topEntry.pricing.monthlyTotal - runnerEntry.pricing.monthlyTotal;
    if (priceDiff < 0) {
      reasons.push(
        `It saves your ${householdSizeText} ${formatRand(Math.abs(priceDiff))}/mo compared to runner-up ${runnerUp.schemeName} ${runnerUp.name} while scoring higher overall (${topEntry.score.overall} vs ${runnerEntry.score.overall}).`,
      );
    } else if (priceDiff > 0) {
      reasons.push(
        `Although ${formatRand(priceDiff)}/mo more than ${runnerUp.schemeName} ${runnerUp.name}, it outperforms on your priority areas to take #1 (${topEntry.score.overall} vs ${runnerEntry.score.overall}).`,
      );
    } else {
      reasons.push(
        `At the same ${formatRand(topEntry.pricing.monthlyTotal)}/mo cost as ${runnerUp.name}, it edges ahead on overall benefits (${topEntry.score.overall} vs ${runnerEntry.score.overall}).`,
      );
    }
  }

  if (topEntry.pricing.freeChildrenCount > 0) {
    reasons.push(
      `Your family also benefits from its ${topPlan.maxBilledChildren}-child billing cap (${topEntry.pricing.freeChildrenCount} child${topEntry.pricing.freeChildrenCount > 1 ? 'ren' : ''} covered free).`,
    );
  }

  if (topPlan.specialistRatePercent >= 200) {
    reasons.push(
      `In-hospital specialists are covered up to ${topPlan.specialistRatePercent}% of scheme tariff, reducing specialist gap risk.`,
    );
  } else if (topEntry.pricing.annualMsa > 0) {
    reasons.push(
      `Includes ${formatRand(topEntry.pricing.annualMsa)}/yr in personal Medical Savings (${topPlan.msaPercentage}%).`,
    );
  } else if (topPlan.chronicConditionsCount >= 40) {
    reasons.push(
      `Covers ${topPlan.chronicConditionsCount} chronic conditions (well above the 27 statutory PMBs).`,
    );
  }

  const stateChronicPlan = comparedPlans.find((p) => p.chronicChannel === 'state_only');
  if (stateChronicPlan && stateChronicPlan.id !== topPlan.id) {
    reasons.push(
      `Note: ${stateChronicPlan.schemeName} ${stateChronicPlan.name} restricts chronic medication to State facilities only.`,
    );
  }

  return {
    topPlan,
    runnerUp,
    headline,
    summary: reasons.join(' '),
    categoryWinners,
  };
}
