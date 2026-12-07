import type {
  ComparisonPreset,
  MedicalAidPlan,
  PlanYear,
  Scheme2027Overlay,
} from '../types/medicalAid';
import { DISCOVERY_PLANS } from './plans/discovery';
import { getPlanBrochureUrl } from './brochures';
import { BONITAS_PLANS } from './plans/bonitas';
import { MOMENTUM_PLANS } from './plans/momentum';
import { BESTMED_PLANS } from './plans/bestmed';
import { MEDIHELP_PLANS } from './plans/medihelp';
import { FEDHEALTH_PLANS } from './plans/fedhealth';
import { DISCOVERY_2027 } from './plans2027/discovery';
import { BONITAS_2027 } from './plans2027/bonitas';
import { MOMENTUM_2027 } from './plans2027/momentum';
import { BESTMED_2027 } from './plans2027/bestmed';
import { MEDIHELP_2027 } from './plans2027/medihelp';
import { FEDHEALTH_2027 } from './plans2027/fedhealth';

function buildSchemeYears(
  basePlans: MedicalAidPlan[],
  overlay: Scheme2027Overlay,
): { plans2026: MedicalAidPlan[]; plans2027: MedicalAidPlan[] } {
  const retired = overlay.retired ?? {};
  const plans2026: MedicalAidPlan[] = basePlans.map((plan) => {
    const brochureUrl = getPlanBrochureUrl(plan.id, 2026);
    const retiredInfo = retired[plan.id];
    if (!retiredInfo) {
      return { ...plan, year: 2026, brochureUrl };
    }
    return {
      ...plan,
      year: 2026,
      brochureUrl,
      discontinuedAfterYear: 2026,
      discontinuedNote: retiredInfo.note,
      replacedByPlanId: retiredInfo.replacementId,
    };
  });

  const plans2027: MedicalAidPlan[] = [];
  const pendingNew = [...(overlay.newPlans ?? [])];

  for (const plan of basePlans) {
    if (retired[plan.id]) continue;

    // Insert new 2027 plans before the first existing plan of the same tier
    for (let i = pendingNew.length - 1; i >= 0; i--) {
      if (pendingNew[i]!.tier === plan.tier) {
        const [newPlan] = pendingNew.splice(i, 1);
        plans2027.push({
          ...newPlan!,
          year: 2027,
          isNewInYear: true,
          brochureUrl: getPlanBrochureUrl(newPlan!.id, 2027),
        });
      }
    }

    const override = overlay.overrides[plan.id];
    if (!override) {
      throw new Error(`Missing 2027 override for active plan: ${plan.id}`);
    }
    plans2027.push({
      ...plan,
      ...override,
      year: 2027,
      brochureUrl: getPlanBrochureUrl(plan.id, 2027),
    });
  }

  for (const remaining of pendingNew) {
    plans2027.push({
      ...remaining,
      year: 2027,
      isNewInYear: true,
      brochureUrl: getPlanBrochureUrl(remaining.id, 2027),
    });
  }

  return { plans2026, plans2027 };
}

const discoveryYears = buildSchemeYears(DISCOVERY_PLANS, DISCOVERY_2027);
const bonitasYears = buildSchemeYears(BONITAS_PLANS, BONITAS_2027);
const momentumYears = buildSchemeYears(MOMENTUM_PLANS, MOMENTUM_2027);
const bestmedYears = buildSchemeYears(BESTMED_PLANS, BESTMED_2027);
const medihelpYears = buildSchemeYears(MEDIHELP_PLANS, MEDIHELP_2027);
const fedhealthYears = buildSchemeYears(FEDHEALTH_PLANS, FEDHEALTH_2027);

export const PLANS_2026: MedicalAidPlan[] = [
  ...discoveryYears.plans2026,
  ...bonitasYears.plans2026,
  ...momentumYears.plans2026,
  ...bestmedYears.plans2026,
  ...medihelpYears.plans2026,
  ...fedhealthYears.plans2026,
];

export const PLANS_2027: MedicalAidPlan[] = [
  ...discoveryYears.plans2027,
  ...bonitasYears.plans2027,
  ...momentumYears.plans2027,
  ...bestmedYears.plans2027,
  ...medihelpYears.plans2027,
  ...fedhealthYears.plans2027,
];

export const PLANS_BY_YEAR: Record<PlanYear, MedicalAidPlan[]> = {
  2026: PLANS_2026,
  2027: PLANS_2027,
};

export function getPlansForYear(year: PlanYear): MedicalAidPlan[] {
  return PLANS_BY_YEAR[year];
}

