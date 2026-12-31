import type { Change } from './types.ts';

const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;
const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63]/g;
const FULL_WIDTH = /[\uFF01-\uFF5E]/g;

export interface Cleaned {
  readonly value: string;
  readonly changes: readonly Change[];
}

/**
 * Removes noise that cannot alter an identifier's meaning. Anything that would be
 * a guess, such as reading the letter O as zero, is left for the parsers to report.
 */
export function clean(input: string): Cleaned {
  const changes: Change[] = [];
  let value = input;

  const apply = (change: Change, next: string) => {
    if (next !== value) changes.push(change);
    value = next;
  };

  apply('removed-invisible-characters', value.replace(INVISIBLE, ''));
  value = value.trim(); // Surrounding whitespace is not worth reporting.
  apply('removed-spaces', value.replace(/\s+/g, ''));
  apply(
    'converted-full-width',
    value.replace(FULL_WIDTH, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)),
  );
  apply('converted-dash', value.replace(DASHES, '-'));
  // ASCII only: toUpperCase() can turn one character into two, e.g. "ß" into "SS".
  apply('uppercased', value.replace(/[a-z]/g, (c) => c.toUpperCase()));

  return { value, changes };
}
