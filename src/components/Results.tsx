import { useEffect, useMemo, useRef, useState } from 'react';
import { downloadCsv } from '../app/csv.ts';
import { formatNumber } from '../app/format.ts';
import { countEntries, filterEntries, type Filter } from '../app/summary.ts';
import type { ListEntry } from '../domain/list/parseList.ts';
import { ResultRow } from './ResultRow.tsx';
import styles from './Results.module.css';

export const PAGE_SIZE = 50;

const FILTERS: readonly { id: Filter; label: string; empty: string }[] = [
  { id: 'all', label: 'All', empty: '' },
  { id: 'valid', label: 'Valid', empty: 'No line has a valid format yet. Open a line to see what to fix.' },
  { id: 'invalid', label: 'Invalid', empty: 'Nothing to fix. Every line has a valid format.' },
  { id: 'check', label: 'To check', empty: 'Nothing to check. No valid line has an unusual code or year.' },
  { id: 'duplicate', label: 'Duplicates', empty: 'No duplicates. Every line is different.' },
];

interface Props {
  entries: readonly ListEntry[];
  originals: ReadonlyMap<number, string>;
  isStale: boolean;
  onApplyFix: (line: number, original: string, suggestion: string) => void;
}

export function Results({ entries, originals, isStale, onApplyFix }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [requestedPage, setPage] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => countEntries(entries), [entries]);
  const shown = useMemo(() => filterEntries(entries, filter), [entries, filter]);

  // Applying a fix can remove the last row of the last page.
  const lastPage = Math.max(0, Math.ceil(shown.length / PAGE_SIZE) - 1);
  const page = Math.min(requestedPage, lastPage);
  const start = page * PAGE_SIZE;
  const rows = shown.slice(start, start + PAGE_SIZE);

  // This component is remounted for each analysis, so this runs once per Analyse.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'start' });
  }, []);

  const goToPage = (next: number) => {
    setPage(next);
    listRef.current?.focus({ preventScroll: true });
    listRef.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <section className={styles.results} aria-labelledby="results-heading">
      <div className={styles.top}>
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className={styles.heading}>
          Results
        </h2>
        <button type="button" className={styles.secondary} onClick={() => downloadCsv(entries, originals)}>
          Download all as CSV
        </button>
      </div>

      {isStale && (
        <p className={styles.stale} role="status">
          Your list has changed since these results. Analyse again to update them.
        </p>
      )}

      <dl className={styles.counts}>
        <div>
          <dt>Total</dt>
          <dd>{formatNumber(counts.all)}</dd>
        </div>
        <div className={styles.valid}>
          <dt>Valid format</dt>
          <dd>{formatNumber(counts.valid)}</dd>
        </div>
        <div className={styles.invalid}>
          <dt>Invalid</dt>
          <dd>{formatNumber(counts.invalid)}</dd>
        </div>
      </dl>

      <p className={styles.scope}>
        This checks the format only. It doesn’t look anything up in MCA records, so a valid format
        isn’t proof that a company or LLP exists. Confirm on{' '}
        <a href="https://www.mca.gov.in" target="_blank" rel="noreferrer">
          mca.gov.in
        </a>
        .
      </p>

      <div className={styles.filters} role="group" aria-label="Filter results">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={styles.filter}
            aria-pressed={filter === id}
            onClick={() => {
              setFilter(id);
              setPage(0);
            }}
          >
            {label} <span className={styles.filterCount}>{formatNumber(counts[id])}</span>
          </button>
        ))}
      </div>

      <div ref={listRef} tabIndex={-1} className={styles.list}>
        {rows.length === 0 ? (
          <p className={styles.empty}>{FILTERS.find((f) => f.id === filter)?.empty}</p>
        ) : (
          <>
            <div className={styles.columns} aria-hidden="true">
              <span>Line</span>
              <span>As you entered it</span>
              <span>Result</span>
              <span>Type</span>
              <span>Listing</span>
              <span>State</span>
              <span>Year</span>
            </div>
            <ul>
              {rows.map((entry) => (
                <ResultRow
                  key={entry.line}
                  entry={entry}
                  replaced={originals.get(entry.line)}
                  canApplyFix={!isStale}
                  onApplyFix={onApplyFix}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      {shown.length > PAGE_SIZE && (
        <nav className={styles.pager} aria-label="Result pages">
          <button
            type="button"
            className={styles.secondary}
            disabled={page === 0}
            onClick={() => goToPage(page - 1)}
          >
            Previous
          </button>
          <span>
            {formatNumber(start + 1)} to {formatNumber(start + rows.length)} of{' '}
            {formatNumber(shown.length)}
          </span>
          <button
            type="button"
            className={styles.secondary}
            disabled={page === lastPage}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
