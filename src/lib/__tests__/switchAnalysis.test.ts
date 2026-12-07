import { describe, expect, it } from 'vitest';
import { ALL_KNOWN_PLAN_IDS, PLANS_2027 } from '../../data/plans';
import { calculateHouseholdPricing } from '../pricing';
import { getPersonaById, scoreAllPlans } from '../scoring';
import {
  analyzePlanSwitch,
  assessWaitingPeriods,
  calculateLateJoinerPenalty,
  suggestSwitchAlternatives,
} from '../switchAnalysis';
import { buildUrlQuery, parseUrlQuery } from '../urlState';

function getPlan2027(id: string) {
  const plan = PLANS_2027.find((p) => p.id === id);
  if (!plan) throw new Error(`2027 plan not found: ${id}`);
  return plan;
}

describe('Late-Joiner Penalty (LJP) & Waiting Period Calculator', () => {
  it('calculates Regulation 13 LJP bands accurately across all age/cover tiers', () => {
    expect(
      calculateLateJoinerPenalty({
        applicantAge: 32,
        creditableYearsSince35: 0,
        coverStatus: 'gap_over_90_days',
      }),
    ).toEqual({
      uncoveredYearsAfter35: 0,
      penaltyPercent: 0,
      bandLabel: '0% (Under age 35)',
      applies: false,
    });

    expect(
      calculateLateJoinerPenalty({
        applicantAge: 40,
        creditableYearsSince35: 5,
        coverStatus: 'continuous_24m_plus',
      }).penaltyPercent,
    ).toBe(0);

    expect(
      calculateLateJoinerPenalty({
        applicantAge: 39,
        creditableYearsSince35: 1,
        coverStatus: 'continuous_24m_plus',
      }),
    ).toMatchObject({
      uncoveredYearsAfter35: 3,
      penaltyPercent: 5,
      applies: true,
    });

    expect(
      calculateLateJoinerPenalty({
        applicantAge: 45,
        creditableYearsSince35: 2,
        coverStatus: 'continuous_24m_plus',
      }),
    ).toMatchObject({
      uncoveredYearsAfter35: 8,
      penaltyPercent: 25,
      applies: true,
    });

    expect(
      calculateLateJoinerPenalty({
        applicantAge: 55,
        creditableYearsSince35: 2,
        coverStatus: 'continuous_24m_plus',
      }),
    ).toMatchObject({
      uncoveredYearsAfter35: 18,
      penaltyPercent: 50,
      applies: true,
    });

    expect(
      calculateLateJoinerPenalty({
        applicantAge: 65,
        creditableYearsSince35: 0,
        coverStatus: 'gap_over_90_days',
      }),
    ).toMatchObject({
      uncoveredYearsAfter35: 30,
      penaltyPercent: 75,
      applies: true,
    });
  });

  it('assesses statutory waiting periods for same-scheme and cross-scheme switches', () => {
    const sameScheme = assessWaitingPeriods(true, 'gap_over_90_days');
    expect(sameScheme.generalWaitingMonths).toBe(0);
    expect(sameScheme.conditionSpecificMonths).toBe(0);
    expect(sameScheme.pmbCoveredDuringWait).toBe(true);
    expect(sameScheme.severity).toBe('none');

    const continuous24 = assessWaitingPeriods(false, 'continuous_24m_plus');
    expect(continuous24.generalWaitingMonths).toBe(3);
    expect(continuous24.conditionSpecificMonths).toBe(0);
    expect(continuous24.pmbCoveredDuringWait).toBe(true);
    expect(continuous24.severity).toBe('low');

    const under24 = assessWaitingPeriods(false, 'continuous_under_24m');
    expect(under24.generalWaitingMonths).toBe(0);
    expect(under24.conditionSpecificMonths).toBe(12);
    expect(under24.pmbCoveredDuringWait).toBe(true);
    expect(under24.severity).toBe('low');

    const over90Gap = assessWaitingPeriods(false, 'gap_over_90_days');
    expect(over90Gap.generalWaitingMonths).toBe(3);
    expect(over90Gap.conditionSpecificMonths).toBe(12);
    expect(over90Gap.pmbCoveredDuringWait).toBe(false);
    expect(over90Gap.severity).toBe('high');
  });
});

