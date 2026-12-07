import {
  DEFAULT_PLAN_YEAR,
  type HouseholdConfig,
  type PersonaId,
  type PlanYear,
} from '../types/medicalAid';
import { DEFAULT_COMPARE_IDS } from '../data/plans';

export type ActiveView = 'compare' | 'simulate' | 'browse';

export interface PersistedAppState {
  selectedPlanIds: string[];
  household: HouseholdConfig;
  personaId: PersonaId;
  activeView: ActiveView;
  planYear: PlanYear;
  currentPlanId?: string | null;
}

const STORAGE_KEY = 'medcompare_za_state_v1';

const VALID_PERSONAS = new Set<PersonaId>([
  'balanced',
  'young_healthy',
  'family_kids',
  'maternity',
  'chronic_care',
  'senior_comprehensive',
]);

function parsePlanYear(raw: unknown): PlanYear | undefined {
  if (raw === 2026 || raw === '2026') return 2026;
  if (raw === 2027 || raw === '2027') return 2027;
  return undefined;
}

function clampInt(raw: string | null, min: number, max: number, fallback: number): number {
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export function parseUrlQuery(
  search: string,
  validPlanIds: Set<string>,
): Partial<PersistedAppState> {
  const params = new URLSearchParams(search);
  const result: Partial<PersistedAppState> = {};

  const plansParam = params.get('plans');
  if (plansParam !== null) {
    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const token of plansParam.split(',')) {
      const id = token.trim();
      if (id && validPlanIds.has(id) && !seen.has(id)) {
        seen.add(id);
        deduped.push(id);
      }
    }
    if (deduped.length > 0) {
      result.selectedPlanIds = deduped;
    }
  }

  const hasHouseholdParam =
    params.has('adults') || params.has('children') || params.has('income');
  if (hasHouseholdParam) {
    result.household = {
      adults: clampInt(params.get('adults'), 0, 4, 0),
      children: clampInt(params.get('children'), 0, 6, 0),
      monthlyIncome: clampInt(params.get('income'), 0, 500000, 25000),
    };
  }

  const personaParam = params.get('persona') as PersonaId | null;
  if (personaParam && VALID_PERSONAS.has(personaParam)) {
    result.personaId = personaParam;
  }

  const viewParam = params.get('view');
  if (viewParam === 'compare' || viewParam === 'simulate' || viewParam === 'browse') {
    result.activeView = viewParam;
  }

  const yearParam = parsePlanYear(params.get('year'));
  if (yearParam !== undefined) {
    result.planYear = yearParam;
  }

  const currentParam = params.get('current')?.trim();
  if (currentParam && validPlanIds.has(currentParam)) {
    result.currentPlanId = currentParam;
  }

  return result;
}

export function buildUrlQuery(state: PersistedAppState): string {
  const params = new URLSearchParams();
  if (state.selectedPlanIds.length > 0) {
    params.set('plans', state.selectedPlanIds.join(','));
  }
  params.set('adults', String(state.household.adults));
  params.set('children', String(state.household.children));
  params.set('income', String(state.household.monthlyIncome));
  params.set('persona', state.personaId);
  params.set('view', state.activeView);
  params.set('year', String(state.planYear));
  if (state.currentPlanId) {
    params.set('current', state.currentPlanId);
  }
  return `?${params.toString()}`;
}

export function readStateFromUrl(validPlanIds: Set<string>): PersistedAppState {
  const defaults: PersistedAppState = {
    selectedPlanIds: DEFAULT_COMPARE_IDS.filter((id) => validPlanIds.has(id)),
    household: { adults: 0, children: 0, monthlyIncome: 25000 },
    personaId: 'balanced',
    activeView: 'compare',
    planYear: DEFAULT_PLAN_YEAR,
  };

  let stored: Partial<PersistedAppState> = {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
      if (Array.isArray(parsed.selectedPlanIds)) {
        const cleanIds = parsed.selectedPlanIds.filter(
          (id): id is string => typeof id === 'string' && validPlanIds.has(id),
        );
        if (cleanIds.length > 0) stored.selectedPlanIds = Array.from(new Set(cleanIds));
      }
      if (parsed.household) {
        stored.household = {
          adults: Math.max(0, Math.min(4, Math.floor(parsed.household.adults ?? 0))),
          children: Math.max(0, Math.min(6, Math.floor(parsed.household.children ?? 0))),
          monthlyIncome: Math.max(0, Math.min(500000, Math.floor(parsed.household.monthlyIncome ?? 25000))),
        };
      }
      if (parsed.personaId && VALID_PERSONAS.has(parsed.personaId)) {
        stored.personaId = parsed.personaId;
      }
      if (
        parsed.activeView === 'compare' ||
        parsed.activeView === 'simulate' ||
        parsed.activeView === 'browse'
      ) {
        stored.activeView = parsed.activeView;
      }
      const parsedYear = parsePlanYear(parsed.planYear);
      if (parsedYear !== undefined) {
        stored.planYear = parsedYear;
      }
      if (
        typeof parsed.currentPlanId === 'string' &&
        validPlanIds.has(parsed.currentPlanId)
      ) {
        stored.currentPlanId = parsed.currentPlanId;
      }
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }

  const fromUrl =
    typeof window !== 'undefined'
      ? parseUrlQuery(window.location.search, validPlanIds)
      : {};

  return {
    selectedPlanIds:
      fromUrl.selectedPlanIds ?? stored.selectedPlanIds ?? defaults.selectedPlanIds,
    household: fromUrl.household ?? stored.household ?? defaults.household,
    personaId: fromUrl.personaId ?? stored.personaId ?? defaults.personaId,
    activeView: fromUrl.activeView ?? stored.activeView ?? defaults.activeView,
    planYear: fromUrl.planYear ?? stored.planYear ?? defaults.planYear,
    currentPlanId: fromUrl.currentPlanId ?? stored.currentPlanId ?? null,
  };
}

export function hasAuthCallbackParams(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
  hash: string = typeof window !== 'undefined' ? window.location.hash : '',
): boolean {
  if (search) {
    const params = new URLSearchParams(search);
    if (
      params.has('code') ||
      params.has('error') ||
      params.has('error_description')
    ) {
      return true;
    }
  }
  if (hash) {
    const normalizedHash = hash.startsWith('#') ? hash.slice(1) : hash;
    const hashParams = new URLSearchParams(normalizedHash);
    if (
      hashParams.has('access_token') ||
      hashParams.has('refresh_token') ||
      hashParams.has('error') ||
      hashParams.has('error_description')
    ) {
      return true;
    }
  }
  return false;
}

export function writeStateToUrl(state: PersistedAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }

  try {
    if (hasAuthCallbackParams()) {
      return;
    }
    const nextSearch = buildUrlQuery(state);
    if (window.location.search !== nextSearch) {
      window.history.replaceState(null, '', `${window.location.pathname}${nextSearch}`);
    }
  } catch {
    // Ignore history API errors
  }
}
