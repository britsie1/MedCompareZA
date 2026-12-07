import { describe, expect, it } from 'vitest';
import {
  ALL_KNOWN_PLAN_IDS,
  COMPARISON_PRESETS,
  DEFAULT_COMPARE_IDS,
  NEW_2027_PLAN_META,
  PLANS_2026,
  PLANS_2027,
  PLANS_BY_YEAR,
  RETIRED_PLAN_META,
  getComparisonPresets,
} from '../../data/plans';
import { calculateHouseholdPricing, calculateYoYChange, formatRand, formatYoYPercent } from '../pricing';
import {
  PERSONAS,
  generateComparisonVerdict,
  getPersonaById,
  scoreAllPlans,
} from '../scoring';
import {
  COMPARISON_ROWS,
  evaluateRow,
  getComparisonRows,
  getEssentialRowIds,
} from '../comparisonRows';
import { buildUrlQuery, parseUrlQuery } from '../urlState';
import type { PlanYear } from '../../types/medicalAid';

function getPlan(id: string, year: PlanYear = 2026) {
  const plan = PLANS_BY_YEAR[year].find((p) => p.id === id);
  if (!plan) throw new Error(`Plan not found for ${year}: ${id}`);
  return plan;
}

describe('Dataset integrity (2026)', () => {
  it('contains all 94 plans across 6 schemes with unique IDs and expected per-scheme counts', () => {
    expect(PLANS_2026.length).toBe(94);
    const ids = new Set(PLANS_2026.map((p) => p.id));
    expect(ids.size).toBe(94);

    const countsByScheme = PLANS_2026.reduce<Record<string, number>>((acc, plan) => {
      acc[plan.schemeId] = (acc[plan.schemeId] ?? 0) + 1;
      return acc;
    }, {});

    expect(countsByScheme).toEqual({
      discovery: 25,
      bonitas: 16,
      momentum: 13,
      bestmed: 14,
      medihelp: 11,
      fedhealth: 15,
    });
  });

  it('validates structure, presets, and pricing invariants across all 94 plans', () => {
    const validIds = new Set(PLANS_2026.map((p) => p.id));

    for (const id of DEFAULT_COMPARE_IDS) {
      expect(validIds.has(id)).toBe(true);
    }
    for (const preset of COMPARISON_PRESETS) {
      expect(preset.planIds.length).toBeGreaterThan(0);
      for (const id of preset.planIds) {
        expect(validIds.has(id)).toBe(true);
      }
    }

    for (const plan of PLANS_2026) {
      expect(plan.highlights.length).toBeGreaterThan(0);
      expect(plan.watchOuts.length).toBeGreaterThan(0);

      if (plan.incomeBands) {
        expect(plan.incomeBands.length).toBeGreaterThan(0);
        for (let i = 1; i < plan.incomeBands.length; i++) {
          expect(plan.incomeBands[i]!.minIncome).toBeGreaterThan(
            plan.incomeBands[i - 1]!.minIncome,
          );
        }
        expect(plan.incomeBands[plan.incomeBands.length - 1]!.maxIncome).toBeNull();
      } else {
        expect(plan.rates).toBeDefined();
        expect(plan.rates!.principal).toBeGreaterThan(0);
        expect(plan.rates!.adult).toBeGreaterThan(0);
        expect(plan.rates!.child).toBeGreaterThan(0);
      }

      for (const income of [5000, 15000, 40000]) {
        const pricing = calculateHouseholdPricing(plan, {
          adults: 1,
          children: 2,
          monthlyIncome: income,
        });
        expect(pricing.monthlyTotal).toBeGreaterThan(0);
        expect(pricing.monthlyMsa).toBeLessThanOrEqual(pricing.monthlyTotal);
      }
    }
  });

  it('has 21 comparison rows across 5 categories', () => {
    expect(COMPARISON_ROWS.length).toBe(21);
  });
});

