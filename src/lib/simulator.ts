import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaId,
} from '../types/medicalAid';
import type {
  PlanSimulationResult,
  ScenarioId,
  ScenarioPreset,
  SimulationConfig,
  SimulationInsight,
} from '../types/simulator';
import { calculateHouseholdPricing, formatRand } from './pricing';

export const SARS_MTC_MAIN_MONTHLY = 364;
export const SARS_MTC_FIRST_DEP_MONTHLY = 364;
export const SARS_MTC_EXTRA_DEP_MONTHLY = 246;
export const GP_VISIT_UNIT_COST = 850;
export const SPECIALIST_CONSULT_UNIT_COST = 1600;
export const GAP_COVER_ANNUAL_CAP = 210000;
export const GAP_COVER_NON_NETWORK_COPAY_CAP = 10000;

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'healthy',
    label: 'Healthy / Routine Year',
    shortLabel: 'Healthy Year',
    subtitle: 'Routine GP visits, scripts & basic dental/optical',
    icon: 'heart',
    hasHospitalEvent: false,
    isEmergencyPmb: false,
    specialistBaseTariff: 0,
    antenatalPackageCost: 0,
    privateWardUpgradeCost: 0,
    defaultGpPerMember: 3,
    defaultDentalOptical: 2500,
    defaultSpecialistVisits: 0,
    defaultNonPmbChronicMonthly: 0,
  },
  {
    id: 'planned_procedure',
    label: 'Planned Surgery / Scope',
    shortLabel: 'Planned Surgery',
    subtitle: 'Elective admission, co-pays & specialist tariff shortfalls',
    icon: 'scissors',
    hasHospitalEvent: true,
    isEmergencyPmb: false,
    specialistBaseTariff: 28000,
    antenatalPackageCost: 0,
    privateWardUpgradeCost: 0,
    defaultGpPerMember: 4,
    defaultDentalOptical: 3000,
    defaultSpecialistVisits: 2,
    defaultNonPmbChronicMonthly: 0,
  },
  {
    id: 'maternity',
    label: 'Having a Baby',
    shortLabel: 'Maternity',
    subtitle: 'Antenatal scans, gynae tariff gap, delivery & private ward',
    icon: 'baby',
    hasHospitalEvent: true,
    isEmergencyPmb: false,
    specialistBaseTariff: 22000,
    antenatalPackageCost: 14000,
    privateWardUpgradeCost: 6000,
    defaultGpPerMember: 5,
    defaultDentalOptical: 2500,
    defaultSpecialistVisits: 1,
    defaultNonPmbChronicMonthly: 0,
  },
  {
    id: 'major_emergency',
    label: 'Major Hospital Emergency',
    shortLabel: 'Emergency',
    subtitle: 'PMB emergency admission with multi-specialist billing',
    icon: 'ambulance',
    hasHospitalEvent: true,
    isEmergencyPmb: true,
    specialistBaseTariff: 55000,
    antenatalPackageCost: 0,
    privateWardUpgradeCost: 0,
    defaultGpPerMember: 4,
    defaultDentalOptical: 3000,
    defaultSpecialistVisits: 2,
    defaultNonPmbChronicMonthly: 0,
  },
  {
    id: 'chronic_care',
    label: 'Ongoing Chronic Care',
    shortLabel: 'Chronic Care',
    subtitle: 'Frequent GP/specialist follow-ups & non-PMB chronic meds',
    icon: 'pill',
    hasHospitalEvent: false,
    isEmergencyPmb: false,
    specialistBaseTariff: 0,
    antenatalPackageCost: 0,
    privateWardUpgradeCost: 0,
    defaultGpPerMember: 6,
    defaultDentalOptical: 3500,
    defaultSpecialistVisits: 3,
    defaultNonPmbChronicMonthly: 1400,
  },
];

export function getScenarioPreset(id: ScenarioId): ScenarioPreset {
  return SCENARIO_PRESETS.find((s) => s.id === id) ?? SCENARIO_PRESETS[0]!;
}

export function getMonthName(month: number): string {
  const idx = Math.max(1, Math.min(12, Math.round(month))) - 1;
  return MONTH_SHORT_NAMES[idx]!;
}

export function calculateMonthlySarsTaxCredit(household: HouseholdConfig): number {
  const totalMembers =
    1 +
    Math.max(0, Math.floor(household.adults)) +
    Math.max(0, Math.floor(household.children));

  if (totalMembers <= 1) return SARS_MTC_MAIN_MONTHLY;
  if (totalMembers === 2) return SARS_MTC_MAIN_MONTHLY + SARS_MTC_FIRST_DEP_MONTHLY;
  return (
    SARS_MTC_MAIN_MONTHLY +
    SARS_MTC_FIRST_DEP_MONTHLY +
    (totalMembers - 2) * SARS_MTC_EXTRA_DEP_MONTHLY
  );
}

