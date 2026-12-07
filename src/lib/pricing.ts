import type {
  HouseholdConfig,
  HouseholdPricing,
  IncomeBandRate,
  MedicalAidPlan,
  PlanYear,
  YoYChange,
} from '../types/medicalAid';

export function formatRand(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return rounded < 0 ? `-R${formatted}` : `R${formatted}`;
}

export function resolveIncomeBand(
  bands: IncomeBandRate[],
  monthlyIncome: number,
): IncomeBandRate {
  const safeIncome = Math.max(0, monthlyIncome);
  const sorted = [...bands].sort((a, b) => a.minIncome - b.minIncome);

  for (const band of sorted) {
    if (
      safeIncome >= band.minIncome &&
      (band.maxIncome === null || safeIncome <= band.maxIncome)
    ) {
      return band;
    }
  }

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) {
    throw new Error('Income-banded plan must define at least one income band.');
  }
  return safeIncome < first.minIncome ? first : last;
}

export function calculateHouseholdPricing(
  plan: MedicalAidPlan,
  household: HouseholdConfig,
): HouseholdPricing {
  const adults = Math.max(0, Math.floor(household.adults));
  const children = Math.max(0, Math.floor(household.children));

  let principalRate = 0;
  let adultRate = 0;
  let childRate = 0;
  let activeIncomeBandLabel: string | null = null;

  if (plan.incomeBands && plan.incomeBands.length > 0) {
    const band = resolveIncomeBand(plan.incomeBands, household.monthlyIncome);
    principalRate = band.principal;
    adultRate = band.adult;
    childRate = band.child;
    activeIncomeBandLabel = band.label;
  } else if (plan.rates) {
    principalRate = plan.rates.principal;
    adultRate = plan.rates.adult;
    childRate = plan.rates.child;
  }

  const billableChildren =
    plan.maxBilledChildren === null
      ? children
      : Math.min(children, plan.maxBilledChildren);
  const freeChildrenCount = Math.max(0, children - billableChildren);

  const monthlyTotal =
    principalRate + adults * adultRate + billableChildren * childRate;

  let monthlyMsa = 0;
  if (plan.msaMonthly) {
    monthlyMsa =
      plan.msaMonthly.principal +
      adults * plan.msaMonthly.adult +
      billableChildren * plan.msaMonthly.child;
  } else if (plan.msaPercentage > 0) {
    monthlyMsa = Math.round(monthlyTotal * (plan.msaPercentage / 100));
  }

  const annualMsa = monthlyMsa * 12;
  const monthlyNetRiskCost = Math.max(0, monthlyTotal - monthlyMsa);

  return {
    monthlyTotal,
    monthlyMsa,
    annualMsa,
    monthlyNetRiskCost,
    principalRate,
    adultRate,
    childRate,
    billableChildren,
    freeChildrenCount,
    activeIncomeBandLabel,
  };
}

export function calculateYoYChange(
  currentPricing: HouseholdPricing,
  previousPlan: MedicalAidPlan,
  household: HouseholdConfig,
  previousYear: PlanYear,
): YoYChange {
  const previousPricing = calculateHouseholdPricing(previousPlan, household);
  const monthlyDiff = currentPricing.monthlyTotal - previousPricing.monthlyTotal;
  const percentChange =
    previousPricing.monthlyTotal > 0
      ? Math.round((monthlyDiff / previousPricing.monthlyTotal) * 1000) / 10
      : 0;

  return {
    previousYear,
    previousMonthlyTotal: previousPricing.monthlyTotal,
    monthlyDiff,
    percentChange,
  };
}

export function formatYoYPercent(percentChange: number): string {
  const normalized = Object.is(percentChange, -0) ? 0 : percentChange;
  const formatted = Number.isInteger(normalized)
    ? normalized.toFixed(0)
    : normalized.toFixed(1);
  return normalized > 0 ? `+${formatted}%` : `${formatted}%`;
}
