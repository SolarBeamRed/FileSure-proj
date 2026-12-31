import { clean } from './clean.ts';
import { checkSegments, type Segment } from './segments.ts';
import type { Change, ParseError, ParseResult } from './types.ts';

const SEGMENTS: readonly Segment[] = [
  { name: 'letter series', kind: 'letter', length: 3 },
  { name: 'number', kind: 'digit', length: 4 },
];
const HYPHEN_INDEX = 3;

/** An LLPIN encodes no state, year or type, so there is nothing more to decode. */
export interface LlpinParts {
  readonly series: string;
  readonly number: string;
}

export function parseLlpin(input: string): ParseResult<LlpinParts> {
  const { value, changes } = clean(input);
  const compact = value.replaceAll('-', '');
  const canonical = withHyphen(compact);

  const invalid = (
    first: ParseError,
    rest: readonly ParseError[] = [],
    suggestion?: string,
  ) => ({
    status: 'invalid' as const,
    input,
    value,
    changes,
    errors: [first, ...rest] as const,
    ...(suggestion ? { suggestion } : {}),
  });

  if (compact === '') return invalid({ code: 'empty', message: 'Nothing to check.' });

  // Report positions as typed, counting any hyphen.
  const positions = Array.from(value).flatMap((char, i) => (char === '-' ? [] : [i + 1]));
  const shape = checkSegments(
    'an LLPIN, not counting the hyphen,',
    compact,
    SEGMENTS,
    (index) => positions[index] ?? index + 1,
  );
  const [firstError, ...otherErrors] = shape.errors;
  if (firstError) {
    return invalid(firstError, otherErrors, shape.corrected && withHyphen(shape.corrected));
  }

  // The hyphen is only punctuation, so leaving it out is harmless. One in the wrong
  // place suggests a typing mistake, so ask the user to confirm.
  if (value !== compact && value !== canonical) {
    return invalid(
      {
        code: 'misplaced-hyphen',
        message: 'The hyphen should come once, after the first three letters.',
        position: firstWrongHyphen(value),
      },
      [],
      canonical,
    );
  }

  const allChanges: Change[] = value === canonical ? [...changes] : [...changes, 'added-hyphen'];
  return {
    status: 'valid',
    input,
    value: canonical,
    changes: allChanges,
    parts: { series: compact.slice(0, HYPHEN_INDEX), number: compact.slice(HYPHEN_INDEX) },
    warnings: [],
  };
}

const withHyphen = (compact: string) =>
  `${compact.slice(0, HYPHEN_INDEX)}-${compact.slice(HYPHEN_INDEX)}`;

function firstWrongHyphen(value: string): number {
  const index = Array.from(value).findIndex((c, i) => c === '-' && i !== HYPHEN_INDEX);
  return index + 1;
}
