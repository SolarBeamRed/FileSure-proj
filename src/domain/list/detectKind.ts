/**
 * Guesses which identifier a malformed line was meant to be, so the right parser can
 * explain what is wrong. Well-formed lines never reach this: the parsers settle those.
 *
 * Expects text already passed through clean().
 */
export function detectKind(cleaned: string): 'cin' | 'llpin' | null {
  const compact = cleaned.replaceAll('-', '');
  const letters = compact.match(/[A-Z]/g)?.length ?? 0;
  const digits = compact.match(/[0-9]/g)?.length ?? 0;

  const startsLikeCin = /^[LU][0-9]{4}/.test(compact);
  const hasCinMiddle = /[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{3}/.test(compact);
  const isRoughlyCinSized =
    compact.length >= 17 && compact.length <= 25 && letters >= 3 && digits >= 8;
  if (startsLikeCin || hasCinMiddle || isRoughlyCinSized) return 'cin';

  const isLettersThenDigits = /^[A-Z]{2,4}[0-9]{3,5}$/.test(compact);
  const isHyphenated =
    /^[A-Z0-9]{2,4}-[A-Z0-9]{3,5}$/.test(cleaned) && letters >= 2 && digits >= 2;
  const isOneCharacterOff = compact.length === 7 && llpinMatches(compact) >= 6;
  if (isLettersThenDigits || isHyphenated || isOneCharacterOff) return 'llpin';

  return null;
}

const llpinMatches = (compact: string) =>
  Array.from(compact).filter((c, i) => (i < 3 ? /[A-Z]/ : /[0-9]/).test(c)).length;

const OTHER_IDENTIFIERS: readonly (readonly [name: string, pattern: RegExp])[] = [
  ['a GSTIN (GST number)', /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/],
  ['a PAN (income tax number)', /^[A-Z]{5}[0-9]{4}[A-Z]$/],
  ['an FCRN (foreign company number)', /^F[0-9]{5}$/],
];

/** Names another common identifier that the text has the shape of, if any. */
export function detectOtherIdentifier(cleaned: string): string | null {
  return OTHER_IDENTIFIERS.find(([, pattern]) => pattern.test(cleaned))?.[0] ?? null;
}
