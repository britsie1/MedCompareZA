import type {
  HouseholdConfig,
  MedicalAidPlan,
  ScoredPlanEntry,
} from '../types/medicalAid';
import type {
  CoverHistoryStatus,
  LjpInput,
  LjpResult,
  PlanSwitchAnalysis,
  SwitchDiffItem,
  SwitchVerdictTag,
  WaitingPeriodAssessment,
} from '../types/switchAnalysis';
import { calculateHouseholdPricing, formatRand } from './pricing';

const HOSPITAL_ACCESS_RANK: Record<MedicalAidPlan['hospitalAccess'], number> = {
  dynamic: 1,
  network: 2,
  configurable: 3,
  any: 4,
};

const HOSPITAL_ACCESS_LABEL: Record<MedicalAidPlan['hospitalAccess'], string> = {
  dynamic: 'Dynamic AI/tier network',
  network: 'Designated network',
  configurable: 'Configurable hospital network',
  any: 'Any private hospital',
};

const COPAY_SEVERITY_RANK: Record<
  MedicalAidPlan['plannedAdmissionCopaySeverity'],
  number
> = {
  none: 3,
  low: 2,
  high: 1,
};

const COPAY_SEVERITY_LABEL: Record<
  MedicalAidPlan['plannedAdmissionCopaySeverity'],
  string
> = {
  none: 'R0 / minimal planned co-pays',
  low: 'Moderate planned co-pays',
  high: 'High procedure/non-network co-pays',
};

const CHRONIC_CHANNEL_RANK: Record<MedicalAidPlan['chronicChannel'], number> = {
  state_only: 1,
  dsp: 2,
  any: 3,
};

const CHRONIC_CHANNEL_LABEL: Record<MedicalAidPlan['chronicChannel'], string> = {
  state_only: 'State facilities only',
  dsp: 'DSP pharmacy network',
  any: 'Any pharmacy / open formulary',
};

const ONCOLOGY_TIER_RANK: Record<MedicalAidPlan['oncologyTier'], number> = {
  pmb_only: 1,
  standard_250k: 2,
  enhanced_375k: 3,
  comprehensive_500k: 4,
  unlimited_protocol: 5,
};

const ONCOLOGY_TIER_LABEL: Record<MedicalAidPlan['oncologyTier'], string> = {
  pmb_only: 'PMB cancer cover only',
  standard_250k: 'R250k+ threshold',
  enhanced_375k: 'R375k+ threshold',
  comprehensive_500k: 'R500k+ comprehensive',
  unlimited_protocol: 'Unlimited (protocol)',
};

export function calculateLateJoinerPenalty(input: LjpInput): LjpResult {
  const age = Math.max(18, Math.min(90, Math.floor(input.applicantAge)));
  if (age < 35) {
    return {
      uncoveredYearsAfter35: 0,
      penaltyPercent: 0,
      bandLabel: '0% (Under age 35)',
      applies: false,
    };
  }

  const yearsSince35 = age - 35;
  const creditable = Math.max(
    0,
    Math.min(yearsSince35, Math.floor(input.creditableYearsSince35)),
  );
  const uncovered = Math.max(0, yearsSince35 - creditable);

  if (uncovered === 0) {
    return {
      uncoveredYearsAfter35: 0,
      penaltyPercent: 0,
      bandLabel: '0% (No penalty)',
      applies: false,
    };
  }
  if (uncovered <= 4) {
    return {
      uncoveredYearsAfter35: uncovered,
      penaltyPercent: 5,
      bandLabel: '5% (1–4 yrs uncovered after 35)',
      applies: true,
    };
  }
  if (uncovered <= 14) {
    return {
      uncoveredYearsAfter35: uncovered,
      penaltyPercent: 25,
      bandLabel: '25% (5–14 yrs uncovered after 35)',
      applies: true,
    };
  }
  if (uncovered <= 24) {
    return {
      uncoveredYearsAfter35: uncovered,
      penaltyPercent: 50,
      bandLabel: '50% (15–24 yrs uncovered after 35)',
      applies: true,
    };
  }
  return {
    uncoveredYearsAfter35: uncovered,
    penaltyPercent: 75,
    bandLabel: '75% (25+ yrs uncovered after 35)',
    applies: true,
  };
}

