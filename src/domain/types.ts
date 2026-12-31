/** Harmless clean-up applied before parsing, so the UI can show what changed. */
export type Change =
  | 'uppercased'
  | 'removed-spaces'
  | 'removed-invisible-characters'
  | 'converted-full-width'
  | 'converted-dash'
  | 'removed-hyphens'
  | 'added-hyphen';

export type ErrorCode =
  | 'empty'
  | 'wrong-length'
  | 'wrong-segment-length'
  | 'unexpected-character'
  | 'invalid-listing-status'
  | 'misplaced-hyphen'
  // Raised for a line in a list, before or instead of a specific parser.
  | 'unrecognised'
  | 'other-identifier'
  | 'multiple-identifiers'
  | 'extra-text';

export interface ParseError {
  readonly code: ErrorCode;
  /** Plain-language explanation, ready to show. */
  readonly message: string;
  /** 1-based position in the result's `value`. */
  readonly position?: number;
}

export type WarningCode =
  | 'unrecognised-registrar-code'
  | 'unconfirmed-registrar-code'
  | 'unrecognised-company-type'
  | 'placeholder-year'
  | 'future-year'
  | 'very-early-year';

export interface ParseWarning {
  readonly code: WarningCode;
  readonly message: string;
}

/**
 * `valid` describes the format only. It never means the entity exists or is active.
 * A valid result can still carry warnings.
 */
export interface ValidResult<Parts> {
  readonly status: 'valid';
  readonly input: string;
  /** Canonical form. */
  readonly value: string;
  readonly changes: readonly Change[];
  readonly parts: Parts;
  readonly warnings: readonly ParseWarning[];
}

export interface InvalidResult {
  readonly status: 'invalid';
  readonly input: string;
  /** Cleaned input; error positions refer to this. */
  readonly value: string;
  readonly changes: readonly Change[];
  readonly errors: readonly [ParseError, ...ParseError[]];
  /** A likely correction for the user to confirm. Never applied automatically. */
  readonly suggestion?: string;
}

export type ParseResult<Parts> = ValidResult<Parts> | InvalidResult;
