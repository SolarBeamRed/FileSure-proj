import { describe, expect, it } from 'vitest';
import { parseLlpin, type LlpinParts } from './parseLlpin.ts';
import type { InvalidResult, ValidResult } from './types.ts';

function valid(input: string): ValidResult<LlpinParts> {
  const result = parseLlpin(input);
  if (result.status !== 'valid') throw new Error(`Expected valid: ${JSON.stringify(result.errors)}`);
  return result;
}
function invalid(input: string): InvalidResult {
  const result = parseLlpin(input);
  if (result.status !== 'invalid') throw new Error(`Expected invalid: ${input}`);
  return result;
}

describe('valid LLPINs', () => {
  it.each(['AAB-1234', 'ACA-6176', 'ABZ-7814', 'AAA-0001'])('accepts %s', (input) => {
    expect(valid(input)).toMatchObject({ value: input, changes: [], warnings: [] });
  });

  it('separates the letters and number, keeping leading zeros', () => {
    expect(valid('AAA-0001').parts).toEqual({ series: 'AAA', number: '0001' });
  });

  it.each([
    ['missing hyphen', 'AAB1234', ['added-hyphen']],
    ['lowercase', 'aab-1234', ['uppercased']],
    ['lowercase without hyphen', 'aab1234', ['uppercased', 'added-hyphen']],
    ['spaces around the hyphen', 'AAB - 1234', ['removed-spaces']],
    ['space instead of hyphen', 'AAB 1234', ['removed-spaces', 'added-hyphen']],
    ['en dash from a document', 'AAB\u20131234', ['converted-dash']],
  ])('cleans up: %s', (_name, input, changes) => {
    expect(valid(input)).toMatchObject({ value: 'AAB-1234', changes });
  });
});

describe('invalid LLPINs', () => {
  it.each(['', '  ', '-'])('reports empty input %j', (input) => {
    expect(invalid(input).errors).toMatchObject([{ code: 'empty' }]);
  });

  it.each([
    ['AAB-123', 'Number has 3 digits, expected 4.', 5],
    ['AAB-12345', 'Number has 5 digits, expected 4.', 5],
    ['AB-1234', 'Letter series has 2 letters, expected 3.', 1],
  ])('%s has the wrong length', (input, message, position) => {
    const { errors } = invalid(input);
    expect(errors[0].code).toBe('wrong-length');
    expect(errors[1]).toMatchObject({ code: 'wrong-segment-length', message, position });
  });

  it('counts the hyphen when giving a position, and suggests a fix', () => {
    const result = invalid('AAB-12O4');
    expect(result.errors).toMatchObject([{ code: 'unexpected-character', position: 7 }]);
    expect(result.value.charAt(7 - 1)).toBe('O');
    expect(result.suggestion).toBe('AAB-1204');
  });

  it.each([
    ['AA-B1234', 3],
    ['AAB--1234', 5],
    ['AAB-1234-', 9],
  ])('asks for confirmation when the hyphen is misplaced: %s', (input, position) => {
    expect(invalid(input)).toMatchObject({
      errors: [{ code: 'misplaced-hyphen', position }],
      suggestion: 'AAB-1234',
    });
  });

  it('rejects a CIN', () => {
    expect(invalid('L13100AP1958GOI001674').errors[0].code).toBe('wrong-length');
  });
});