describe('Household pricing & income-banded calculation', () => {
  it('formats South African Rand values cleanly', () => {
    expect(formatRand(4850)).toBe('R4,850');
    expect(formatRand(0)).toBe('R0');
  });

  it('calculates income bands across all 5 income-banded plans accurately', () => {
    const lowHousehold = { adults: 1, children: 2, monthlyIncome: 8000 };
    const highHousehold = { adults: 1, children: 2, monthlyIncome: 30000 };

    // Discovery KeyCare Plus
    const keycarePlus = getPlan('discovery-keycare-plus');
    const kpLow = calculateHouseholdPricing(keycarePlus, lowHousehold);
    expect(kpLow.monthlyTotal).toBe(1961 + 1961 + 2 * 713);
    expect(kpLow.activeIncomeBandLabel).toBe('R0 – R10,250');

    const kpHigh = calculateHouseholdPricing(keycarePlus, highHousehold);
    expect(kpHigh.monthlyTotal).toBe(3980 + 3980 + 2 * 1064);
    expect(kpHigh.activeIncomeBandLabel).toBe('R16,601+');

    // Bonitas BonCap
    const boncap = getPlan('bonitas-boncap');
    const bcMid = calculateHouseholdPricing(boncap, {
      adults: 0,
      children: 1,
      monthlyIncome: 15000,
    });
    expect(bcMid.monthlyTotal).toBe(2111 + 971);

    // Momentum Ingwe
    const ingwe = getPlan('momentum-ingwe');
    const ingweZero = calculateHouseholdPricing(ingwe, {
      adults: 0,
      children: 0,
      monthlyIncome: 0,
    });
    expect(ingweZero.monthlyTotal).toBe(645);

    // Bestmed Rhythm 1
    const rhythm1 = getPlan('bestmed-rhythm1');
    const rhythmTop = calculateHouseholdPricing(rhythm1, {
      adults: 0,
      children: 1,
      monthlyIncome: 20000,
    });
    expect(rhythmTop.monthlyTotal).toBe(3615 + 1873);

    // Fedhealth myFED (minIncome starts at 1, income=0 should still resolve to lowest band)
    const myfed = getPlan('fedhealth-myfed');
    const myfedZero = calculateHouseholdPricing(myfed, {
      adults: 0,
      children: 0,
      monthlyIncome: 0,
    });
    expect(myfedZero.monthlyTotal).toBe(1719);

    // Newly added income-banded plans
    const keycareStart = getPlan('discovery-keycare-start');
    expect(
      calculateHouseholdPricing(keycareStart, {
        adults: 1,
        children: 1,
        monthlyIncome: 18000,
      }).monthlyTotal,
    ).toBe(3306 + 3306 + 992);

    const keycareStartReg = getPlan('discovery-keycare-start-regional');
    expect(
      calculateHouseholdPricing(keycareStartReg, {
        adults: 0,
        children: 1,
        monthlyIncome: 10000,
      }).monthlyTotal,
    ).toBe(1278 + 769);

    const rhythm2 = getPlan('bestmed-rhythm2');
    expect(
      calculateHouseholdPricing(rhythm2, {
        adults: 1,
        children: 4,
        monthlyIncome: 7000,
      }).monthlyTotal,
    ).toBe(3300 + 3000 + 3 * 1759);

    const medMove = getPlan('medihelp-medmove');
    expect(
      calculateHouseholdPricing(medMove, {
        adults: 0,
        children: 0,
        monthlyIncome: 800,
      }).monthlyTotal,
    ).toBe(804);
    expect(
      calculateHouseholdPricing(medMove, {
        adults: 0,
        children: 3,
        monthlyIncome: 5000,
      }).monthlyTotal,
    ).toBe(1734 + 3 * 1734);

    const ingweConnect = getPlan('momentum-ingwe-connect');
    expect(
      calculateHouseholdPricing(ingweConnect, {
        adults: 1,
        children: 1,
        monthlyIncome: 10000,
      }).monthlyTotal,
    ).toBe(1635 + 1635 + 408);
  });

  it('includes Discovery Delta, Coastal, Smart Saver, Priority, and Executive plans with accurate 2026 pricing', () => {
    const single = { adults: 0, children: 0, monthlyIncome: 25000 };
    const coupleAndChild = { adults: 1, children: 1, monthlyIncome: 25000 };

    expect(
      calculateHouseholdPricing(getPlan('discovery-classic-delta-saver'), coupleAndChild)
        .monthlyTotal,
    ).toBe(3875 + 3062 + 1556);
    expect(
      calculateHouseholdPricing(getPlan('discovery-essential-delta-saver'), single)
        .monthlyTotal,
    ).toBe(3099);
    expect(
      calculateHouseholdPricing(getPlan('discovery-classic-delta-core'), single)
        .monthlyTotal,
    ).toBe(3126);
    expect(
      calculateHouseholdPricing(getPlan('discovery-essential-delta-core'), single)
        .monthlyTotal,
    ).toBe(2681);
    expect(
      calculateHouseholdPricing(getPlan('discovery-coastal-saver'), single).monthlyTotal,
    ).toBe(4098);
    expect(
      calculateHouseholdPricing(getPlan('discovery-coastal-core'), single).monthlyTotal,
    ).toBe(3250);
    expect(
      calculateHouseholdPricing(getPlan('discovery-classic-smart-saver'), single).annualMsa,
    ).toBe(3036);
    expect(
      calculateHouseholdPricing(getPlan('discovery-essential-smart-saver'), single)
        .annualMsa,
    ).toBe(2484);
    expect(
      calculateHouseholdPricing(getPlan('discovery-classic-priority'), single).monthlyTotal,
    ).toBe(6198);
    expect(
      calculateHouseholdPricing(getPlan('discovery-essential-priority'), single)
        .monthlyTotal,
    ).toBe(5327);
    expect(
      calculateHouseholdPricing(getPlan('discovery-executive'), coupleAndChild)
        .monthlyTotal,
    ).toBe(12338 + 12338 + 2358);
  });

  it('reflects audited fixes for Bonitas, Fedhealth, and Momentum provider tiers', () => {
    const single = { adults: 0, children: 0, monthlyIncome: 25000 };

    const bonfit = getPlan('bonitas-bonfit');
    expect(bonfit.tier).toBe('savings');
    expect(calculateHouseholdPricing(bonfit, single).annualMsa).toBe(4848);

    const bonitasStandard = getPlan('bonitas-standard');
    expect(bonitasStandard.hospitalAccess).toBe('any');

    const bonComp = getPlan('bonitas-boncomprehensive');
    expect(bonComp.specialistRatePercent).toBe(150);

    const savvy = getPlan('fedhealth-flexifed-savvy');
    expect(calculateHouseholdPricing(savvy, single).monthlyTotal).toBe(1155);

    expect(getPlan('momentum-custom').chronicChannel).toBe('state_only');
    expect(getPlan('momentum-custom-associated').chronicChannel).toBe('dsp');
    expect(getPlan('momentum-custom-any').chronicChannel).toBe('any');
    expect(getPlan('momentum-incentive-associated').chronicChannel).toBe('dsp');
    expect(getPlan('momentum-extender-any').hospitalAccess).toBe('any');
  });

  it('enforces scheme-specific child billing caps', () => {
    const fourChildrenHousehold = { adults: 1, children: 4, monthlyIncome: 25000 };

    // Medihelp MedSaver bills max 2 children
    const medSaver = getPlan('medihelp-medsaver');
    const medSaverPricing = calculateHouseholdPricing(medSaver, fourChildrenHousehold);
    expect(medSaverPricing.billableChildren).toBe(2);
    expect(medSaverPricing.freeChildrenCount).toBe(2);
    expect(medSaverPricing.monthlyTotal).toBe(4260 + 3504 + 2 * 1302);
    expect(medSaverPricing.monthlyMsa).toBe(1062 + 876 + 2 * 324);

    // Discovery Classic Saver bills max 3 children
    const classicSaver = getPlan('discovery-classic-saver');
    const classicPricing = calculateHouseholdPricing(classicSaver, fourChildrenHousehold);
    expect(classicPricing.billableChildren).toBe(3);
    expect(classicPricing.freeChildrenCount).toBe(1);
    expect(classicPricing.monthlyTotal).toBe(4850 + 3825 + 3 * 1943);

    // Momentum Ingwe bills all 4 children (no cap)
    const ingwe = getPlan('momentum-ingwe');
    const ingwePricing = calculateHouseholdPricing(ingwe, fourChildrenHousehold);
    expect(ingwePricing.billableChildren).toBe(4);
    expect(ingwePricing.freeChildrenCount).toBe(0);
    expect(ingwePricing.monthlyTotal).toBe(4546 + 4546 + 4 * 1318);
  });
});

