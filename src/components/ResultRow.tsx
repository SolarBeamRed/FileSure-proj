import { useId, useState } from 'react';
import { registrarName, shorten } from '../app/format.ts';
import type { ListEntry } from '../domain/list/parseList.ts';
import { ResultDetails } from './ResultDetails.tsx';
import styles from './ResultRow.module.css';

interface Props {
  entry: ListEntry;
  /** The original text, if the user has replaced it with a suggestion. */
  replaced: string | undefined;
  canApplyFix: boolean;
  onApplyFix: (line: number, original: string, suggestion: string) => void;
}

export function ResultRow({ entry, replaced, canApplyFix, onApplyFix }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();
  const { line, result, duplicateOf } = entry;
  const original = result.input.trim();

  return (
    <li className={styles.row}>
      <button
        type="button"
        className={styles.summary}
        aria-expanded={isOpen}
        aria-controls={detailsId}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={styles.line}>
          <span className={styles.lineWord}>Line</span> {line}
        </span>{' '}

        <span className={styles.identifier}>
          <span className={styles.original}>{shorten(original)}</span>{' '}
          {replaced !== undefined && (
            <span className={styles.readAs}>
              You first entered <span className={styles.mono}>{shorten(replaced.trim())}</span>
            </span>
          )}
          {result.status === 'valid' && result.value !== original && (
            <span className={styles.readAs}>
              Read as <span className={styles.mono}>{result.value}</span>
            </span>
          )}
        </span>{' '}
        <span className={styles.badges}>
          {result.status === 'valid' ? (
            <span className={`${styles.badge} ${styles.good}`}>
              <Icon path="M3.5 8.5l3 3 6-7" /> Valid{' '}
            </span>
          ) : (
            <span className={`${styles.badge} ${styles.bad}`}>
              <Icon path="M4 4l8 8M12 4l-8 8" /> Invalid{' '}
            </span>
          )}
          {result.status === 'valid' && result.warnings.length > 0 && (
            <span className={`${styles.badge} ${styles.caution}`}>
              <Icon path="M8 3v6M8 12.5v.5" /> To check{' '}
            </span>
          )}
          {duplicateOf !== null && (
            <span className={`${styles.badge} ${styles.neutral}`}>Same as line {duplicateOf}</span>
          )}
        </span>{' '}
        <Facts entry={entry} />

        <svg className={styles.chevron} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div id={detailsId} hidden={!isOpen}>
        {isOpen && (
          <ResultDetails entry={entry} canApplyFix={canApplyFix} onApplyFix={onApplyFix} />
        )}
      </div>
    </li>
  );
}

function Facts({ entry }: { entry: ListEntry }) {
  if (entry.result.status === 'invalid') {
    const { errors } = entry.result;
    // After a wrong total length, the next error says which part is at fault.
    const main = errors[0].code === 'wrong-length' && errors[1] ? errors[1] : errors[0];
    return <span className={styles.problem}>{main.message}</span>;
  }
  if (entry.kind !== 'cin' || entry.result.status !== 'valid') {
    return <span className={styles.problem}>Limited liability partnership</span>;
  }
  const { companyType, listing, registrar, incorporationYear } = entry.result.parts;
  return (
    <span className={styles.facts}>
      <Fact label="Type">{companyType.name ?? `Unknown code ${companyType.code}`}</Fact>
      <Fact label="Listing">{listing === 'listed' ? 'Listed' : 'Unlisted'}</Fact>
      <Fact label="State">
        {registrar.details ? registrarName(registrar.details) : `Unknown code ${registrar.code}`}
      </Fact>
      <Fact label="Year">{incorporationYear ?? 'Unknown'}</Fact>
    </span>
  );
}

const Fact = ({ label, children }: { label: string; children: string | number }) => (
  <span className={styles.fact}>
    <span className={styles.factLabel}>{label}:</span> {children}{' '}
  </span>
);

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
