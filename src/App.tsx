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
import { AuthModal } from './components/AuthModal';
import { DisclaimerFooter } from './components/DisclaimerFooter';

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

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <HeaderBar
        activeView={activeView}
        onChangeView={setActiveView}
        planYear={planYear}
        onChangePlanYear={setPlanYear}
        selectedCount={comparedPlans.length}
        totalPlansCount={activePlans.length}
        household={household}
        onChangeHousehold={setHousehold}
        onOpenGlossary={() => setIsGlossaryOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-3 py-4 sm:px-6">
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

      <AuthModal />
    </div>
  );
}

export default App;