export function assessWaitingPeriods(
  sameScheme: boolean,
  coverStatus: CoverHistoryStatus,
): WaitingPeriodAssessment {
  if (sameScheme) {
    return {
      sameScheme: true,
      generalWaitingMonths: 0,
      conditionSpecificMonths: 0,
      pmbCoveredDuringWait: true,
      headline: '0-month switch (Same scheme option change)',
      explanation:
        'Changing options within the same scheme during the annual option-change window does not trigger new general or condition-specific waiting periods.',
      severity: 'none',
    };
  }

  if (coverStatus === 'continuous_24m_plus') {
    return {
      sameScheme: false,
      generalWaitingMonths: 3,
      conditionSpecificMonths: 0,
      pmbCoveredDuringWait: true,
      headline: 'Max 3-month general wait (PMBs covered)',
      explanation:
        'With 24+ months of continuous SA medical aid and a break under 90 days, the new scheme may apply up to a 3-month general waiting period—no 12-month pre-existing condition wait, and PMBs remain covered.',
      severity: 'low',
    };
  }

  if (coverStatus === 'continuous_under_24m') {
    return {
      sameScheme: false,
      generalWaitingMonths: 0,
      conditionSpecificMonths: 12,
      pmbCoveredDuringWait: true,
      headline: 'Up to 12-month condition-specific wait (PMBs covered)',
      explanation:
        'With under 24 months of prior SA cover and a break under 90 days, the new scheme may apply a 12-month waiting period for pre-existing conditions (plus unexpired waiting periods), while still covering PMBs.',
      severity: 'low',
    };
  }

  return {
    sameScheme: false,
    generalWaitingMonths: 3,
    conditionSpecificMonths: 12,
    pmbCoveredDuringWait: false,
    headline: '3-month general + 12-month condition-specific wait',
    explanation:
      'After a break of more than 90 days (or joining for the first time), schemes may impose both a 3-month general and 12-month pre-existing condition waiting period, and may exclude PMBs during the wait.',
    severity: 'high',
  };
}