describe('Persona scoring & verdicts', () => {
  it('applies State-only chronic penalty to Momentum Evolve', () => {
    const chronicPersona = getPersonaById('chronic_care');
    const scored = scoreAllPlans(
      PLANS_2026,
      { adults: 0, children: 0, monthlyIncome: 25000 },
      chronicPersona.weights,
    );

    const evolveChronic = scored['momentum-evolve']!.score.subScores.chronicOncology;
    const classicCompChronic =
      scored['discovery-classic-comprehensive']!.score.subScores.chronicOncology;
    const summitChronic = scored['momentum-summit']!.score.subScores.chronicOncology;

    expect(evolveChronic).toBeLessThan(35);
    expect(classicCompChronic).toBeGreaterThan(85);
    expect(summitChronic).toBeGreaterThan(95);
  });

  it('shifts rankings meaningfully across personas', () => {
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const youngScored = scoreAllPlans(
      PLANS_2026,
      household,
      getPersonaById('young_healthy').weights,
    );
    const chronicScored = scoreAllPlans(
      PLANS_2026,
      household,
      getPersonaById('chronic_care').weights,
    );

    const youngTop = [...PLANS_2026].sort(
      (a, b) => youngScored[b.id]!.score.overall - youngScored[a.id]!.score.overall,
    )[0]!;
    const chronicTop = [...PLANS_2026].sort(
      (a, b) =>
        chronicScored[b.id]!.score.overall - chronicScored[a.id]!.score.overall,
    )[0]!;

    expect(youngTop.id).not.toBe(chronicTop.id);
    expect(youngScored[youngTop.id]!.pricing.monthlyTotal).toBeLessThan(
      chronicScored[chronicTop.id]!.pricing.monthlyTotal,
    );
    expect(chronicTop.chronicConditionsCount).toBeGreaterThanOrEqual(45);
  });

  it('generates a complete verdict with category winners', () => {
    const persona = PERSONAS[0]!;
    const household = { adults: 1, children: 1, monthlyIncome: 25000 };
    const scored = scoreAllPlans(PLANS_2026, household, persona.weights);
    const compared = [
      getPlan('discovery-classic-saver'),
      getPlan('bonitas-bonsave'),
      getPlan('bestmed-beat3'),
      getPlan('medihelp-medsaver'),
    ];

    const verdict = generateComparisonVerdict(compared, scored, persona, household);
    expect(verdict).not.toBeNull();
    expect(verdict!.categoryWinners).toHaveLength(4);
    expect(verdict!.headline).toContain(verdict!.topPlan.name);
    expect(verdict!.summary.length).toBeGreaterThan(30);
    expect(verdict!.categoryWinners[0]!.plan.id).toBe('bonitas-bonsave');
    expect(verdict!.categoryWinners[1]!.plan.id).toBe('discovery-classic-saver');
    expect(verdict!.categoryWinners[3]!.plan.id).toBe('bestmed-beat3');
  });
});