export function calculateAnnualSarsTaxCredit(household: HouseholdConfig): number {
  return calculateMonthlySarsTaxCredit(household) * 12;
}

export function getDefaultScenarioForPersona(personaId: PersonaId): ScenarioId {
  switch (personaId) {
    case 'maternity':
      return 'maternity';
    case 'chronic_care':
      return 'chronic_care';
    case 'senior_comprehensive':
      return 'planned_procedure';
    default:
      return 'healthy';
  }
}

export function createDefaultSimulationConfig(
  scenarioId: ScenarioId,
  household: HouseholdConfig,
  preserve?: Partial<
    Pick<
      SimulationConfig,
      | 'includeGapCover'
      | 'gapCoverMonthly'
      | 'includeSarsTaxCredit'
      | 'creditUnusedMsa'
      | 'specialistBillingPercent'
      | 'useNetworkHospital'
    >
  >,
): SimulationConfig {
  const preset = getScenarioPreset(scenarioId);
  const totalMembers =
    1 +
    Math.max(0, Math.floor(household.adults)) +
    Math.max(0, Math.floor(household.children));

  const gpVisitsPerYear = Math.min(
    30,
    Math.max(1, preset.defaultGpPerMember * Math.min(totalMembers, 4)),
  );
  const dentalOpticalSpend = Math.min(
    25000,
    Math.round(
      (preset.defaultDentalOptical * (1 + (totalMembers - 1) * 0.45)) / 500,
    ) * 500,
  );

  return {
    scenarioId,
    gpVisitsPerYear,
    dentalOpticalSpend,
    specialistVisitsPerYear: preset.defaultSpecialistVisits,
    nonPmbChronicMonthly: preset.defaultNonPmbChronicMonthly,
    specialistBillingPercent: preserve?.specialistBillingPercent ?? 250,
    useNetworkHospital: preserve?.useNetworkHospital ?? true,
    includeGapCover: preserve?.includeGapCover ?? false,
    gapCoverMonthly: preserve?.gapCoverMonthly ?? 450,
    includeSarsTaxCredit: preserve?.includeSarsTaxCredit ?? true,
    creditUnusedMsa: preserve?.creditUnusedMsa ?? false,
  };
}

const DENTAL_RISK_CAP_BY_RATING = [0, 0, 1800, 3200, 5000, 7500] as const;