export const ALL_KNOWN_PLAN_IDS: Set<string> = new Set([
  ...PLANS_2026.map((p) => p.id),
  ...PLANS_2027.map((p) => p.id),
]);

export const RETIRED_PLAN_META: Record<
  string,
  { name: string; schemeName: string; note: string; replacementId?: string }
> = Object.fromEntries(
  PLANS_2026.filter((p) => p.discontinuedAfterYear === 2026).map((p) => [
    p.id,
    {
      name: p.name,
      schemeName: p.schemeName,
      note: p.discontinuedNote ?? 'Discontinued after 2026',
      replacementId: p.replacedByPlanId,
    },
  ]),
);

export const NEW_2027_PLAN_META: Record<
  string,
  { name: string; schemeName: string }
> = Object.fromEntries(
  PLANS_2027.filter((p) => p.isNewInYear).map((p) => [
    p.id,
    { name: p.name, schemeName: p.schemeName },
  ]),
);

// Default export for current default benefit year (2027)
export const MEDICAL_AID_PLANS: MedicalAidPlan[] = PLANS_2027;

export const DEFAULT_COMPARE_IDS: string[] = [
  'discovery-classic-saver',
  'bonitas-bonsave',
  'bestmed-beat3',
  'medihelp-medsaver',
];

export const COMPARISON_PRESETS: ComparisonPreset[] = [
  {
    id: 'popular-savings',
    label: 'Popular Savings (4)',
    description: 'Discovery Classic Saver vs BonSave vs Bestmed Beat 3 vs Medihelp MedSaver',
    planIds: [
      'discovery-classic-saver',
      'bonitas-bonsave',
      'bestmed-beat3',
      'medihelp-medsaver',
    ],
  },
  {
    id: 'top-hospital',
    label: 'Top Hospital Plans (4)',
    description: 'Discovery Classic Core vs Classic Smart vs Bestmed Beat 1 vs Momentum Custom (Associated)',
    planIds: [
      'discovery-classic-core',
      'discovery-classic-smart',
      'bestmed-beat1',
      'momentum-custom-associated',
    ],
  },
  {
    id: 'budget-income',
    label: 'Budget & Income-Banded (5)',
    description: 'KeyCare Plus vs BonCap vs Momentum Ingwe vs Bestmed Rhythm 1 vs Fedhealth myFED',
    planIds: [
      'discovery-keycare-plus',
      'bonitas-boncap',
      'momentum-ingwe',
      'bestmed-rhythm1',
      'fedhealth-myfed',
    ],
  },
  {
    id: 'best-comprehensive',
    label: 'Best Comprehensive (4)',
    description: 'Discovery Classic Comp vs Bonitas BonClassic vs Bestmed Pace 1 vs Momentum Extender (Any)',
    planIds: [
      'discovery-classic-comprehensive',
      'bonitas-bonclassic',
      'bestmed-pace1',
      'momentum-extender-any',
    ],
  },
  {
    id: 'discovery-delta-coastal',
    label: 'Discovery Classic vs Delta & Coastal (4)',
    description: 'Discovery Classic Saver vs Classic Delta Saver vs Coastal Saver vs Classic Smart Saver',
    planIds: [
      'discovery-classic-saver',
      'discovery-classic-delta-saver',
      'discovery-coastal-saver',
      'discovery-classic-smart-saver',
    ],
  },
  {
    id: 'executive-flagships',
    label: 'Executive Flagships (4)',
    description: 'Discovery Executive vs BonComprehensive vs Momentum Summit vs Fedhealth maxima PLUS',
    planIds: [
      'discovery-executive',
      'bonitas-boncomprehensive',
      'momentum-summit',
      'fedhealth-maxima-plus',
    ],
  },
];

const NEW_FOR_2027_PRESET: ComparisonPreset = {
  id: 'new-for-2027',
  label: 'New for 2027 (4)',
  description: 'Discovery Active Core vs Fedhealth sureFED Essential vs sureFED Plus vs Active Smart',
  planIds: [
    'discovery-active-core',
    'fedhealth-surefed-essential',
    'fedhealth-surefed-plus',
    'discovery-active-smart',
  ],
};

export function getComparisonPresets(year: PlanYear): ComparisonPreset[] {
  if (year === 2027) {
    return [COMPARISON_PRESETS[0]!, NEW_FOR_2027_PRESET, ...COMPARISON_PRESETS.slice(1)];
  }
  return COMPARISON_PRESETS;
}
