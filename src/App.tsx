import { useEffect, useMemo, useState } from 'react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaId,
  PlanYear,
  PriorityWeights,
} from './types/medicalAid';
import type { SimulationConfig } from './types/simulator';
import {
  ALL_KNOWN_PLAN_IDS,
  PLANS_BY_YEAR,
  getPlansForYear,
} from './data/plans';
import {
  PERSONAS,
  generateComparisonVerdict,
  getPersonaById,
  scoreAllPlans,
} from './lib/scoring';
import {
  createDefaultSimulationConfig,
  getDefaultScenarioForPersona,
} from './lib/simulator';
import {
  readStateFromUrl,
  writeStateToUrl,
  type ActiveView,
} from './lib/urlState';
import { useAuth } from './context/AuthContext';
import { HeaderBar } from './components/HeaderBar';
import { SetupBar } from './components/SetupBar';
import { VerdictPanel } from './components/VerdictPanel';
import { SwitchAnalyzerPanel } from './components/SwitchAnalyzerPanel';
import { ComparisonMatrix } from './components/ComparisonMatrix';
import { AnnualCostSimulator } from './components/AnnualCostSimulator';
import { PlanCatalog } from './components/PlanCatalog';
import { PlanDetailDrawer } from './components/PlanDetailDrawer';
import { CurrentPlanModal } from './components/CurrentPlanModal';
import { GlossaryModal } from './components/GlossaryModal';
import {
  GuidedSetupModal,
  type GuidedSetupResult,
} from './components/GuidedSetupModal';
import { AuthModal } from './components/AuthModal';
import { DisclaimerFooter } from './components/DisclaimerFooter';
import { Sparkles } from 'lucide-react';

const LARGE_TEXT_STORAGE_KEY = 'medcompare_za_large_text_v1';
const WELCOME_DISMISSED_STORAGE_KEY = 'medcompare_za_welcome_dismissed_v1';

function weightsEqual(a: PriorityWeights, b: PriorityWeights): boolean {
  return (
    a.affordability === b.affordability &&
    a.hospital === b.hospital &&
    a.dayToDay === b.dayToDay &&
    a.chronicOncology === b.chronicOncology &&
    a.maternityFamily === b.maternityFamily &&
    a.networkFreedom === b.networkFreedom
  );
}