export function analyzePlanSwitch(
  currentPlan: MedicalAidPlan,
  candidatePlan: MedicalAidPlan,
  household: HouseholdConfig,
  ljpPercent: 0 | 5 | 25 | 50 | 75 = 0,
): PlanSwitchAnalysis {
  const currentPricing = calculateHouseholdPricing(currentPlan, household);
  const candidatePricing = calculateHouseholdPricing(candidatePlan, household);
  const sameScheme = currentPlan.schemeId === candidatePlan.schemeId;

  const monthlyDiff = candidatePricing.monthlyTotal - currentPricing.monthlyTotal;
  const annualDiff = monthlyDiff * 12;
  const msaAnnualDiff = candidatePricing.annualMsa - currentPricing.annualMsa;
  const netRiskMonthlyDiff =
    candidatePricing.monthlyNetRiskCost - currentPricing.monthlyNetRiskCost;
  const estimatedMonthlyLjpRand = Math.round(
    candidatePricing.monthlyNetRiskCost * (ljpPercent / 100),
  );

  const gains: SwitchDiffItem[] = [];
  const losses: SwitchDiffItem[] = [];

  // 1. Hospital Access
  const hospDiff =
    HOSPITAL_ACCESS_RANK[candidatePlan.hospitalAccess] -
    HOSPITAL_ACCESS_RANK[currentPlan.hospitalAccess];
  if (hospDiff > 0) {
    gains.push({
      category: 'Hospital',
      label: 'Wider hospital freedom',
      detail: `${HOSPITAL_ACCESS_LABEL[candidatePlan.hospitalAccess]} vs ${HOSPITAL_ACCESS_LABEL[currentPlan.hospitalAccess]}`,
    });
  } else if (hospDiff < 0) {
    losses.push({
      category: 'Hospital',
      label: 'Tighter hospital network',
      detail: `${HOSPITAL_ACCESS_LABEL[candidatePlan.hospitalAccess]} vs ${HOSPITAL_ACCESS_LABEL[currentPlan.hospitalAccess]}`,
    });
  }

  // 2. Specialist Tariff %
  const specDiff =
    candidatePlan.specialistRatePercent - currentPlan.specialistRatePercent;
  if (specDiff > 0) {
    gains.push({
      category: 'Specialists',
      label: `Higher ${candidatePlan.specialistRatePercent}% specialist tariff`,
      detail: `Up from ${currentPlan.specialistRatePercent}% in-hospital cover`,
    });
  } else if (specDiff < 0) {
    losses.push({
      category: 'Specialists',
      label: `Lower ${candidatePlan.specialistRatePercent}% specialist tariff`,
      detail:
        candidatePlan.specialistRatePercent === 100
          ? `Down from ${currentPlan.specialistRatePercent}% — pair with Gap Cover`
          : `Down from ${currentPlan.specialistRatePercent}% of scheme rate`,
    });
  }

  // 3. Planned Admission Co-pay Severity
  const copayDiff =
    COPAY_SEVERITY_RANK[candidatePlan.plannedAdmissionCopaySeverity] -
    COPAY_SEVERITY_RANK[currentPlan.plannedAdmissionCopaySeverity];
  if (copayDiff > 0) {
    gains.push({
      category: 'Co-pays',
      label: 'Lower planned admission co-pays',
      detail: COPAY_SEVERITY_LABEL[candidatePlan.plannedAdmissionCopaySeverity],
    });
  } else if (copayDiff < 0) {
    losses.push({
      category: 'Co-pays',
      label: 'Higher planned admission co-pays',
      detail: COPAY_SEVERITY_LABEL[candidatePlan.plannedAdmissionCopaySeverity],
    });
  }

  // 4. Annual MSA
  if (msaAnnualDiff >= 600) {
    gains.push({
      category: 'Day-to-Day',
      label: `+${formatRand(msaAnnualDiff)}/yr Medical Savings`,
      detail: `${formatRand(candidatePricing.annualMsa)}/yr vs ${formatRand(currentPricing.annualMsa)}/yr`,
    });
  } else if (msaAnnualDiff <= -600) {
    losses.push({
      category: 'Day-to-Day',
      label: `${formatRand(Math.abs(msaAnnualDiff))}/yr less Medical Savings`,
      detail:
        candidatePricing.annualMsa === 0
          ? `No personal MSA (down from ${formatRand(currentPricing.annualMsa)}/yr)`
          : `${formatRand(candidatePricing.annualMsa)}/yr vs ${formatRand(currentPricing.annualMsa)}/yr`,
    });
  }

  // 5. Above Threshold Benefit (ATB)
  if (candidatePlan.hasAtb && !currentPlan.hasAtb) {
    gains.push({
      category: 'Safety Net',
      label: 'Adds Above Threshold / day-to-day risk',
      detail: candidatePlan.atbSummary,
    });
  } else if (!candidatePlan.hasAtb && currentPlan.hasAtb) {
    losses.push({
      category: 'Safety Net',
      label: 'No Above Threshold safety net',
      detail: 'No extended risk cover once day-to-day funds deplete',
    });
  }

  // 6. Chronic Conditions Count
  const chronicCountDiff =
    candidatePlan.chronicConditionsCount - currentPlan.chronicConditionsCount;
  if (chronicCountDiff >= 3) {
    gains.push({
      category: 'Chronic',
      label: `+${chronicCountDiff} chronic conditions`,
      detail: `${candidatePlan.chronicConditionsCount} vs ${currentPlan.chronicConditionsCount} conditions`,
    });
  } else if (chronicCountDiff <= -3) {
    losses.push({
      category: 'Chronic',
      label: `${Math.abs(chronicCountDiff)} fewer chronic conditions`,
      detail: `${candidatePlan.chronicConditionsCount} vs ${currentPlan.chronicConditionsCount} conditions`,
    });
  }

  // 7. Chronic Channel
  const channelDiff =
    CHRONIC_CHANNEL_RANK[candidatePlan.chronicChannel] -
    CHRONIC_CHANNEL_RANK[currentPlan.chronicChannel];
  if (channelDiff > 0) {
    gains.push({
      category: 'Chronic',
      label:
        currentPlan.chronicChannel === 'state_only'
          ? 'Private pharmacy chronic access'
          : 'Broader chronic pharmacy choice',
      detail: CHRONIC_CHANNEL_LABEL[candidatePlan.chronicChannel],
    });
  } else if (channelDiff < 0) {
    losses.push({
      category: 'Chronic',
      label:
        candidatePlan.chronicChannel === 'state_only'
          ? 'Restricted to State facilities for chronic meds'
          : 'Narrower chronic pharmacy channel',
      detail: CHRONIC_CHANNEL_LABEL[candidatePlan.chronicChannel],
    });
  }

  // 8. Oncology Tier
  const oncologyDiff =
    ONCOLOGY_TIER_RANK[candidatePlan.oncologyTier] -
    ONCOLOGY_TIER_RANK[currentPlan.oncologyTier];
  if (oncologyDiff > 0) {
    gains.push({
      category: 'Oncology',
      label: 'Stronger oncology cover',
      detail: `${ONCOLOGY_TIER_LABEL[candidatePlan.oncologyTier]} vs ${ONCOLOGY_TIER_LABEL[currentPlan.oncologyTier]}`,
    });
  } else if (oncologyDiff < 0) {
    losses.push({
      category: 'Oncology',
      label: 'Lower oncology limit',
      detail: `${ONCOLOGY_TIER_LABEL[candidatePlan.oncologyTier]} vs ${ONCOLOGY_TIER_LABEL[currentPlan.oncologyTier]}`,
    });
  }

  // 9. Maternity & Private Ward
  const matDiff = candidatePlan.maternityRating - currentPlan.maternityRating;
  const gainedWard =
    candidatePlan.maternityPrivateWard && !currentPlan.maternityPrivateWard;
  const lostWard =
    !candidatePlan.maternityPrivateWard && currentPlan.maternityPrivateWard;
  if (matDiff >= 1 || gainedWard) {
    gains.push({
      category: 'Maternity',
      label: gainedWard
        ? 'Adds private maternity ward'
        : 'Richer maternity benefits',
      detail: `${candidatePlan.maternityRating}/5 rating vs ${currentPlan.maternityRating}/5`,
    });
  } else if (matDiff <= -1 || lostWard) {
    losses.push({
      category: 'Maternity',
      label: lostWard
        ? 'Loses private maternity ward'
        : 'Lighter maternity benefits',
      detail: `${candidatePlan.maternityRating}/5 rating vs ${currentPlan.maternityRating}/5`,
    });
  }

  // 10. Child Billing Cap & Max Child Age
  const freeKidsDiff =
    candidatePricing.freeChildrenCount - currentPricing.freeChildrenCount;
  if (freeKidsDiff > 0) {
    gains.push({
      category: 'Family',
      label: `${freeKidsDiff} more free child${freeKidsDiff > 1 ? 'ren' : ''}`,
      detail: `${candidatePlan.maxBilledChildren}-child billing cap saves monthly`,
    });
  } else if (freeKidsDiff < 0) {
    losses.push({
      category: 'Family',
      label: `${Math.abs(freeKidsDiff)} fewer free child${Math.abs(freeKidsDiff) > 1 ? 'ren' : ''}`,
      detail:
        candidatePlan.maxBilledChildren === null
          ? 'All children billed (no child cap)'
          : `Bills up to ${candidatePlan.maxBilledChildren} children`,
    });
  } else if (household.children > 0) {
    const childAgeDiff = candidatePlan.maxChildAge - currentPlan.maxChildAge;
    if (childAgeDiff >= 2) {
      gains.push({
        category: 'Family',
        label: `Child rates up to age ${candidatePlan.maxChildAge}`,
        detail: `Up from age ${currentPlan.maxChildAge}`,
      });
    } else if (childAgeDiff <= -2) {
      losses.push({
        category: 'Family',
        label: `Child rates end earlier (age ${candidatePlan.maxChildAge})`,
        detail: `Down from age ${currentPlan.maxChildAge}`,
      });
    }
  }

  let verdictTag: SwitchVerdictTag = 'similar';
  let verdictLabel = 'Similar Cost';

  if (monthlyDiff <= -100) {
    if (gains.length >= losses.length) {
      verdictTag = 'save_and_upgrade';
      verdictLabel = 'Save + Upgrade';
    } else {
      verdictTag = 'save_with_tradeoffs';
      verdictLabel = 'Save with Trade-offs';
    }
  } else if (monthlyDiff >= 100) {
    if (gains.length > losses.length) {
      verdictTag = 'upgrade_more_cost';
      verdictLabel = 'Richer Cover';
    } else {
      verdictTag = 'costly_downgrade';
      verdictLabel = 'More Cost, Fewer Gains';
    }
  }

  return {
    currentPlan,
    candidatePlan,
    currentPricing,
    candidatePricing,
    sameScheme,
    monthlyDiff,
    annualDiff,
    msaAnnualDiff,
    netRiskMonthlyDiff,
    estimatedMonthlyLjpRand,
    gains,
    losses,
    verdictTag,
    verdictLabel,
  };
}

