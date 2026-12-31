import { clean } from '../clean.ts';
import { currentYearInIndia, parseCin, type CinParts, type ParseCinOptions } from '../parseCin.ts';
import { parseLlpin, type LlpinParts } from '../parseLlpin.ts';
import type { InvalidResult, ParseError, ParseResult } from '../types.ts';
import { detectKind, detectOtherIdentifier } from './detectKind.ts';

type Identified =
  | { readonly kind: 'cin'; readonly result: ParseResult<CinParts> }
  | { readonly kind: 'llpin'; readonly result: ParseResult<LlpinParts> }
  | { readonly kind: 'unknown'; readonly result: InvalidResult };

/** One non-blank line. The text exactly as pasted is in `result.input`. */
export type ListEntry = Identified & {
  /** 1-based line number in the pasted text, counting blank lines. */
  readonly line: number;
  /** Line number of the first occurrence, or null if this is it. */
  readonly duplicateOf: number | null;
};

export const LINE_BREAK = /\r\n|[\n\r\u2028\u2029]/;

/** Parses pasted text holding one CIN or LLPIN per line. Blank lines are skipped. */
export function parseList(text: string, options: ParseCinOptions = {}): ListEntry[] {
  const currentYear = options.currentYear ?? currentYearInIndia();
  const firstLineByValue = new Map<string, number>();
  const entries: ListEntry[] = [];

  for (const [index, input] of text.split(LINE_BREAK).entries()) {
    const cleaned = clean(input).value;
    if (cleaned === '') continue;

    const line = index + 1;
    const identified = identify(input, cleaned, { currentYear });
    // Compares the cleaned value, so case, spacing and hyphens do not hide a repeat.
    const { value } = identified.result;
    const duplicateOf = firstLineByValue.get(value) ?? null;
    if (duplicateOf === null) firstLineByValue.set(value, line);

    entries.push({ ...identified, line, duplicateOf });
  }
  return entries;
}

function identify(input: string, cleaned: string, options: ParseCinOptions): Identified {
  const wholeLine = parseIfValid(input, options);
  if (wholeLine) return wholeLine;

  const unknown = (error: ParseError, suggestion?: string): Identified => ({
    kind: 'unknown',
    result: {
      status: 'invalid',
      input,
      value: cleaned,
      changes: [],
      errors: [error],
      ...(suggestion ? { suggestion } : {}),
    },
  });

  const [found, another] = findEmbedded(input, options);
  if (found && another) {
    return unknown({
      code: 'multiple-identifiers',
      message: 'This line has more than one identifier. Put each one on its own line.',
    });
  }
  if (found) {
    return unknown(
      {
        code: 'extra-text',
        message: `This line has other text around ${found.kind === 'cin' ? 'a CIN' : 'an LLPIN'}. Keep only the identifier.`,
      },
      found.result.value,
    );
  }

  const other = detectOtherIdentifier(cleaned);
  if (other) {
    return unknown({
      code: 'other-identifier',
      message: `This looks like ${other}, not a CIN or LLPIN.`,
    });
  }

  switch (detectKind(cleaned)) {
    case 'cin':
      return { kind: 'cin', result: parseCin(input, options) };
    case 'llpin':
      return { kind: 'llpin', result: parseLlpin(input) };
    case null:
      return unknown({
        code: 'unrecognised',
        message:
          'This does not look like a CIN or LLPIN. A CIN has 21 letters and digits, starting with L or U. ' +
          'An LLPIN has 3 letters, a hyphen and 4 digits, like AAB-1234.',
      });
  }
}

/** The two formats have different lengths, so at most one parser can accept a value. */
function parseIfValid(input: string, options: ParseCinOptions): Identified | null {
  const cin = parseCin(input, options);
  if (cin.status === 'valid') return { kind: 'cin', result: cin };
  const llpin = parseLlpin(input);
  if (llpin.status === 'valid') return { kind: 'llpin', result: llpin };
  return null;
}

/** "AAB-1234". Skipping shorter words keeps lists full of ordinary text fast. */
const SHORTEST_EMBEDDED = 8;

/** Finds up to two complete identifiers sitting among other text on a line. */
function findEmbedded(input: string, options: ParseCinOptions): Identified[] {
  const found: Identified[] = [];
  for (const token of input.split(/[\s,;:|/"'()[\]]+/)) {
    if (token.length < SHORTEST_EMBEDDED) continue;
    const identified = parseIfValid(token, options);
    if (!identified) continue;
    // Part of a CIN typed with spaces, such as "PTC0968", can pass as an LLPIN
    // without a hyphen. Among other text, insist on the hyphen.
    if (identified.kind === 'llpin' && identified.result.changes.includes('added-hyphen')) continue;
    found.push(identified);
    if (found.length === 2) break;
  }
  return found;
}
