import type { PlanTier, PlanYear, SchemeId, SchemeMetadata } from '../types/medicalAid';

export const SCHEMES: Record<SchemeId, SchemeMetadata> = {
  discovery: {
    id: 'discovery',
    name: 'Discovery Health Medical Scheme',
    shortName: 'Discovery',
    websiteUrl: 'https://www.discovery.co.za',
    effectiveNotes: {
      2026: '2026 rates effective 1 Apr 2026',
      2027: '2027 rates effective 1 Jan 2027',
    },
    averageIncrease2027: '8.2% avg (7.4%–8.9%)',
    badgeBgClass: 'bg-sky-50',
    badgeTextClass: 'text-sky-800',
    badgeBorderClass: 'border-sky-200',
    accentBarClass: 'bg-sky-600',
    dotClass: 'bg-sky-500',
  },
  bonitas: {
    id: 'bonitas',
    name: 'Bonitas Medical Fund',
    shortName: 'Bonitas',
    websiteUrl: 'https://www.bonitas.co.za',
    effectiveNotes: {
      2026: '2026 rates effective 1 Jan 2026',
      2027: '2027 rates effective 1 Jan 2027',
    },
    averageIncrease2027: '8.7% avg (7.3%–11.5%)',
    badgeBgClass: 'bg-rose-50',
    badgeTextClass: 'text-rose-800',
    badgeBorderClass: 'border-rose-200',
    accentBarClass: 'bg-rose-600',
    dotClass: 'bg-rose-500',
  },
  momentum: {
    id: 'momentum',
    name: 'Momentum Medical Scheme',
    shortName: 'Momentum',
    websiteUrl: 'https://www.momentum.co.za',
    effectiveNotes: {
      2026: '2026 rates effective 1 Jan 2026',
      2027: '2027 rates effective 1 Jan 2027',
    },
    averageIncrease2027: '7.9% avg (7.2%–8.5%)',
    badgeBgClass: 'bg-amber-50',
    badgeTextClass: 'text-amber-900',
    badgeBorderClass: 'border-amber-200',
    accentBarClass: 'bg-amber-500',
    dotClass: 'bg-amber-500',
  },
  bestmed: {
    id: 'bestmed',
    name: 'Bestmed Medical Scheme',
    shortName: 'Bestmed',
    websiteUrl: 'https://www.bestmed.co.za',
    effectiveNotes: {
      2026: '2026 rates effective 1 Jan 2026',
      2027: '2027 rates effective 1 Jan 2027',
    },
    averageIncrease2027: '7.35% avg (6.5%–8.5%)',
    badgeBgClass: 'bg-emerald-50',
    badgeTextClass: 'text-emerald-800',
    badgeBorderClass: 'border-emerald-200',
    accentBarClass: 'bg-emerald-600',
    dotClass: 'bg-emerald-500',
  },
  medihelp: {
    id: 'medihelp',
    name: 'Medihelp Medical Scheme',
    shortName: 'Medihelp',
    websiteUrl: 'https://www.medihelp.co.za',
    effectiveNotes: {
      2026: '2026 rates effective 1 Jan 2026',
      2027: '2027 rates effective 1 Jan 2027',
    },
    averageIncrease2027: '7.5% avg (6.5%–8.5%)',
    badgeBgClass: 'bg-indigo-50',
    badgeTextClass: 'text-indigo-800',
    badgeBorderClass: 'border-indigo-200',
    accentBarClass: 'bg-indigo-600',
    dotClass: 'bg-indigo-500',
  },
  fedhealth: {
    id: 'fedhealth',
    name: 'Fedhealth Medical Scheme',
    shortName: 'Fedhealth',
    websiteUrl: 'https://www.fedhealth.co.za',
    effectiveNotes: {
      2026: '2026 rates effective 1 Jan 2026',
      2027: '2027 rates effective 1 Jan 2027',
    },
    averageIncrease2027: '8.9% avg (0%–13.5%)',
    badgeBgClass: 'bg-teal-50',
    badgeTextClass: 'text-teal-800',
    badgeBorderClass: 'border-teal-200',
    accentBarClass: 'bg-teal-600',
    dotClass: 'bg-teal-500',
  },
};

export function getSchemeEffectiveNote(schemeId: SchemeId, year: PlanYear): string {
  return SCHEMES[schemeId].effectiveNotes[year];
}

export const SCHEME_LIST: SchemeMetadata[] = [
  SCHEMES.discovery,
  SCHEMES.bonitas,
  SCHEMES.momentum,
  SCHEMES.bestmed,
  SCHEMES.medihelp,
  SCHEMES.fedhealth,
];

export const PLAN_TIER_LABELS: Record<PlanTier, string> = {
  income_banded: 'Income-Banded',
  hospital: 'Hospital Plan',
  smart_digital: 'Smart / Digital',
  savings: 'Savings Plan',
  comprehensive: 'Comprehensive',
};

export const PLAN_TIER_CLASSES: Record<PlanTier, string> = {
  income_banded: 'bg-violet-50 text-violet-800 border-violet-200',
  hospital: 'bg-slate-100 text-slate-700 border-slate-200',
  smart_digital: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  savings: 'bg-blue-50 text-blue-800 border-blue-200',
  comprehensive: 'bg-amber-50 text-amber-900 border-amber-200',
};
