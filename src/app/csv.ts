import type { ListEntry } from '../domain/list/parseList.ts';

const HEADER = [
  'Line',
  'Original input',
  'Read as',
  'Identifier',
  'Format check (not verified with MCA)',
  'Notes',
  'Suggested fix',
  'Duplicate of line',
  'Listing status',
  'Company type code',
  'Company type',
  'State or registrar code',
  'State',
  'Registrar office',
  'Year of incorporation',
];

/**
 * `originals` holds what was first entered on lines where a suggestion was accepted.
 *
 * The industry code and registration number have no column of their own, because
 * spreadsheets drop their leading zeros. Both are intact inside "Read as".
 */
export function toCsv(
  entries: readonly ListEntry[],
  originals: ReadonlyMap<number, string> = new Map(),
): string {
  const rows = entries.map((entry) => toRow(entry, originals.get(entry.line)));
  return [HEADER, ...rows].map((row) => row.map(toCell).join(',')).join('\r\n');
}

function toRow(entry: ListEntry, original?: string): (string | number | null)[] {
  const { kind, line, result, duplicateOf } = entry;
  const isValid = result.status === 'valid';
  const notes = isValid ? result.warnings : result.errors;
  const cin = entry.kind === 'cin' && entry.result.status === 'valid' ? entry.result.parts : null;

  return [
    line,
    original ?? result.input,
    isValid ? result.value : null,
    kind === 'unknown' ? 'Unknown' : kind.toUpperCase(),
    isValid ? 'Valid format' : 'Invalid',
    notes.map((n) => n.message).join(' '),
    isValid ? null : (result.suggestion ?? null),
    duplicateOf,
    cin && (cin.listing === 'listed' ? 'Listed' : 'Unlisted'),
    cin && cin.companyType.code,
    cin && cin.companyType.name,
    cin && cin.registrar.code,
    cin && (cin.registrar.details?.state ?? null),
    cin && (cin.registrar.details?.office ?? null),
    cin && cin.incorporationYear,
  ];
}

function toCell(value: string | number | null): string {
  if (value === null) return '';
  let text = String(value);
  // Pasted text can start with a character that makes Excel run it as a formula.
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function downloadCsv(
  entries: readonly ListEntry[],
  originals: ReadonlyMap<number, string>,
): void {
  // Excel needs the byte order mark to read UTF-8.
  const blob = new Blob(['\uFEFF', toCsv(entries, originals)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cin-llpin-results.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
