import { describe, expect, it } from 'vitest';
import { ALL_KNOWN_PLAN_IDS, PLANS_2027 } from '../../data/plans';
import {
  SCENARIO_PRESETS,
  calculateAnnualSarsTaxCredit,
  calculateMonthlySarsTaxCredit,
  createDefaultSimulationConfig,
  generateSimulationInsights,
  simulateComparedPlans,
  simulatePlanAnnualCost,
} from '../simulator';
import { buildUrlQuery, parseUrlQuery } from '../urlState';

function getPlan2027(id: string) {
  const plan = PLANS_2027.find((p) => p.id === id);
  if (!plan) throw new Error(`2027 plan not found: ${id}`);
  return plan;
}

describe('True Annual Cost & Stress-Test Simulator', () => {
  it('calculates SARS Section 6A monthly and annual medical tax credits accurately', () => {
    expect(
      calculateMonthlySarsTaxCredit({ adults: 0, children: 0, monthlyIncome: 25000 }),
    ).toBe(364);
    expect(
      calculateMonthlySarsTaxCredit({ adults: 1, children: 0, monthlyIncome: 25000 }),
    ).toBe(728);
    expect(
      calculateMonthlySarsTaxCredit({ adults: 1, children: 1, monthlyIncome: 25000 }),
    ).toBe(974);
    expect(
      calculateMonthlySarsTaxCredit({ adults: 1, children: 3, monthlyIncome: 25000 }),
    ).toBe(1466);
    expect(
      calculateAnnualSarsTaxCredit({ adults: 1, children: 1, monthlyIncome: 25000 }),
    ).toBe(974 * 12);
  });

  it('maintains numeric invariants across all 96 2027 plans and all 5 scenarios', () => {
    const household = { adults: 1, children: 1, monthlyIncome: 25000 };

    for (const scenario of SCENARIO_PRESETS) {
      const config = createDefaultSimulationConfig(scenario.id, household);
      for (const plan of PLANS_2027) {
        const result = simulatePlanAnnualCost(plan, household, config);

        expect(Number.isFinite(result.annualPremiums)).toBe(true);
        expect(Number.isFinite(result.effectiveAnnualCost)).toBe(true);
        expect(result.annualPremiums).toBeGreaterThan(0);
        expect(result.sarsTaxCredit).toBeGreaterThanOrEqual(0);
        expect(result.sarsTaxCredit).toBeLessThanOrEqual(result.annualPremiums);
        expect(result.netAnnualPremiums).toBeGreaterThanOrEqual(0);
        expect(result.unusedMsa).toBeLessThanOrEqual(result.pricing.annualMsa);
        expect(result.annualCashOutflow).toBeGreaterThanOrEqual(0);
        expect(result.effectiveAnnualCost).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('models specialist tariff shortfalls and Gap Cover net savings on planned surgery', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const plan100 = getPlan2027('discovery-essential-core'); // 100%
    const plan200 = getPlan2027('discovery-classic-saver'); // 200%
    const plan300 = getPlan2027('discovery-executive'); // 300%

    const configNoGap = {
      ...createDefaultSimulationConfig('planned_procedure', household),
      specialistBillingPercent: 250 as const,
      includeGapCover: false,
    };

    const res100 = simulatePlanAnnualCost(plan100, household, configNoGap);
    const res200 = simulatePlanAnnualCost(plan200, household, configNoGap);
    const res300 = simulatePlanAnnualCost(plan300, household, configNoGap);

    expect(res100.rawSpecialistShortfall).toBe(Math.round(28000 * 1.5));
    expect(res200.rawSpecialistShortfall).toBe(Math.round(28000 * 0.5));
    expect(res300.rawSpecialistShortfall).toBe(0);
    expect(res100.warnings.length).toBeGreaterThan(0);

    const configWithGap = { ...configNoGap, includeGapCover: true, gapCoverMonthly: 450 };
    const res100Gap = simulatePlanAnnualCost(plan100, household, configWithGap);

    expect(res100Gap.netSpecialistShortfall).toBe(0);
    expect(res100Gap.netHospitalCopay).toBe(0);
    expect(res100Gap.gapCoverSaved).toBeGreaterThan(res100Gap.annualGapCoverPremium);
    expect(res100Gap.effectiveAnnualCost).toBeLessThan(res100.effectiveAnnualCost);
  });

  it('enforces PMB emergency rule: R0 non-network hospital co-pay during emergencies', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const networkPlan = getPlan2027('bonitas-boncore');
    const config = {
      ...createDefaultSimulationConfig('major_emergency', household),
      useNetworkHospital: false,
      includeGapCover: false,
    };

    const emergencyResult = simulatePlanAnnualCost(networkPlan, household, config);
    expect(emergencyResult.rawHospitalCopay).toBe(0);

    const plannedConfig = {
      ...config,
      scenarioId: 'planned_procedure' as const,
    };
    const plannedResult = simulatePlanAnnualCost(networkPlan, household, plannedConfig);
    expect(plannedResult.rawHospitalCopay).toBeGreaterThanOrEqual(10000);
  });

  it('models chronic care coverage differences and State-only chronic warnings', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const config = createDefaultSimulationConfig('chronic_care', household);

    const evolve = getPlan2027('momentum-evolve'); // 27 conditions, state_only
    const comp = getPlan2027('discovery-classic-comprehensive'); // 50+ conditions, dsp

    const evolveResult = simulatePlanAnnualCost(evolve, household, config);
    const compResult = simulatePlanAnnualCost(comp, household, config);

    expect(compResult.schemeRiskDayToDayPaid).toBeGreaterThan(
      evolveResult.schemeRiskDayToDayPaid,
    );
    expect(
      evolveResult.warnings.some((w) => w.toLowerCase().includes('state')),
    ).toBe(true);
  });

  it('tracks MSA depletion month and unused MSA rollover credit', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const saver = getPlan2027('discovery-classic-saver');

    const heavyConfig = {
      ...createDefaultSimulationConfig('healthy', household),
      gpVisitsPerYear: 18,
      dentalOpticalSpend: 10000,
    };
    const heavyResult = simulatePlanAnnualCost(saver, household, heavyConfig);
    expect(heavyResult.msaDepletionMonth).not.toBeNull();
    expect(heavyResult.msaDepletionMonth!).toBeGreaterThanOrEqual(1);
    expect(heavyResult.msaDepletionMonth!).toBeLessThanOrEqual(12);
    expect(heavyResult.unusedMsa).toBe(0);

    const lightConfig = {
      ...createDefaultSimulationConfig('healthy', household),
      gpVisitsPerYear: 1,
      dentalOpticalSpend: 0,
      creditUnusedMsa: false,
    };
    const lightNoCredit = simulatePlanAnnualCost(saver, household, lightConfig);
    const lightWithCredit = simulatePlanAnnualCost(saver, household, {
      ...lightConfig,
      creditUnusedMsa: true,
    });

    expect(lightNoCredit.msaDepletionMonth).toBeNull();
    expect(lightNoCredit.unusedMsa).toBeGreaterThan(0);
    expect(lightWithCredit.effectiveAnnualCost).toBe(
      lightNoCredit.annualCashOutflow - lightNoCredit.unusedMsa,
    );
  });

  it('generates Gap Cover opportunity and cost-reversal insights when comparing plans', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const plans = [
      getPlan2027('discovery-essential-core'), // 100%
      getPlan2027('discovery-classic-saver'), // 200%
      getPlan2027('discovery-executive'), // 300%
    ];

    const configNoGap = {
      ...createDefaultSimulationConfig('planned_procedure', household),
      specialistBillingPercent: 250 as const,
      includeGapCover: false,
    };
    const resultsNoGap = simulateComparedPlans(plans, household, configNoGap);
    const insightsNoGap = generateSimulationInsights(
      resultsNoGap,
      household,
      configNoGap,
    );

    expect(insightsNoGap.some((i) => i.actionType === 'enable_gap_cover')).toBe(true);

    const configWithGap = { ...configNoGap, includeGapCover: true, gapCoverMonthly: 450 };
    const resultsWithGap = simulateComparedPlans(plans, household, configWithGap);
    const insightsWithGap = generateSimulationInsights(
      resultsWithGap,
      household,
      configWithGap,
    );

    expect(insightsWithGap.some((i) => i.id === 'gap-cover-win')).toBe(true);
  });

  it('round-trips view=simulate in URL state cleanly', () => {
    const parsed = parseUrlQuery('?view=simulate&year=2027', ALL_KNOWN_PLAN_IDS);
    expect(parsed.activeView).toBe('simulate');

    const serialized = buildUrlQuery({
      selectedPlanIds: ['discovery-classic-saver'],
      household: { adults: 0, children: 0, monthlyIncome: 25000 },
      personaId: 'balanced',
      activeView: 'simulate',
      planYear: 2027,
    });
    expect(serialized).toContain('view=simulate');
  });
});