describe('Switch Diff Analysis & URL State', () => {
  it('identifies savings and trade-offs when downgrading from Classic Saver to BonSave', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const classicSaver = getPlan2027('discovery-classic-saver'); // 200%, any hospital, 20% MSA
    const bonSave = getPlan2027('bonitas-bonsave'); // 100%, network hospital in 2027

    const analysis = analyzePlanSwitch(classicSaver, bonSave, household, 0);

    expect(analysis.sameScheme).toBe(false);
    expect(analysis.monthlyDiff).toBeLessThan(0);
    expect(analysis.annualDiff).toBe(analysis.monthlyDiff * 12);
    expect(
      analysis.losses.some((l) => l.category === 'Specialists'),
    ).toBe(true);
    expect(
      analysis.losses.some((l) => l.category === 'Hospital'),
    ).toBe(true);
    expect(analysis.verdictTag).toBe('save_with_tradeoffs');
  });

  it('identifies rich upgrades and State-only exit when moving from Momentum Evolve to Classic Comprehensive', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const evolve = getPlan2027('momentum-evolve');
    const comp = getPlan2027('discovery-classic-comprehensive');

    const analysis = analyzePlanSwitch(evolve, comp, household, 0);

    expect(analysis.monthlyDiff).toBeGreaterThan(0);
    expect(analysis.gains.some((g) => g.category === 'Specialists')).toBe(true);
    expect(analysis.gains.some((g) => g.category === 'Chronic')).toBe(true);
    expect(analysis.gains.some((g) => g.category === 'Safety Net')).toBe(true);
    expect(analysis.gains.some((g) => g.category === 'Day-to-Day')).toBe(true);
    expect(analysis.verdictTag).toBe('upgrade_more_cost');
  });

  it('applies LJP strictly to the risk portion (monthlyNetRiskCost), excluding MSA', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const current = getPlan2027('bestmed-beat1');
    const saver = getPlan2027('discovery-classic-saver');
    const saverPricing = calculateHouseholdPricing(saver, household);

    const analysis = analyzePlanSwitch(current, saver, household, 25);

    expect(saverPricing.monthlyMsa).toBeGreaterThan(0);
    expect(saverPricing.monthlyNetRiskCost).toBeLessThan(
      saverPricing.monthlyTotal,
    );
    expect(analysis.estimatedMonthlyLjpRand).toBe(
      Math.round(saverPricing.monthlyNetRiskCost * 0.25),
    );
  });

  it('suggests valid switch alternatives excluding the current plan', () => {
    const household = { adults: 1, children: 1, monthlyIncome: 25000 };
    const scored = scoreAllPlans(
      PLANS_2027,
      household,
      getPersonaById('balanced').weights,
    );
    const current = getPlan2027('discovery-classic-saver');

    const suggestions = suggestSwitchAlternatives(current, PLANS_2027, scored, 3);
    expect(suggestions).toHaveLength(3);
    expect(suggestions.every((p) => p.id !== current.id)).toBe(true);
  });

  it('round-trips current=<planId> in URL state and ignores invalid IDs', () => {
    const parsedValid = parseUrlQuery(
      '?current=bonitas-bonsave&view=compare',
      ALL_KNOWN_PLAN_IDS,
    );
    expect(parsedValid.currentPlanId).toBe('bonitas-bonsave');

    const parsedInvalid = parseUrlQuery(
      '?current=non-existent-plan',
      ALL_KNOWN_PLAN_IDS,
    );
    expect(parsedInvalid.currentPlanId).toBeUndefined();

    const serialized = buildUrlQuery({
      selectedPlanIds: ['discovery-classic-saver'],
      household: { adults: 0, children: 0, monthlyIncome: 25000 },
      personaId: 'balanced',
      activeView: 'compare',
      planYear: 2027,
      currentPlanId: 'bonitas-bonsave',
    });
    expect(serialized).toContain('current=bonitas-bonsave');
  });
});
