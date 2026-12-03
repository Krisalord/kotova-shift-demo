import { describe, it, expect } from 'vitest';
import { createInitialSeedState } from '../../shared/seedData';
import {
  assignSubstitute,
  toggleCleanerSick,
} from '../reassignment/reassignmentActions';
import {
  buildOperationalSnapshot,
  generateShiftBriefing,
} from './reportGenerator';

describe('reportGenerator', () => {
  it('captures sick leaves, reassignments, and uncovered shifts in the operational snapshot', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    const afterAssign = assignSubstitute(afterSick, 's-1', 'c-anna');

    const snap = buildOperationalSnapshot(afterAssign);
    expect(snap.sickCleaners).toEqual(['Maria K.']);
    expect(snap.assignmentNotifications).toHaveLength(1);
    expect(snap.assignmentNotifications[0].cleaner).toBe('Anna M.');
    expect(snap.uncoveredShifts).toHaveLength(1);
    expect(snap.uncoveredShifts[0].customer).toBe('Korhonen Residence');
  });

  it('generates a deterministic structured briefing reflecting uncovered shifts and risks', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');

    const report = generateShiftBriefing(afterSick);
    expect(report.headline).toContain('2 Shift(s) Awaiting Substitute Coverage');
    expect(report.operationalRisks).toHaveLength(2);
    expect(report.recommendations[0]).toContain('Ranked Substitute Matcher');
  });

  it('generates localized Finnish briefing copy when lang is fi', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria', 'fi');

    const reportFi = generateShiftBriefing(afterSick, 'fi');
    expect(reportFi.headline).toContain('2 vuoro(a) odottaa sijaista');
    expect(reportFi.executiveSummary).toContain('Sairauspoissaolo kirjattu');
    expect(reportFi.operationalRisks).toHaveLength(2);
    expect(reportFi.recommendations[0]).toContain('sijaislaskenta');
  });
});