export function App() {
  const initialState = useMemo(
    () => readStateFromUrl(ALL_KNOWN_PLAN_IDS),
    [],
  );

  const [planYear, setPlanYear] = useState<PlanYear>(initialState.planYear);
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>(
    initialState.selectedPlanIds,
  );
  const [household, setHousehold] = useState<HouseholdConfig>(
    initialState.household,
  );
  const [personaId, setPersonaId] = useState<PersonaId>(initialState.personaId);
  const [activeView, setActiveView] = useState<ActiveView>(initialState.activeView);
  const [customWeights, setCustomWeights] = useState<PriorityWeights>(
    () => getPersonaById(initialState.personaId).weights,
  );
  const [simulationConfig, setSimulationConfig] = useState<SimulationConfig>(() =>
    createDefaultSimulationConfig(
      getDefaultScenarioForPersona(initialState.personaId),
      initialState.household,
    ),
  );
  const [inspectedPlanId, setInspectedPlanId] = useState<string | null>(null);
  const [drawerTargetSection, setDrawerTargetSection] = useState<
    'overview' | 'comments'
  >('overview');
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(
    initialState.currentPlanId ?? null,
  );
  const [isCurrentPlanModalOpen, setIsCurrentPlanModalOpen] = useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isGuidedSetupOpen, setIsGuidedSetupOpen] = useState(false);
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [welcomeDismissed, setWelcomeDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(WELCOME_DISMISSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('text-size-large', largeText);
    try {
      window.localStorage.setItem(LARGE_TEXT_STORAGE_KEY, String(largeText));
    } catch {
      // Ignore storage errors
    }
  }, [largeText]);

  const dismissWelcomeBanner = () => {
    setWelcomeDismissed(true);
    try {
      window.localStorage.setItem(WELCOME_DISMISSED_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const { loading: authLoading, user, consumeReturnPlanId } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    writeStateToUrl({
      selectedPlanIds,
      household,
      personaId,
      activeView,
      planYear,
      currentPlanId,
    });
  }, [
    authLoading,
    selectedPlanIds,
    household,
    personaId,
    activeView,
    planYear,
    currentPlanId,
  ]);

  useEffect(() => {
    document.title = `MedCompare ZA — ${planYear} South African Medical Aid Comparison`;
  }, [planYear]);

  const activePlans = useMemo(() => getPlansForYear(planYear), [planYear]);
  const previousYearPlans = useMemo(
    () => (planYear === 2027 ? PLANS_BY_YEAR[2026] : undefined),
    [planYear],
  );

  const activePersona = useMemo(() => getPersonaById(personaId), [personaId]);
  const isCustomWeights = !weightsEqual(customWeights, activePersona.weights);

  const handleSelectPersona = (nextId: PersonaId) => {
    setPersonaId(nextId);
    const nextPersona = PERSONAS.find((p) => p.id === nextId) ?? PERSONAS[0]!;
    setCustomWeights(nextPersona.weights);
  };

  const handleResetWeights = () => {
    setCustomWeights(activePersona.weights);
  };

  const scoredMap = useMemo(
    () =>
      scoreAllPlans(
        activePlans,
        household,
        customWeights,
        previousYearPlans,
        2026,
      ),
    [activePlans, household, customWeights, previousYearPlans],
  );

  const planById = useMemo(() => {
    const map = new Map<string, MedicalAidPlan>();
    for (const plan of activePlans) {
      map.set(plan.id, plan);
    }
    return map;
  }, [activePlans]);

  const comparedPlans = useMemo(() => {
    const list: MedicalAidPlan[] = [];
    for (const id of selectedPlanIds) {
      const plan = planById.get(id);
      if (plan) list.push(plan);
    }
    return list;
  }, [selectedPlanIds, planById]);

  const unavailableSelectedIds = useMemo(
    () => selectedPlanIds.filter((id) => !planById.has(id)),
    [selectedPlanIds, planById],
  );

  const verdict = useMemo(
    () =>
      generateComparisonVerdict(
        comparedPlans,
        scoredMap,
        activePersona,
        household,
      ),
    [comparedPlans, scoredMap, activePersona, household],
  );

  const inspectedPlan = inspectedPlanId ? (planById.get(inspectedPlanId) ?? null) : null;
  const currentPlan = currentPlanId ? (planById.get(currentPlanId) ?? null) : null;

  useEffect(() => {
    if (authLoading || !user) return;
    const returnPlanId = consumeReturnPlanId();
    if (returnPlanId && planById.has(returnPlanId)) {
      setInspectedPlanId(returnPlanId);
      setDrawerTargetSection('comments');
    }
  }, [authLoading, user, consumeReturnPlanId, planById]);

  const handleInspectPlan = (
    planId: string,
    section: 'overview' | 'comments' = 'overview',
  ) => {
    setDrawerTargetSection(section);
    setInspectedPlanId(planId);
  };

  const handleRemovePlan = (planId: string) => {
    setSelectedPlanIds((prev) => prev.filter((id) => id !== planId));
  };

  const handleTogglePlan = (planId: string) => {
    setSelectedPlanIds((prev) =>
      prev.includes(planId)
        ? prev.filter((id) => id !== planId)
        : [...prev, planId],
    );
  };

  const handleAddPlanToCompare = (planId: string) => {
    setSelectedPlanIds((prev) =>
      prev.includes(planId) ? prev : [...prev, planId],
    );
  };

  const handleToggleCurrentPlan = (planId: string) => {
    setCurrentPlanId((prev) => (prev === planId ? null : planId));
  };

  const handleSwapPlan = (oldId: string, newId: string) => {
    setSelectedPlanIds((prev) => {
      const next: string[] = [];
      for (const id of prev) {
        const target = id === oldId ? newId : id;
        if (!next.includes(target)) next.push(target);
      }
      return next;
    });
  };

  const handleMovePlan = (planId: string, direction: 'left' | 'right') => {
    setSelectedPlanIds((prev) => {
      const idx = prev.indexOf(planId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[targetIdx]!;
      copy[targetIdx] = copy[idx]!;
      copy[idx] = temp;
      return copy;
    });
  };

  const handleApplyPreset = (planIds: string[]) => {
    const valid = planIds.filter((id) => planById.has(id));
    setSelectedPlanIds(valid);
    if (activeView === 'browse') {
      setActiveView('compare');
    }
  };

  const handleCompleteGuidedSetup = (result: GuidedSetupResult) => {
    setHousehold(result.household);
    setPersonaId(result.personaId);
    const nextPersona =
      PERSONAS.find((p) => p.id === result.personaId) ?? PERSONAS[0]!;
    setCustomWeights(nextPersona.weights);
    setCurrentPlanId(result.currentPlanId);
    if (result.selectedPlanIds && result.selectedPlanIds.length > 0) {
      const valid = result.selectedPlanIds.filter((id) => planById.has(id));
      if (valid.length > 0) {
        setSelectedPlanIds(valid);
      }
    }
    setActiveView('compare');
    dismissWelcomeBanner();
    setIsGuidedSetupOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <HeaderBar
        activeView={activeView}
        onChangeView={setActiveView}
        planYear={planYear}
        onChangePlanYear={setPlanYear}
        selectedCount={comparedPlans.length}
        totalPlansCount={activePlans.length}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((prev) => !prev)}
        onOpenGlossary={() => setIsGlossaryOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-3 py-4 sm:px-6">
        {!welcomeDismissed && (
          <section className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-emerald-800 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>Welcome to MedCompare ZA</span>
              </div>
              <h2 className="mt-0.5 font-display text-base font-extrabold text-slate-900 sm:text-lg">
                Compare South African medical aids in plain English
              </h2>
              <p className="mt-0.5 text-sm text-slate-700">
                Not sure where to start? Answer 3 quick questions and we&apos;ll shortlist the best plans for your household and budget.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsGuidedSetupOpen(true)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Sparkles className="h-4 w-4" />
                <span>Start 3-Step Guide</span>
              </button>
              <button
                type="button"
                onClick={dismissWelcomeBanner}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                I&apos;ll explore on my own
              </button>
            </div>
          </section>
        )}

        <SetupBar
          personaId={personaId}
          onSelectPersona={handleSelectPersona}
          weights={customWeights}
          onChangeWeights={setCustomWeights}
          isCustomWeights={isCustomWeights}
          onResetWeights={handleResetWeights}
          household={household}
          onChangeHousehold={setHousehold}
          currentPlan={currentPlan}
          onOpenCurrentPlanPicker={() => setIsCurrentPlanModalOpen(true)}
          onClearCurrentPlan={() => setCurrentPlanId(null)}
          onOpenGuidedSetup={() => setIsGuidedSetupOpen(true)}
        />

        {activeView === 'compare' ? (
          <>
            <VerdictPanel
              comparedPlans={comparedPlans}
              scoredMap={scoredMap}
              persona={activePersona}
              household={household}
              onInspectPlan={(planId) => handleInspectPlan(planId, 'overview')}
              onOpenSimulator={() => setActiveView('simulate')}
            />

            {currentPlan && (
              <SwitchAnalyzerPanel
                currentPlan={currentPlan}
                comparedPlans={comparedPlans}
                allPlans={activePlans}
                scoredMap={scoredMap}
                household={household}
                onOpenPicker={() => setIsCurrentPlanModalOpen(true)}
                onClearCurrentPlan={() => setCurrentPlanId(null)}
                onAddPlanToCompare={handleAddPlanToCompare}
                onInspectPlan={(planId) => handleInspectPlan(planId, 'overview')}
              />
            )}

            <ComparisonMatrix
              allPlans={activePlans}
              comparedPlans={comparedPlans}
              unavailableSelectedIds={unavailableSelectedIds}
              planYear={planYear}
              scoredMap={scoredMap}
              topPlanId={verdict?.topPlan.id ?? null}
              currentPlanId={currentPlan?.id ?? null}
              persona={activePersona}
              household={household}
              onTogglePlan={handleTogglePlan}
              onRemovePlan={handleRemovePlan}
              onSwapPlan={handleSwapPlan}
              onChangePlanYear={setPlanYear}
              onMovePlan={handleMovePlan}
              onApplyPreset={handleApplyPreset}
              onClearAll={() => setSelectedPlanIds([])}
              onSwitchToBrowse={() => setActiveView('browse')}
              onInspectPlan={(planId) => handleInspectPlan(planId, 'overview')}
              onInspectPlanComments={(planId) =>
                handleInspectPlan(planId, 'comments')
              }
            />
          </>
        ) : activeView === 'simulate' ? (
          <AnnualCostSimulator
            allPlans={activePlans}
            comparedPlans={comparedPlans}
            planYear={planYear}
            scoredMap={scoredMap}
            household={household}
            currentPlanId={currentPlan?.id ?? null}
            config={simulationConfig}
            onChangeConfig={setSimulationConfig}
            onTogglePlan={handleTogglePlan}
            onRemovePlan={handleRemovePlan}
            onApplyPreset={handleApplyPreset}
            onSwitchToBrowse={() => setActiveView('browse')}
            onInspectPlan={(planId) => handleInspectPlan(planId, 'overview')}
          />
        ) : (
          <PlanCatalog
            plans={activePlans}
            planYear={planYear}
            scoredMap={scoredMap}
            selectedPlanIds={selectedPlanIds}
            currentPlanId={currentPlan?.id ?? null}
            onTogglePlan={handleTogglePlan}
            onClearSelected={() => setSelectedPlanIds([])}
            onApplyPreset={handleApplyPreset}
            onGoToCompare={() => setActiveView('compare')}
            onInspectPlan={(planId) => handleInspectPlan(planId, 'overview')}
            onInspectPlanComments={(planId) =>
              handleInspectPlan(planId, 'comments')
            }
          />
        )}
      </main>

      <DisclaimerFooter planYear={planYear} />

      <PlanDetailDrawer
        plan={inspectedPlan}
        entry={inspectedPlan ? (scoredMap[inspectedPlan.id] ?? null) : null}
        planYear={planYear}
        initialSection={drawerTargetSection}
        household={household}
        persona={activePersona}
        isSelected={inspectedPlan ? selectedPlanIds.includes(inspectedPlan.id) : false}
        isCurrentPlan={inspectedPlan ? currentPlan?.id === inspectedPlan.id : false}
        onClose={() => {
          setInspectedPlanId(null);
          setDrawerTargetSection('overview');
        }}
        onTogglePlan={handleTogglePlan}
        onToggleCurrentPlan={handleToggleCurrentPlan}
      />

      <CurrentPlanModal
        isOpen={isCurrentPlanModalOpen}
        allPlans={activePlans}
        currentPlanId={currentPlan?.id ?? null}
        scoredMap={scoredMap}
        onSelectCurrentPlan={setCurrentPlanId}
        onClose={() => setIsCurrentPlanModalOpen(false)}
      />

      <GlossaryModal
        isOpen={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
      />

      <GuidedSetupModal
        isOpen={isGuidedSetupOpen}
        planYear={planYear}
        allPlans={activePlans}
        scoredMap={scoredMap}
        household={household}
        personaId={personaId}
        currentPlanId={currentPlan?.id ?? null}
        onComplete={handleCompleteGuidedSetup}
        onClose={() => setIsGuidedSetupOpen(false)}
      />

      <AuthModal />
    </div>
  );
}

export default App;