describe('Comparison row evaluation & URL state', () => {
  it('computes row differences and avoids false winners on ties', () => {
    const persona = getPersonaById('balanced');
    const household = { adults: 0, children: 0, monthlyIncome: 25000 };
    const scored = scoreAllPlans(PLANS_2026, household, persona.weights);

    const comparedHospital = [
      getPlan('bestmed-beat1'),
      getPlan('momentum-custom'),
    ];

    const specialistRow = COMPARISON_ROWS.find((r) => r.id === 'specialist-rate')!;
    const evaluatedTie = evaluateRow(specialistRow, comparedHospital, scored);
    expect(evaluatedTie.isDifferent).toBe(false);
    expect(evaluatedTie.winnerIds).toEqual([]);

    const comparedDiff = [
      getPlan('discovery-classic-saver'),
      getPlan('bonitas-bonsave'),
    ];
    const evaluatedDiff = evaluateRow(specialistRow, comparedDiff, scored);
    expect(evaluatedDiff.isDifferent).toBe(true);
    expect(evaluatedDiff.winnerIds).toEqual(['discovery-classic-saver']);
  });

  it('parses and serializes URL state safely, ignoring invalid IDs and duplicates', () => {
    const validIds = new Set(PLANS_2026.map((p) => p.id));
    const parsed = parseUrlQuery(
      '?plans=discovery-classic-saver,invalid-plan,discovery-classic-saver,bestmed-beat3&adults=2&children=3&income=14500&persona=family_kids&view=browse&year=2026',
      validIds,
    );

    expect(parsed.selectedPlanIds).toEqual([
      'discovery-classic-saver',
      'bestmed-beat3',
    ]);
    expect(parsed.household).toEqual({
      adults: 2,
      children: 3,
      monthlyIncome: 14500,
    });
    expect(parsed.personaId).toBe('family_kids');
    expect(parsed.activeView).toBe('browse');
    expect(parsed.planYear).toBe(2026);

    const serialized = buildUrlQuery({
      selectedPlanIds: parsed.selectedPlanIds!,
      household: parsed.household!,
      personaId: parsed.personaId!,
      activeView: parsed.activeView!,
      planYear: parsed.planYear!,
    });
    expect(serialized).toContain('plans=discovery-classic-saver%2Cbestmed-beat3');
    expect(serialized).toContain('adults=2');
    expect(serialized).toContain('children=3');
    expect(serialized).toContain('income=14500');
    expect(serialized).toContain('year=2026');
  });

  it('returns core 7 rows plus contextual essentials in canonical order', () => {
    const standardPlans = [
      getPlan('discovery-classic-saver'),
      getPlan('bonitas-bonsave'),
    ];

    const balancedIds = getEssentialRowIds(
      'balanced',
      { adults: 0, children: 0, monthlyIncome: 25000 },
      standardPlans,
    );
    expect(balancedIds).toEqual([
      'monthly-contribution',
      'annual-msa',
      'hospital-network',
      'specialist-rate',
      'planned-copay',
      'day-to-day-model',
      'chronic-conditions',
    ]);

    const maternityIds = getEssentialRowIds(
      'maternity',
      { adults: 1, children: 0, monthlyIncome: 25000 },
      standardPlans,
    );
    expect(maternityIds).toContain('maternity-risk');
    expect(maternityIds).toContain('maternity-private-ward');

    const twoKidsIds = getEssentialRowIds(
      'balanced',
      { adults: 1, children: 2, monthlyIncome: 25000 },
      standardPlans,
    );
    expect(twoKidsIds).toContain('child-cap-age');
    expect(twoKidsIds).toContain('pediatric-care');

    const stateChronicIds = getEssentialRowIds(
      'balanced',
      { adults: 0, children: 0, monthlyIncome: 25000 },
      [getPlan('momentum-evolve'), getPlan('bestmed-beat1')],
    );
    expect(stateChronicIds).toContain('chronic-channel');
    expect(stateChronicIds).toContain('oncology-cover');

    const seniorIncomeIds = getEssentialRowIds(
      'senior_comprehensive',
      { adults: 0, children: 0, monthlyIncome: 25000 },
      [getPlan('discovery-keycare-plus'), getPlan('bestmed-beat3')],
    );
    expect(seniorIncomeIds).toContain('atb-safety-net');
    expect(seniorIncomeIds).toContain('oncology-cover');
    expect(seniorIncomeIds).toContain('income-banded');

    // Verify canonical ordering matches COMPARISON_ROWS and has no duplicates
    const indexMap = new Map(COMPARISON_ROWS.map((r, i) => [r.id, i]));
    expect(new Set(seniorIncomeIds).size).toBe(seniorIncomeIds.length);
    for (let i = 1; i < seniorIncomeIds.length; i++) {
      expect(indexMap.get(seniorIncomeIds[i]!)!).toBeGreaterThan(
        indexMap.get(seniorIncomeIds[i - 1]!)!,
      );
    }
  });
});