export function simulatePlanAnnualCost(
  plan: MedicalAidPlan,
  household: HouseholdConfig,
  config: SimulationConfig,
): PlanSimulationResult {
  const preset = getScenarioPreset(config.scenarioId);
  const pricing = calculateHouseholdPricing(plan, household);
  const totalMembers =
    1 +
    Math.max(0, Math.floor(household.adults)) +
    Math.max(0, Math.floor(household.children));

  const annualPremiums = pricing.monthlyTotal * 12;
  const sarsTaxCredit = config.includeSarsTaxCredit
    ? Math.min(annualPremiums, calculateAnnualSarsTaxCredit(household))
    : 0;
  const netAnnualPremiums = annualPremiums - sarsTaxCredit;

  // Routine & out-of-hospital annual demand
  const gpCost = Math.max(0, config.gpVisitsPerYear) * GP_VISIT_UNIT_COST;
  const dentalOpticalCost = Math.max(0, config.dentalOpticalSpend);
  const specialistConsultCost =
    Math.max(0, config.specialistVisitsPerYear) * SPECIALIST_CONSULT_UNIT_COST;
  const nonPmbChronicAnnual = Math.max(0, config.nonPmbChronicMonthly) * 12;
  const antenatalCost = preset.antenatalPackageCost;

  const routineTotalDemand =
    gpCost +
    dentalOpticalCost +
    specialistConsultCost +
    nonPmbChronicAnnual +
    antenatalCost;

  // 1. Risk-funded coverage before MSA/OOP
  let chronicRiskRate = 0;
  if (plan.chronicConditionsCount >= 50) chronicRiskRate = 0.9;
  else if (plan.chronicConditionsCount >= 40) chronicRiskRate = 0.75;
  else if (plan.chronicConditionsCount >= 31) chronicRiskRate = 0.45;
  const chronicRiskCovered = Math.round(nonPmbChronicAnnual * chronicRiskRate);

  let antenatalRiskRate = 0.3;
  if (plan.maternityRating >= 5) antenatalRiskRate = 0.95;
  else if (plan.maternityRating === 4) antenatalRiskRate = 0.85;
  else if (plan.maternityRating === 3) antenatalRiskRate = 0.7;
  else if (plan.maternityRating === 2) antenatalRiskRate = 0.5;
  const antenatalRiskCovered =
    antenatalCost > 0 ? Math.round(antenatalCost * antenatalRiskRate) : 0;

  const baseDayToDayDemand = gpCost + dentalOpticalCost + specialistConsultCost;
  let dayToDayRiskCovered = 0;

  switch (plan.dayToDayModel) {
    case 'hospital_only':
      dayToDayRiskCovered = plan.atbSummary.toLowerCase().includes('booster')
        ? Math.min(baseDayToDayDemand, 1500)
        : 0;
      break;
    case 'network_copay': {
      const perVisitCopay = plan.tier === 'income_banded' ? 0 : 120;
      const gpCovered = Math.max(
        0,
        gpCost - Math.max(0, config.gpVisitsPerYear) * perVisitCopay,
      );
      const dentalCap =
        DENTAL_RISK_CAP_BY_RATING[plan.dentistryOptometryRating] ?? 0;
      const dentalCovered = Math.min(dentalOpticalCost, dentalCap);
      dayToDayRiskCovered = gpCovered + dentalCovered;
      break;
    }
    case 'medivault':
      dayToDayRiskCovered =
        plan.dentistryOptometryRating >= 3
          ? Math.min(dentalOpticalCost, 1500)
          : 0;
      break;
    case 'msa_only':
      dayToDayRiskCovered = 0;
      break;
    case 'insured_risk': {
      const basePool =
        (plan.hasAtb ? 12000 : 7500) +
        (totalMembers - 1) * (plan.hasAtb ? 5500 : 3500) +
        Math.max(0, plan.dentistryOptometryRating - 2) * 1500;
      dayToDayRiskCovered = Math.min(baseDayToDayDemand, basePool);
      break;
    }
    case 'msa_plus_risk':
      dayToDayRiskCovered =
        Math.round(gpCost * 0.45) +
        Math.min(dentalOpticalCost, plan.dentistryOptometryRating * 750);
      break;
    case 'msa_plus_atb':
      dayToDayRiskCovered = Math.round(gpCost * 0.15);
      break;
  }

  const schemeRiskDayToDayPaid = Math.min(
    routineTotalDemand,
    chronicRiskCovered + antenatalRiskCovered + dayToDayRiskCovered,
  );
  const remainingDayToDay = Math.max(
    0,
    routineTotalDemand - schemeRiskDayToDayPaid,
  );

  // 2. MSA & Above Threshold Benefit (ATB) / Self-Payment Gap
  const msaUsed = Math.min(pricing.annualMsa, remainingDayToDay);
  const unusedMsa = Math.max(0, pricing.annualMsa - msaUsed);
  const msaDepletionMonth =
    pricing.annualMsa > 0 && remainingDayToDay > pricing.annualMsa
      ? Math.max(
          1,
          Math.min(
            12,
            Math.floor((pricing.annualMsa / remainingDayToDay) * 12) + 1,
          ),
        )
      : null;

  const postMsaRemaining = Math.max(0, remainingDayToDay - msaUsed);

  let selfPaymentGapPaid = 0;
  let atbCovered = 0;
  let dayToDayOutOfPocket = 0;

  if (plan.hasAtb && postMsaRemaining > 0) {
    const spgTarget =
      plan.tier === 'comprehensive' &&
      (plan.msaPercentage >= 25 || pricing.principalRate >= 10000)
        ? 2500 * Math.min(totalMembers, 3)
        : plan.tier === 'comprehensive'
          ? 4500 + (totalMembers - 1) * 1800
          : 6500 + (totalMembers - 1) * 2000;

    selfPaymentGapPaid = Math.min(postMsaRemaining, spgTarget);
    const aboveThresholdDemand = Math.max(0, postMsaRemaining - selfPaymentGapPaid);
    atbCovered = Math.round(aboveThresholdDemand * 0.85);
    dayToDayOutOfPocket = Math.round(
      selfPaymentGapPaid + (aboveThresholdDemand - atbCovered),
    );
  } else {
    dayToDayOutOfPocket = Math.round(postMsaRemaining);
  }

  // 3. Hospital Co-payments, Specialist Tariff Shortfall & Maternity Ward
  const maternityWardOutOfPocket =
    preset.privateWardUpgradeCost > 0 && !plan.maternityPrivateWard
      ? preset.privateWardUpgradeCost
      : 0;

  let rawHospitalCopay = 0;
  if (preset.hasHospitalEvent && !preset.isEmergencyPmb) {
    const baseProcedureCopay =
      plan.plannedAdmissionCopaySeverity === 'high'
        ? 6500
        : plan.plannedAdmissionCopaySeverity === 'low'
          ? 2500
          : 0;
    const nonNetworkPenalty = !config.useNetworkHospital
      ? plan.hospitalAccess === 'any'
        ? 0
        : plan.hospitalAccess === 'configurable'
          ? 4500
          : 13500
      : 0;
    rawHospitalCopay = Math.max(baseProcedureCopay, nonNetworkPenalty);
  }

  let rawSpecialistShortfall = 0;
  if (preset.hasHospitalEvent) {
    const gapRatio = Math.max(
      0,
      (config.specialistBillingPercent - plan.specialistRatePercent) / 100,
    );
    rawSpecialistShortfall = Math.round(preset.specialistBaseTariff * gapRatio);
  }

  // 4. Gap Cover
  let annualGapCoverPremium = 0;
  let gapCoverSaved = 0;
  let netSpecialistShortfall = rawSpecialistShortfall;
  let netHospitalCopay = rawHospitalCopay;

  if (config.includeGapCover) {
    annualGapCoverPremium = Math.max(0, Math.round(config.gapCoverMonthly)) * 12;
    const gapCoveredShortfall = Math.min(
      rawSpecialistShortfall,
      GAP_COVER_ANNUAL_CAP,
    );
    const gapCoveredCopay = config.useNetworkHospital
      ? rawHospitalCopay
      : Math.min(rawHospitalCopay, GAP_COVER_NON_NETWORK_COPAY_CAP);
    gapCoverSaved = gapCoveredShortfall + gapCoveredCopay;
    netSpecialistShortfall = rawSpecialistShortfall - gapCoveredShortfall;
    netHospitalCopay = rawHospitalCopay - gapCoveredCopay;
  }

  const totalOutOfPocket =
    dayToDayOutOfPocket +
    netHospitalCopay +
    netSpecialistShortfall +
    maternityWardOutOfPocket;
  const annualCashOutflow =
    netAnnualPremiums + totalOutOfPocket + annualGapCoverPremium;
  const effectiveAnnualCost = config.creditUnusedMsa
    ? Math.max(0, annualCashOutflow - unusedMsa)
    : annualCashOutflow;
  const effectiveMonthlyCost = Math.round(effectiveAnnualCost / 12);

  // 5. Plan-specific warnings
  const warnings: string[] = [];
  if (plan.chronicChannel === 'state_only' && config.scenarioId === 'chronic_care') {
    warnings.push(
      'PMB chronic medication must be collected from State facilities — private pharmacy costs apply out of pocket.',
    );
  }
  if (!config.includeGapCover && rawSpecialistShortfall >= 10000) {
    warnings.push(
      `${formatRand(rawSpecialistShortfall)} specialist tariff shortfall at ${config.specialistBillingPercent}% billing (${plan.specialistRatePercent}% plan cover).`,
    );
  }
  if (msaDepletionMonth !== null && msaDepletionMonth <= 6) {
    warnings.push(
      `Personal MSA runs dry in ${getMonthName(msaDepletionMonth)}, leaving remaining day-to-day bills out of pocket.`,
    );
  }
  if (
    !config.useNetworkHospital &&
    rawHospitalCopay >= 10000 &&
    !preset.isEmergencyPmb
  ) {
    warnings.push(
      `Non-network planned admission triggers an estimated ${formatRand(rawHospitalCopay)} co-payment.`,
    );
  }

  return {
    plan,
    pricing,
    annualPremiums,
    sarsTaxCredit,
    netAnnualPremiums,
    routineTotalDemand,
    schemeRiskDayToDayPaid,
    msaUsed,
    unusedMsa,
    msaDepletionMonth,
    selfPaymentGapPaid,
    atbCovered,
    dayToDayOutOfPocket,
    rawHospitalCopay,
    rawSpecialistShortfall,
    maternityWardOutOfPocket,
    annualGapCoverPremium,
    gapCoverSaved,
    netHospitalCopay,
    netSpecialistShortfall,
    totalOutOfPocket,
    annualCashOutflow,
    effectiveAnnualCost,
    effectiveMonthlyCost,
    warnings,
  };
}

