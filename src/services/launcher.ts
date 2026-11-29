import type { NavigateFunction } from 'react-router-dom';
import type { QuizPlan } from '../models/attempt';
import { canAffordEnergy, spendEnergy } from './energy';
import { checkAccess, featureForPlan, recordUsage } from './entitlements';
import { setActivePlan } from './session';

/**
 * The one way pages start a quiz. Keeps the paywall / energy decision out of the pages
 * and guarantees every entry point is counted the same way.
 */
export function launchPlan(plan: QuizPlan, navigate: NavigateFunction): void {
  const { feature, amount } = featureForPlan(plan);
  const access = checkAccess(feature, amount);
  if (!access.allowed) {
    navigate(`/upgrade?feature=${feature}&reason=${access.reason}`);
    return;
  }
  if (!canAffordEnergy(feature)) {
    navigate(`/upgrade?feature=${feature}&reason=no_energy&tab=energy`);
    return;
  }
  if (!spendEnergy(feature)) {
    navigate(`/upgrade?feature=${feature}&reason=no_energy&tab=energy`);
    return;
  }
  recordUsage(feature, amount);
  setActivePlan(plan);
  navigate('/quiz');
}
