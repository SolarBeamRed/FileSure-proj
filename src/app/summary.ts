import type { ListEntry } from '../domain/list/parseList.ts';

export type Filter = 'all' | 'valid' | 'invalid' | 'check' | 'duplicate';

const MATCHES: Readonly<Record<Filter, (entry: ListEntry) => boolean>> = {
  all: () => true,
  valid: ({ result }) => result.status === 'valid',
  invalid: ({ result }) => result.status === 'invalid',
  // These two overlap with valid and invalid, so valid + invalid is always the total.
  check: ({ result }) => result.status === 'valid' && result.warnings.length > 0,
  duplicate: ({ duplicateOf }) => duplicateOf !== null,
};

export const filterEntries = (entries: readonly ListEntry[], filter: Filter) =>
  entries.filter(MATCHES[filter]);

export function countEntries(entries: readonly ListEntry[]): Record<Filter, number> {
  const count = (filter: Filter) => filterEntries(entries, filter).length;
  return {
    all: count('all'),
    valid: count('valid'),
    invalid: count('invalid'),
    check: count('check'),
    duplicate: count('duplicate'),
  };
}
