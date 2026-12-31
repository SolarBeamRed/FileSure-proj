import { describe, expect, it } from 'vitest';
import { parseList, type ListEntry } from './parseList.ts';

const NMDC = 'L13100AP1958GOI001674'; // real
const PENINSULA = 'L17120MH1871PLC000005'; // real

const parse = (...lines: string[]) => parseList(lines.join('\n'), { currentYear: 2026 });
function one(line: string): ListEntry {
  const [entry, ...rest] = parse(line);
  if (!entry || rest.length > 0) throw new Error('Expected exactly one entry');
  return entry;
}
function errorOf(line: string) {
  const { kind, result } = one(line);
  if (result.status !== 'invalid') throw new Error(`Expected invalid: ${line}`);
  return { kind, code: result.errors[0].code, message: result.errors[0].message, suggestion: result.suggestion };
}

describe('mixed lists', () => {
  it('sends each line to the right parser and keeps going after a bad one', () => {
    const entries = parse(NMDC, 'AAB-1234', 'not an identifier', 'U72200XX2020PTC012345', 'AAB-123');
    expect(entries.map((e) => [e.line, e.kind, e.result.status])).toEqual([
      [1, 'cin', 'valid'],
      [2, 'llpin', 'valid'],
      [3, 'unknown', 'invalid'],
      [4, 'cin', 'valid'],
      [5, 'llpin', 'invalid'],
    ]);
    expect(entries[3]?.result).toMatchObject({ warnings: [{ code: 'unrecognised-registrar-code' }] });
  });

  it('gives typed parts for each kind', () => {
    const [cin, llpin] = parse(NMDC, 'AAB-1234');
    expect(cin?.result).toMatchObject({ parts: { incorporationYear: 1958 } });
    expect(llpin?.result).toMatchObject({ parts: { series: 'AAB', number: '1234' } });
  });
});

describe('lines and blank space', () => {
  it('skips blank lines but counts them in line numbers', () => {
    const entries = parse('', NMDC, '', '   \t', '\u200B', 'AAB-1234', '');
    expect(entries.map((e) => e.line)).toEqual([2, 6]);
  });

  it.each(['', '\n\n', '  \r\n  '])('returns nothing for %j', (text) => {
    expect(parseList(text)).toEqual([]);
  });

  it('keeps the original text next to the cleaned value', () => {
    expect(one('  l13100 ap1958goi001674\t').result).toMatchObject({
      input: '  l13100 ap1958goi001674\t',
      value: NMDC,
    });
  });

  it.each([
    ['Windows', '\r\n'],
    ['Unix', '\n'],
    ['old Mac', '\r'],
  ])('splits %s line endings', (_name, ending) => {
    const entries = parseList([NMDC, 'AAB-1234'].join(ending));
    expect(entries.map((e) => [e.line, e.result.input])).toEqual([[1, NMDC], [2, 'AAB-1234']]);
  });

  it('ignores a byte order mark at the start of a pasted file', () => {
    expect(one(`\uFEFF${NMDC}`).result.status).toBe('valid');
  });
});

describe('duplicates', () => {
  it('points every repeat to the first occurrence, not the previous one', () => {
    const entries = parse(NMDC, 'AAB-1234', NMDC, '', NMDC);
    expect(entries.map((e) => [e.line, e.duplicateOf])).toEqual([[1, null], [2, null], [3, 1], [5, 1]]);
  });

  it('sees through case, spacing and hyphens', () => {
    const entries = parse('AAB-1234', 'aab1234', 'AAB \u2013 1234', NMDC, 'l13100-ap-1958-goi-001674');
    expect(entries.map((e) => e.duplicateOf)).toEqual([null, 1, 1, null, 4]);
  });

  it('flags repeated invalid lines too, and still explains them', () => {
    const [first, second] = parse('AAB-123', 'aab-123');
    expect(first?.duplicateOf).toBeNull();
    expect(second).toMatchObject({ duplicateOf: 1, result: { status: 'invalid' } });
  });

  it('does not treat a typo as a duplicate of its suggestion', () => {
    expect(parse('AAB-1204', 'AAB-12O4').map((e) => e.duplicateOf)).toEqual([null, null]);
  });
});

describe('malformed lines get the most relevant explanation', () => {
  it.each([
    ['one character short', 'U7220KA2010PTC096843'],
    ['letter O for zero', 'U7220OKA2010PTC096843'],
    ['wrong first letter', 'X72200KA2010PTC096843'],
    ['start cut off', 'KA2010PTC096843'],
    ['end cut off', 'U72200KA'],
    ['dots for a missing industry code (real)', 'U.....TG1996PTC023485'],
  ])('CIN: %s', (_name, line) => {
    const { kind, code } = errorOf(line);
    expect(kind).toBe('cin');
    expect(code).not.toBe('unrecognised');
  });

  it.each(['AAB-123', 'AB-1234', 'AAB12345', 'AAB-12O4', 'AAB12O4', 'AA-B1234', '0AB-1234'])(
    'LLPIN: %s',
    (line) => {
      expect(errorOf(line).kind).toBe('llpin');
    },
  );

  it.each([
    'hello',
    'Infosys Limited',
    'Reliance Industries Limited 2020',
    '12345',
    '+91 98765 43210',
    'someone@example.com',
    '---',
    '!!!',
    '\u0915\u0902\u092A\u0928\u0940',
  ])('unrecognised: %s', (line) => {
    const { kind, code, message } = errorOf(line);
    expect([kind, code]).toEqual(['unknown', 'unrecognised']);
    expect(message).toContain('like AAB-1234');
  });

  it.each([
    ['27AAPFU0939F1ZV', 'GSTIN'],
    ['AAPFU0939F', 'PAN'],
    ['F01234', 'FCRN'],
  ])('names another identifier: %s', (line, name) => {
    const { code, message } = errorOf(line);
    expect(code).toBe('other-identifier');
    expect(message).toContain(name);
  });
});

describe('more than an identifier on a line', () => {
  it.each([
    [`1. ${NMDC}`, NMDC],
    [`CIN: ${NMDC}`, NMDC],
    [`NMDC LIMITED\t${NMDC}`, NMDC],
    [`"${NMDC}",`, NMDC],
    ['Some Firm LLP (AAB-1234)', 'AAB-1234'],
  ])('suggests the identifier found in %j', (line, suggestion) => {
    expect(errorOf(line)).toMatchObject({ kind: 'unknown', code: 'extra-text', suggestion });
  });

  it.each([`${NMDC}, ${PENINSULA}`, `${NMDC} AAB-1234`, 'AAB-1234;AAB-1235'])(
    'asks for separate lines: %s',
    (line) => {
      expect(errorOf(line).code).toBe('multiple-identifiers');
    },
  );

  it('does not mistake the end of a spaced, faulty CIN for an LLPIN', () => {
    expect(errorOf('U7220KA2010 PTC0968').kind).toBe('cin');
  });
});

describe('large input', () => {
  it('handles 20,000 mixed lines and finds the repeats', () => {
    const lines = Array.from({ length: 10_000 }, (_, i) => `AAB-${String(i).padStart(4, '0')}`);
    const start = Date.now();
    const entries = parse(...lines, ...lines);
    expect(Date.now() - start).toBeLessThan(2000);
    expect(entries).toHaveLength(20_000);
    expect(entries.at(-1)).toMatchObject({ line: 20_000, duplicateOf: 10_000 });
  });
});
