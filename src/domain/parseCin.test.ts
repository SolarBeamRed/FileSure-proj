import { describe, expect, it } from 'vitest';
import { currentYearInIndia, parseCin, type CinParts } from './parseCin.ts';
import type { InvalidResult, ValidResult } from './types.ts';

// CINs marked "real" come from the government Company Master Data (March 2015).
const REAL_LISTED = 'L13100AP1958GOI001674';
const OPTIONS = { currentYear: 2026 };

function valid(input: string): ValidResult<CinParts> {
  const result = parseCin(input, OPTIONS);
  if (result.status !== 'valid') throw new Error(`Expected valid: ${JSON.stringify(result.errors)}`);
  return result;
}
function invalid(input: string): InvalidResult {
  const result = parseCin(input, OPTIONS);
  if (result.status !== 'invalid') throw new Error(`Expected invalid: ${input}`);
  return result;
}
const messages = (input: string) => invalid(input).errors.map((e) => e.message);
const warningCodes = (input: string) => valid(input).warnings.map((w) => w.code);

describe('decoding', () => {
  it('splits a real listed government company into its parts', () => {
    expect(valid(REAL_LISTED)).toEqual({
      status: 'valid',
      input: REAL_LISTED,
      value: REAL_LISTED,
      changes: [],
      parts: {
        listing: 'listed',
        industryCode: '13100',
        registrar: { code: 'AP', details: { state: 'Andhra Pradesh', evidence: 'dataset' } },
        incorporationYear: 1958,
        companyType: { code: 'GOI', name: 'Union government company' },
        registrationNumber: '001674',
      },
      warnings: [],
    });
  });

  it('keeps leading zeros in the industry code and registration number', () => {
    const { parts } = valid('U01132AS1876PLC000003'); // real
    expect(parts.industryCode).toBe('01132');
    expect(parts.registrationNumber).toBe('000003');
    expect(parts.listing).toBe('unlisted');
  });
});

describe('registrar codes', () => {
  it.each([
    ['U72900PN2013PTC149003', 'Maharashtra', 'Pune'], // real
    ['U74300TZ2009PTC015682', 'Tamil Nadu', 'Coimbatore'], // real
    ['U62099ME2026PTC474086', 'Maharashtra', 'Nagpur'],
    ['U43212UW2026PTC251768', 'Uttar Pradesh', 'Noida (Uttar Pradesh II)'],
  ])('%s belongs to a specific office', (cin, state, office) => {
    expect(valid(cin).parts.registrar.details).toMatchObject({ state, office });
  });

  it.each([
    ['OR', 'OD', 'Odisha'],
    ['UR', 'UT', 'Uttarakhand'],
    ['TG', 'TS', 'Telangana'],
  ])('%s and %s both mean %s', (older, newer, state) => {
    for (const code of [older, newer]) {
      expect(valid(`U72200${code}2012PTC012345`).parts.registrar.details?.state).toBe(state);
    }
  });

  it('warns that Sikkim has not been confirmed, but still decodes it', () => {
    const cin = 'U72200SK2020PTC000123';
    expect(warningCodes(cin)).toEqual(['unconfirmed-registrar-code']);
    expect(valid(cin).parts.registrar.details?.state).toBe('Sikkim');
  });
});

describe('unrecognised codes are warnings, not errors', () => {
  it('state or registrar code', () => {
    const cin = 'U72200XX2020PTC012345';
    expect(warningCodes(cin)).toEqual(['unrecognised-registrar-code']);
    expect(valid(cin).parts.registrar).toEqual({ code: 'XX', details: null });
    expect(valid(cin).parts.companyType.name).toBe('Private limited company');
  });

  it('company type (real: a legacy record with type NIL)', () => {
    const cin = 'U25209GJ1993NIL019235';
    expect(warningCodes(cin)).toEqual(['unrecognised-company-type']);
    expect(valid(cin).parts.companyType).toEqual({ code: 'NIL', name: null });
  });

  it('reports both when both are unknown', () => {
    expect(warningCodes('U72200XX2020ZZZ012345')).toEqual([
      'unrecognised-registrar-code',
      'unrecognised-company-type',
    ]);
  });
});

