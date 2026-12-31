import { describe, expect, it } from 'vitest';
import { COMPANY_TYPES } from './companyTypes.ts';
import { REGISTRAR_CODES } from './registrarCodes.ts';

describe('reference data', () => {
  it('has the researched number of codes', () => {
    const count = (evidence: string) =>
      [...REGISTRAR_CODES.values()].filter((c) => c.evidence === evidence).length;
    expect([count('dataset'), count('examples'), count('articles')]).toEqual([37, 9, 1]);
    expect(COMPANY_TYPES.size).toBe(12);
  });

  it('uses well-formed codes', () => {
    for (const code of REGISTRAR_CODES.keys()) expect(code).toMatch(/^[A-Z]{2}$/);
    for (const code of COMPANY_TYPES.keys()) expect(code).toMatch(/^[A-Z]{3}$/);
  });

  it.each(['LA', 'CG', 'DH', 'UK', 'TL'])('leaves out %s, which has no evidence', (code) => {
    expect(REGISTRAR_CODES.has(code)).toBe(false);
  });

  it('does not repeat the "Financial Lease Company" myth for FLC', () => {
    expect(COMPANY_TYPES.get('FLC')).toBe('Public company, subsidiary of a foreign company');
  });
});
