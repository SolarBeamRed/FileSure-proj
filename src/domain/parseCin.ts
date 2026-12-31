import { clean } from './clean.ts';
import { COMPANY_TYPES } from './reference/companyTypes.ts';
import { REGISTRAR_CODES, type RegistrarCode } from './reference/registrarCodes.ts';
import { checkSegments, type Segment } from './segments.ts';
import type { Change, ParseError, ParseResult, ParseWarning } from './types.ts';

const SEGMENTS: readonly Segment[] = [
  { name: 'listing status', kind: 'letter', length: 1 },
  { name: 'industry code', kind: 'digit', length: 5 },
  { name: 'state or registrar code', kind: 'letter', length: 2 },
  { name: 'year of incorporation', kind: 'digit', length: 4 },
  { name: 'company type', kind: 'letter', length: 3 },
  { name: 'registration number', kind: 'digit', length: 6 },
];

/** India's first companies legislation dates from 1850. */
const EARLIEST_YEAR = 1850;
/** Used in some real, very old records whose year was not captured. */
const PLACEHOLDER_YEAR = 9999;

export interface CinParts {
  readonly listing: 'listed' | 'unlisted';
  /** Raw digits. Their meaning depends on the NIC edition used, so none is given. */
  readonly industryCode: string;
  /** `details` is null when the code is not recognised. */
  readonly registrar: { readonly code: string; readonly details: RegistrarCode | null };
  /** Null when the CIN carries the 9999 placeholder. */
  readonly incorporationYear: number | null;
  /** `name` is null when the code is not recognised. */
  readonly companyType: { readonly code: string; readonly name: string | null };
  readonly registrationNumber: string;
}

export interface ParseCinOptions {
  /** Latest acceptable year. Defaults to the current year in India. */
  readonly currentYear?: number;
}

export function parseCin(input: string, options: ParseCinOptions = {}): ParseResult<CinParts> {
  const cleaned = clean(input);
  const value = cleaned.value.replaceAll('-', '');
  const changes: Change[] =
    value === cleaned.value ? [...cleaned.changes] : [...cleaned.changes, 'removed-hyphens'];

  const invalid = (first: ParseError, rest: readonly ParseError[] = [], suggestion?: string) => ({
    status: 'invalid' as const,
    input,
    value,
    changes,
    errors: [first, ...rest] as const,
    ...(suggestion ? { suggestion } : {}),
  });

  if (value === '') return invalid({ code: 'empty', message: 'Nothing to check.' });

  const shape = checkSegments('a CIN', value, SEGMENTS);
  const [firstShapeError, ...otherShapeErrors] = shape.errors;
  if (firstShapeError) {
    return invalid(firstShapeError, otherShapeErrors, confidentCorrection(shape.corrected, options));
  }

  const listingLetter = value.charAt(0);
  const industryCode = value.slice(1, 6);
  const registrarCode = value.slice(6, 8);
  const year = Number(value.slice(8, 12));
  const typeCode = value.slice(12, 15);
  const registrationNumber = value.slice(15);

  const errors: ParseError[] = [];
  if (listingLetter !== 'L' && listingLetter !== 'U') {
    errors.push({
      code: 'invalid-listing-status',
      message: `A CIN starts with L (listed) or U (unlisted), but this starts with "${listingLetter}".`,
      position: 1,
    });
  }
  const currentYear = options.currentYear ?? currentYearInIndia();
  if (year !== PLACEHOLDER_YEAR && (year < EARLIEST_YEAR || year > currentYear)) {
    errors.push({
      code: 'invalid-year',
      message:
        year > currentYear
          ? `Year of incorporation ${year} is in the future.`
          : `Year of incorporation ${value.slice(8, 12)} is before ${EARLIEST_YEAR}, when company registration began in India.`,
      position: 9,
    });
  }
  const [firstError, ...otherErrors] = errors;
  if (firstError) return invalid(firstError, otherErrors);

  // Codes and years are deliberately not cross-checked: conversions keep the original
  // year, so a One Person Company from 1994 is genuine.
  const registrar = REGISTRAR_CODES.get(registrarCode) ?? null;
  const companyType = COMPANY_TYPES.get(typeCode) ?? null;

  const warnings: ParseWarning[] = [];
  if (!registrar) {
    warnings.push({
      code: 'unrecognised-registrar-code',
      message: `"${registrarCode}" is not a state or registrar code we recognise. It may be a typing error or a newer code.`,
    });
  } else if (registrar.evidence === 'articles') {
    warnings.push({
      code: 'unconfirmed-registrar-code',
      message: `"${registrarCode}" is reported to mean ${registrar.state}, but we have not confirmed it against a real CIN.`,
    });
  }
  if (!companyType) {
    warnings.push({
      code: 'unrecognised-company-type',
      message: `"${typeCode}" is not a company type code we recognise. It may be a typing error or a newer code.`,
    });
  }
  if (year === PLACEHOLDER_YEAR) {
    warnings.push({
      code: 'placeholder-year',
      message: 'The year is 9999, a placeholder found in some old records. The real year is not in this CIN.',
    });
  }

  return {
    status: 'valid',
    input,
    value,
    changes,
    parts: {
      listing: listingLetter === 'L' ? 'listed' : 'unlisted',
      industryCode,
      registrar: { code: registrarCode, details: registrar },
      incorporationYear: year === PLACEHOLDER_YEAR ? null : year,
      companyType: { code: typeCode, name: companyType },
      registrationNumber,
    },
    warnings,
  };
}

/** Suggests a look-alike fix only if the result is valid and raises no doubts itself. */
function confidentCorrection(
  corrected: string | undefined,
  options: ParseCinOptions,
): string | undefined {
  if (!corrected) return undefined;
  const result = parseCin(corrected, options);
  return result.status === 'valid' && result.warnings.length === 0 ? result.value : undefined;
}

/** India is ahead of UTC, so its new year starts while the UTC year is still the old one. */
export function currentYearInIndia(now: Date = new Date()): number {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  return new Date(now.getTime() + IST_OFFSET_MS).getUTCFullYear();
}
