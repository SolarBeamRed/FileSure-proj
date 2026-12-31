import { LINE_BREAK } from '../domain/list/parseList.ts';

/**
 * Replaces one line, leaving every other character alone. Returns null if the line no
 * longer reads as expected, so an edit is never applied to the wrong text.
 */
export function replaceLine(
  text: string,
  line: number,
  expected: string,
  replacement: string,
): string | null {
  // The capturing group keeps line breaks, at odd indexes.
  const pieces = text.split(new RegExp(`(${LINE_BREAK.source})`));
  const index = (line - 1) * 2;
  if (pieces[index] !== expected) return null;
  pieces[index] = replacement;
  return pieces.join('');
}
