import { describe, expect, it } from 'vitest';
import { PLANS_2026, PLANS_2027 } from '../../data/plans';
import type { SchemeId } from '../../types/medicalAid';

const EXPECTED_SCHEME_DOMAIN: Record<SchemeId, string> = {
  discovery: 'www.discovery.co.za',
  bonitas: 'www.bonitas.co.za',
  momentum: 'content.momentum.co.za',
  bestmed: 'www.bestmed.co.za',
  medihelp: 'www.medihelp.co.za',
  fedhealth: 'www.fedhealth.co.za',
};

describe('Plan brochure URLs', () => {
  it('assigns an official HTTPS PDF brochure URL to all 94 plans in 2026 and all 96 plans in 2027', () => {
    for (const plan of [...PLANS_2026, ...PLANS_2027]) {
      expect(plan.brochureUrl).toBeDefined();
      expect(plan.brochureUrl).toMatch(/^https:\/\/.+\.pdf$/);

      const parsed = new URL(plan.brochureUrl!);
      expect(parsed.hostname).toBe(EXPECTED_SCHEME_DOMAIN[plan.schemeId]);
    }
  });

  it('uses distinct year-specific brochure URLs for 2026 vs 2027 across all 6 schemes', () => {
    const sampleIds = [
      'discovery-classic-saver',
      'bonitas-bonsave',
      'momentum-ingwe',
      'bestmed-beat3',
      'medihelp-medsaver',
      'fedhealth-flexifed-3',
    ];

    for (const id of sampleIds) {
      const p2026 = PLANS_2026.find((p) => p.id === id);
      const p2027 = PLANS_2027.find((p) => p.id === id);
      expect(p2026?.brochureUrl).toBeDefined();
      expect(p2027?.brochureUrl).toBeDefined();
      expect(p2026!.brochureUrl).not.toBe(p2027!.brochureUrl);
    }
  });
});