describe('2027 dataset integrity, lineup changes & pricing', () => {
  it('contains 96 active 2027 plans across 6 schemes with unique IDs and 1 Jan 2027 effective dates', () => {
    expect(PLANS_2027.length).toBe(96);
    const ids2027 = new Set(PLANS_2027.map((p) => p.id));
    expect(ids2027.size).toBe(96);
    expect(ALL_KNOWN_PLAN_IDS.size).toBe(97);

    const countsByScheme = PLANS_2027.reduce<Record<string, number>>((acc, plan) => {
      acc[plan.schemeId] = (acc[plan.schemeId] ?? 0) + 1;
      return acc;
    }, {});

    expect(countsByScheme).toEqual({
      discovery: 26,
      bonitas: 15,
      momentum: 13,
      bestmed: 14,
      medihelp: 11,
      fedhealth: 17,
    });

    expect(Object.keys(RETIRED_PLAN_META)).toEqual(['bonitas-standard-select']);
    expect(Object.keys(NEW_2027_PLAN_META).sort()).toEqual([
      'discovery-active-core',
      'fedhealth-surefed-essential',
      'fedhealth-surefed-plus',
    ]);

    for (const preset of getComparisonPresets(2027)) {
      expect(preset.planIds.length).toBeGreaterThan(0);
      for (const id of preset.planIds) {
        expect(ids2027.has(id)).toBe(true);
      }
    }

    for (const plan of PLANS_2027) {
      expect(plan.year).toBe(2027);
      expect(plan.effectiveDate).toBe('1 Jan 2027');
      expect(plan.highlights.length).toBeGreaterThan(0);
      expect(plan.watchOuts.length).toBeGreaterThan(0);

      for (const income of [5000, 15000, 40000]) {
        const pricing = calculateHouseholdPricing(plan, {
          adults: 1,
          children: 2,
          monthlyIncome: income,
        });
        expect(pricing.monthlyTotal).toBeGreaterThan(0);
        expect(pricing.monthlyMsa).toBeLessThanOrEqual(pricing.monthlyTotal);
      }

      // Medihelp billing convention: all rates and monthly MSAs are multiples of R6
      if (plan.schemeId === 'medihelp') {
        if (plan.rates) {
          expect(plan.rates.principal % 6).toBe(0);
          expect(plan.rates.adult % 6).toBe(0);
          expect(plan.rates.child % 6).toBe(0);
        }
        if (plan.incomeBands) {
          for (const b of plan.incomeBands) {
            expect(b.principal % 6).toBe(0);
            expect(b.adult % 6).toBe(0);
            expect(b.child % 6).toBe(0);
          }
        }
        if (plan.msaMonthly) {
          expect(plan.msaMonthly.principal % 6).toBe(0);
          expect(plan.msaMonthly.adult % 6).toBe(0);
          expect(plan.msaMonthly.child % 6).toBe(0);
        }
      }
    }
  });

  it('verifies 2027 rates, income bands, MSA updates & lineup changes across all 6 schemes', () => {
    const single = { adults: 0, children: 0, monthlyIncome: 25000 };
    const coupleAndChild = { adults: 1, children: 1, monthlyIncome: 25000 };

    // Discovery 2027 + new Active Core
    const activeCore = getPlan('discovery-active-core', 2027);
    expect(activeCore.isNewInYear).toBe(true);
    expect(calculateHouseholdPricing(activeCore, coupleAndChild).monthlyTotal).toBe(
      1700 + 1550 + 500,
    );
    expect(calculateHouseholdPricing(getPlan('discovery-classic-saver', 2027), single).monthlyTotal).toBe(5235);
    expect(calculateHouseholdPricing(getPlan('discovery-classic-saver', 2027), single).annualMsa).toBe(12564);
    expect(calculateHouseholdPricing(getPlan('discovery-classic-smart-saver', 2027), single).annualMsa).toBe(3036);
    expect(getPlan('discovery-classic-smart-saver', 2027).msaPercentage).toBe(7);
    expect(getPlan('discovery-active-smart', 2027).oncologyTier).toBe('pmb_only');
    expect(
      calculateHouseholdPricing(getPlan('discovery-keycare-plus', 2027), {
        adults: 0,
        children: 0,
        monthlyIncome: 10500,
      }).monthlyTotal,
    ).toBe(2136);

    // Bonitas 2027 (BonPrime 18% MSA, BonSave/Standard/BonClassic network, Standard Select retired)
    expect(PLANS_2027.some((p) => p.id === 'bonitas-standard-select')).toBe(false);
    expect(getPlan('bonitas-standard-select', 2026).discontinuedAfterYear).toBe(2026);
    expect(getPlan('bonitas-standard', 2027).hospitalAccess).toBe('network');
    expect(getPlan('bonitas-standard', 2027).chronicConditionsCount).toBe(34);
    expect(getPlan('bonitas-bonsave', 2027).hospitalAccess).toBe('network');
    expect(getPlan('bonitas-bonclassic', 2027).hospitalAccess).toBe('network');
    expect(getPlan('bonitas-bonfit', 2027).name).toBe('BonFit');
    const bonPrime2027 = getPlan('bonitas-bonprime', 2027);
    expect(bonPrime2027.msaPercentage).toBe(18);
    expect(calculateHouseholdPricing(bonPrime2027, single).annualMsa).toBe(7668);
    expect(
      calculateHouseholdPricing(getPlan('bonitas-boncap', 2027), {
        adults: 0,
        children: 0,
        monthlyIncome: 12200,
      }).monthlyTotal,
    ).toBe(1929);

    // Momentum 2027
    expect(
      calculateHouseholdPricing(getPlan('momentum-ingwe-connect', 2027), {
        adults: 0,
        children: 1,
        monthlyIncome: 1000,
      }).monthlyTotal,
    ).toBe(1158 + 323);
    expect(calculateHouseholdPricing(getPlan('momentum-evolve', 2027), single).monthlyTotal).toBe(2176);
    expect(calculateHouseholdPricing(getPlan('momentum-summit', 2027), single).monthlyTotal).toBe(17870);

    // Bestmed 2027 (Rhythm 2 consolidated to 2 bands)
    const rhythm2 = getPlan('bestmed-rhythm2', 2027);
    expect(rhythm2.incomeBands).toHaveLength(2);
    expect(
      calculateHouseholdPricing(rhythm2, { adults: 0, children: 1, monthlyIncome: 6000 })
        .monthlyTotal,
    ).toBe(3762 + 1882);
    expect(
      calculateHouseholdPricing(getPlan('bestmed-beat1', 2027), {
        adults: 0,
        children: 1,
        monthlyIncome: 25000,
      }).monthlyTotal,
    ).toBe(2712 + 1109);
    expect(calculateHouseholdPricing(getPlan('bestmed-pace4', 2027), single).monthlyTotal).toBe(13641);

    // Medihelp 2027
    expect(
      calculateHouseholdPricing(getPlan('medihelp-medmove', 2027), {
        adults: 0,
        children: 0,
        monthlyIncome: 850,
      }).monthlyTotal,
    ).toBe(864);
    expect(calculateHouseholdPricing(getPlan('medihelp-medsaver', 2027), single).annualMsa).toBe(13824);
    expect(calculateHouseholdPricing(getPlan('medihelp-medplus', 2027), single).monthlyTotal).toBe(16800);

    // Fedhealth 2027 + sureFED Essential & sureFED Plus
    expect(
      calculateHouseholdPricing(getPlan('fedhealth-surefed-essential', 2027), single).monthlyTotal,
    ).toBe(1940);
    expect(
      calculateHouseholdPricing(getPlan('fedhealth-surefed-plus', 2027), coupleAndChild).monthlyTotal,
    ).toBe(3565 + 3115 + 999);
    expect(
      calculateHouseholdPricing(getPlan('fedhealth-myfed', 2027), {
        adults: 0,
        children: 0,
        monthlyIncome: 11200,
      }).monthlyTotal,
    ).toBe(1857);
    expect(calculateHouseholdPricing(getPlan('fedhealth-flexifed-3', 2027), single).annualMsa).toBe(10824);
  });

  it('computes household-aware YoY changes and exposes 22 comparison rows in 2027', () => {
    const single = { adults: 0, children: 0, monthlyIncome: 25000 };
    const scored2027 = scoreAllPlans(
      PLANS_2027,
      single,
      getPersonaById('balanced').weights,
      PLANS_2026,
      2026,
    );

    // Discovery Classic Saver: 4850 -> 5235 (+385, +7.9%)
    const classicSaverEntry = scored2027['discovery-classic-saver']!;
    expect(classicSaverEntry.yoy).toEqual({
      previousYear: 2026,
      previousMonthlyTotal: 4850,
      monthlyDiff: 385,
      percentChange: 7.9,
    });
    expect(formatYoYPercent(classicSaverEntry.yoy!.percentChange)).toBe('+7.9%');

    // Newly launched 2027 plan has yoy === null
    expect(scored2027['discovery-active-core']!.yoy).toBeNull();
    expect(scored2027['fedhealth-surefed-essential']!.yoy).toBeNull();

    // BonCap at R12,200 income shifted from Band 2 (R2,111) in 2026 to Band 1 (R1,929) in 2027!
    const boncap2027 = getPlan('bonitas-boncap', 2027);
    const boncap2026 = getPlan('bonitas-boncap', 2026);
    const boncapIncome = { adults: 0, children: 0, monthlyIncome: 12200 };
    const boncapYoy = calculateYoYChange(
      calculateHouseholdPricing(boncap2027, boncapIncome),
      boncap2026,
      boncapIncome,
      2026,
    );
    expect(boncapYoy.monthlyDiff).toBe(1929 - 2111);
    expect(boncapYoy.percentChange).toBe(-8.6);

    // Comparison rows: 21 in 2026, 22 in 2027 (with yoy-increase)
    expect(getComparisonRows(2026)).toHaveLength(21);
    const rows2027 = getComparisonRows(2027);
    expect(rows2027).toHaveLength(22);
    expect(rows2027[1]!.id).toBe('yoy-increase');

    // URL state round-trips year and defaults to 2027 when omitted
    const parsedDefault = parseUrlQuery('?adults=1', ALL_KNOWN_PLAN_IDS);
    expect(parsedDefault.planYear).toBeUndefined();
    const parsed2027 = parseUrlQuery('?year=2027', ALL_KNOWN_PLAN_IDS);
    expect(parsed2027.planYear).toBe(2027);
  });
});