export function simulateComparedPlans(
  plans: MedicalAidPlan[],
  household: HouseholdConfig,
  config: SimulationConfig,
): PlanSimulationResult[] {
  return plans.map((plan) => simulatePlanAnnualCost(plan, household, config));
}

export function generateSimulationInsights(
  results: PlanSimulationResult[],
  _household: HouseholdConfig,
  config: SimulationConfig,
): SimulationInsight[] {
  if (results.length < 2) return [];

  const insights: SimulationInsight[] = [];

  const byEffective = [...results].sort(
    (a, b) => a.effectiveAnnualCost - b.effectiveAnnualCost,
  );
  const byPremium = [...results].sort(
    (a, b) => a.annualPremiums - b.annualPremiums,
  );

  const cheapestEffective = byEffective[0]!;
  const priciestEffective = byEffective[byEffective.length - 1]!;
  const cheapestPremium = byPremium[0]!;

  const reversalSavings =
    cheapestPremium.effectiveAnnualCost - cheapestEffective.effectiveAnnualCost;

  if (
    cheapestEffective.plan.id !== cheapestPremium.plan.id &&
    reversalSavings >= 1200
  ) {
    const premiumDiff =
      cheapestEffective.annualPremiums - cheapestPremium.annualPremiums;
    insights.push({
      id: 'cost-reversal',
      tone: 'sky',
      title: 'Cheapest monthly premium ≠ lowest true annual cost',
      body: `${cheapestEffective.plan.schemeName} ${cheapestEffective.plan.name} costs ${formatRand(premiumDiff)}/yr more in premiums than ${cheapestPremium.plan.name}, yet saves ${formatRand(reversalSavings)}/yr overall once day-to-day & hospital shortfalls are included.`,
    });
  } else {
    const spread =
      priciestEffective.effectiveAnnualCost - cheapestEffective.effectiveAnnualCost;
    insights.push({
      id: 'top-cost-winner',
      tone: 'emerald',
      title: `${cheapestEffective.plan.schemeName} ${cheapestEffective.plan.name} wins this scenario`,
      body: `At ${formatRand(cheapestEffective.effectiveAnnualCost)}/yr (${formatRand(cheapestEffective.effectiveMonthlyCost)}/mo effective), it saves ${formatRand(spread)}/yr compared to ${priciestEffective.plan.schemeName} ${priciestEffective.plan.name}.`,
    });
  }

  const annualGapPremium = Math.max(0, Math.round(config.gapCoverMonthly)) * 12;

  if (!config.includeGapCover) {
    let bestPlan: PlanSimulationResult | null = null;
    let bestNetSavings = 0;

    for (const r of results) {
      const potentialShortfall = Math.min(
        r.rawSpecialistShortfall,
        GAP_COVER_ANNUAL_CAP,
      );
      const potentialCopay = config.useNetworkHospital
        ? r.rawHospitalCopay
        : Math.min(r.rawHospitalCopay, GAP_COVER_NON_NETWORK_COPAY_CAP);
      const netSavings = potentialShortfall + potentialCopay - annualGapPremium;
      if (netSavings > bestNetSavings) {
        bestNetSavings = netSavings;
        bestPlan = r;
      }
    }

    if (bestPlan && bestNetSavings >= 3000) {
      insights.push({
        id: 'gap-cover-opportunity',
        tone: 'amber',
        title: `Gap Cover cuts net annual cost by ${formatRand(bestNetSavings)}`,
        body: `Adding Gap Cover (${formatRand(config.gapCoverMonthly)}/mo) absorbs ${bestPlan.plan.schemeName} ${bestPlan.plan.name}'s hospital & ${config.specialistBillingPercent}% specialist shortfalls for a net saving of ${formatRand(bestNetSavings)}/yr.`,
        actionLabel: 'Enable Gap Cover',
        actionType: 'enable_gap_cover',
      });
    }
  } else {
    const hundredWithGap = byEffective.find(
      (r) => r.plan.specialistRatePercent === 100 && r.gapCoverSaved > 0,
    );
    const highTariffPlan = byEffective.find(
      (r) => r.plan.specialistRatePercent >= 200,
    );

    if (hundredWithGap && highTariffPlan) {
      const diff =
        highTariffPlan.effectiveAnnualCost - hundredWithGap.effectiveAnnualCost;
      if (diff >= 2400) {
        insights.push({
          id: 'gap-cover-win',
          tone: 'emerald',
          title: '100% plan + Gap Cover beats 200%–300% plan',
          body: `${hundredWithGap.plan.schemeName} ${hundredWithGap.plan.name} (100% + Gap Cover) costs ${formatRand(diff)}/yr less than ${highTariffPlan.plan.schemeName} ${highTariffPlan.plan.name} (${highTariffPlan.plan.specialistRatePercent}%) while shielding you from ${config.specialistBillingPercent}% specialist billing.`,
        });
      }
    }
  }

  return insights;
}