export function suggestSwitchAlternatives(
  currentPlan: MedicalAidPlan,
  allPlans: MedicalAidPlan[],
  scoredMap: Record<string, ScoredPlanEntry>,
  limit = 3,
): MedicalAidPlan[] {
  const currentEntry = scoredMap[currentPlan.id];
  const currentScore = currentEntry?.score.overall ?? 0;
  const currentMonthly = currentEntry?.pricing.monthlyTotal ?? Infinity;

  const candidates = allPlans.filter((p) => p.id !== currentPlan.id);

  const prioritized = candidates.filter((p) => {
    const entry = scoredMap[p.id];
    if (!entry) return false;
    return (
      entry.score.overall > currentScore ||
      (entry.pricing.monthlyTotal < currentMonthly &&
        entry.score.overall >= currentScore - 8)
    );
  });

  const pool = prioritized.length >= limit ? prioritized : candidates;

  return [...pool]
    .sort((a, b) => {
      const scoreDiff =
        (scoredMap[b.id]?.score.overall ?? 0) -
        (scoredMap[a.id]?.score.overall ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (
        (scoredMap[a.id]?.pricing.monthlyTotal ?? 0) -
        (scoredMap[b.id]?.pricing.monthlyTotal ?? 0)
      );
    })
    .slice(0, limit);
}
