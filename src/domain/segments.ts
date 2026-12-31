import type { ParseError } from './types.ts';

export interface Segment {
  readonly name: string;
  readonly kind: 'letter' | 'digit';
  readonly length: number;
}

const MAX_CHARACTER_ERRORS = 3;

const LETTER_TO_DIGIT: Readonly<Record<string, string>> = {
  O: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', B: '8',
};
const DIGIT_TO_LETTER: Readonly<Record<string, string>> = {
  '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '8': 'B',
};

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
const isKind = (char: string, kind: Segment['kind']) =>
  kind === 'letter' ? /^[A-Z]$/.test(char) : /^[0-9]$/.test(char);

export interface SegmentCheck {
  readonly errors: ParseError[];
  /** The value with look-alikes swapped, when that alone would fix its shape. */
  readonly corrected?: string;
}

/**
 * Checks a value against a fixed layout of letter and digit segments, and picks the
 * simplest explanation when it does not fit.
 *
 * `positionOf` maps an index in `value` to the 1-based position shown to the user, for
 * callers that removed punctuation first.
 */
export function checkSegments(
  label: string,
  value: string,
  segments: readonly Segment[],
  positionOf: (index: number) => number = (index) => index + 1,
): SegmentCheck {
  const chars = Array.from(value);
  const expected = segments.flatMap((s) => Array<Segment>(s.length).fill(s));
  const runs = segmentLengthErrors(value, segments, positionOf);

  if (chars.length !== expected.length) {
    const difference = Math.abs(chars.length - expected.length);
    const lengthError: ParseError = {
      code: 'wrong-length',
      message:
        `Has ${plural(chars.length, 'character')}; ${label} has ${expected.length} ` +
        `(${difference} ${chars.length < expected.length ? 'missing' : 'too many'}).`,
    };
    return { errors: [lengthError, ...(runs ?? foreignCharacterErrors(chars, positionOf))] };
  }

  const mismatches: ParseError[] = [];
  let allLookAlikes = true;
  const corrected = chars.map((char, i) => {
    const segment = expected[i]!;
    if (isKind(char, segment.kind)) return char;
    const lookAlike = (segment.kind === 'digit' ? LETTER_TO_DIGIT : DIGIT_TO_LETTER)[char];
    if (!lookAlike) allLookAlikes = false;
    mismatches.push({
      code: 'unexpected-character',
      message:
        `Character ${positionOf(i)} should be a ${segment.kind} (${segment.name}), but is ${describe(char)}.` +
        (lookAlike ? ` Did you mean "${lookAlike}"?` : ''),
      position: positionOf(i),
    });
    return lookAlike ?? char;
  });

  if (mismatches.length === 0) return { errors: [] };
  if (allLookAlikes) return { errors: mismatches, corrected: corrected.join('') };

  // One segment short and another long also gives the right total length.
  return { errors: runs && runs.length <= mismatches.length ? runs : mismatches };
}

/**
 * When the value has the right sequence of letter and digit groups, says which groups
 * have the wrong size. Returns undefined when the groups do not line up.
 */
function segmentLengthErrors(
  value: string,
  segments: readonly Segment[],
  positionOf: (index: number) => number,
): ParseError[] | undefined {
  const groups = Array.from(value.matchAll(/[A-Z]+|[0-9]+|[^A-Z0-9]+/g));
  if (groups.length !== segments.length) return undefined;

  const errors: ParseError[] = [];
  for (const [i, segment] of segments.entries()) {
    const group = groups[i]!;
    const text = group[0];
    if (!isKind(text.charAt(0), segment.kind)) return undefined;
    if (text.length !== segment.length) {
      errors.push({
        code: 'wrong-segment-length',
        message: `${capitalise(segment.name)} has ${plural(text.length, segment.kind)}, expected ${segment.length}.`,
        position: positionOf(group.index),
      });
    }
  }
  return errors;
}

function foreignCharacterErrors(
  chars: readonly string[],
  positionOf: (index: number) => number,
): ParseError[] {
  const errors: ParseError[] = [];
  for (const [i, char] of chars.entries()) {
    if (errors.length === MAX_CHARACTER_ERRORS) break;
    if (/^[A-Z0-9]$/.test(char)) continue;
    errors.push({
      code: 'unexpected-character',
      message: `Character ${positionOf(i)} is ${describe(char)}. Only letters and digits are allowed.`,
      position: positionOf(i),
    });
  }
  return errors;
}

function describe(char: string): string {
  // Cyrillic "А" and similar look identical to Latin letters.
  return /\p{L}/u.test(char) && !/[A-Z]/.test(char)
    ? `"${char}", which is not an English letter`
    : `"${char}"`;
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