describe('years', () => {
  it.each([
    ['U74210DL1994OPC062581', 1994], // One Person Company, a type created in 2013
    ['L99999MH1863PLC000002', 1863],
    ['L17120MH1871PLC000005', 1871],
  ])('accepts real older company %s without a warning', (cin, year) => {
    expect(valid(cin).parts.incorporationYear).toBe(year);
    expect(warningCodes(cin)).toEqual([]);
  });

  it('treats 9999 as a placeholder (real)', () => {
    const cin = 'U99999DL9999PLC002560';
    expect(warningCodes(cin)).toEqual(['placeholder-year']);
    expect(valid(cin).parts.incorporationYear).toBeNull();
  });

  it('warns about a future year, but not the current one', () => {
    expect(warningCodes('U72200KA2026PTC012345')).toEqual([]);
    expect(warningCodes('U72200KA2027PTC012345')).toEqual(['future-year']);
  });

  it('keeps an impossible year found in a real record, with a warning', () => {
    const cin = 'U85110KA2205PTC037558';
    expect(warningCodes(cin)).toEqual(['future-year']);
    expect(valid(cin).parts.incorporationYear).toBe(2205);
  });

  it('warns about a year before the oldest one seen', () => {
    expect(warningCodes('U72200WB1857PLC000001')).toEqual([]);
    expect(warningCodes('U72200WB1856PLC000001')).toEqual(['very-early-year']);
    expect(valid('U72200WB0201PLC000001').warnings[0]?.message).toContain('0201');
  });

  it("uses India's date, which reaches the new year before UTC", () => {
    expect(currentYearInIndia(new Date('2026-12-31T18:29:59Z'))).toBe(2026);
    expect(currentYearInIndia(new Date('2026-12-31T18:30:00Z'))).toBe(2027);
  });
});

describe('harmless clean-up', () => {
  it.each([
    ['lowercase (real)', 'U01222ch1994ptc015006', 'U01222CH1994PTC015006', ['uppercased']],
    ['outer whitespace', `  ${REAL_LISTED}\t\r\n`, REAL_LISTED, []],
    ['inner spaces', 'L13100 AP 1958 GOI 001674', REAL_LISTED, ['removed-spaces']],
    ['hyphens', 'L13100-AP-1958-GOI-001674', REAL_LISTED, ['removed-hyphens']],
    ['zero-width space', 'L13100\u200BAP1958GOI001674', REAL_LISTED, ['removed-invisible-characters']],
    ['full-width digits', 'L１３１００AP1958GOI001674', REAL_LISTED, ['converted-full-width']],
  ])('%s', (_name, input, value, changes) => {
    expect(valid(input)).toMatchObject({ input, value, changes });
  });
});

describe('errors', () => {
  it.each(['', '   ', '\u200B', '---'])('reports empty input %j', (input) => {
    expect(invalid(input).errors).toMatchObject([{ code: 'empty' }]);
  });

  it('says which part is short', () => {
    expect(messages('U7220KA2010PTC096843')).toEqual([
      'Has 20 characters; a CIN has 21 (1 missing).',
      'Industry code has 4 digits, expected 5.',
    ]);
  });

  it('says which part is long', () => {
    expect(messages('U72200KA2010PTC0968431')).toEqual([
      'Has 22 characters; a CIN has 21 (1 too many).',
      'Registration number has 7 digits, expected 6.',
    ]);
  });

  it('spots a short part and a long part that cancel out', () => {
    expect(messages('U7220KA20100PTC096843')).toEqual([
      'Industry code has 4 digits, expected 5.',
      'Year of incorporation has 5 digits, expected 4.',
    ]);
  });

  it('points at a stray character when the length is wrong', () => {
    expect(invalid(`${REAL_LISTED},`).errors).toMatchObject([
      { code: 'wrong-length' },
      { code: 'unexpected-character', position: 22 },
    ]);
  });

  it('suggests a fix for the letter O typed as zero, without applying it', () => {
    const result = invalid('U7220OKA2010PTC096843');
    expect(result.errors).toMatchObject([
      {
        position: 6,
        message: 'Character 6 should be a digit (industry code), but is "O". Did you mean "0"?',
      },
    ]);
    expect(result.suggestion).toBe('U72200KA2010PTC096843');
  });

  it('makes no suggestion when the corrected code would be unknown', () => {
    const result = invalid('U72200X02010PTC096843'); // X0 -> XO, which is not a code
    expect(result.errors).toHaveLength(1);
    expect(result.suggestion).toBeUndefined();
  });

  it('explains a Cyrillic look-alike', () => {
    expect(messages('U72200K\u04102010PTC096843')[0]).toContain('not an English letter');
  });

  it('rejects a first letter other than L or U', () => {
    expect(invalid('X72200KA2010PTC096843').errors).toMatchObject([
      { code: 'invalid-listing-status', position: 1 },
    ]);
  });

  it('rejects an LLPIN', () => {
    expect(invalid('AAB-1234').errors[0].code).toBe('wrong-length');
  });

  it('stays fast and brief on a huge line', () => {
    const start = Date.now();
    const { errors } = invalid('A1!'.repeat(300_000));
    expect(Date.now() - start).toBeLessThan(2000);
    expect(errors.length).toBeLessThanOrEqual(4);
  });
});
