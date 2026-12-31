import { CHANGE_LABELS, shorten } from '../app/format.ts';
import type { ListEntry } from '../domain/list/parseList.ts';
import type { InvalidResult } from '../domain/types.ts';
import { CinAnatomy } from './CinAnatomy.tsx';
import styles from './ResultDetails.module.css';

interface Props {
  entry: ListEntry;
  canApplyFix: boolean;
  onApplyFix: (line: number, original: string, suggestion: string) => void;
}

export function ResultDetails({ entry, canApplyFix, onApplyFix }: Props) {
  const { line, result, duplicateOf } = entry;

  return (
    <div className={styles.details}>
      {result.status === 'invalid' ? (
        <>
          <MarkedValue result={result} />
          <ul className={styles.messages}>
            {result.errors.map((error) => (
              <li key={error.message}>{error.message}</li>
            ))}
          </ul>
          {result.suggestion && (
            <div className={styles.fix}>
              <p>
                Did you mean <strong className={styles.mono}>{result.suggestion}</strong>?
              </p>
              <button
                type="button"
                className={styles.fixButton}
                disabled={!canApplyFix}
                onClick={() => onApplyFix(line, result.input, result.suggestion!)}
              >
                Use this in line {line}
              </button>
              {!canApplyFix && <p>Analyse again first, because your list has changed.</p>}
            </div>
          )}
        </>
      ) : (
        <>
          {result.warnings.length > 0 && (
            <ul className={styles.messages}>
              {result.warnings.map((warning) => (
                <li key={warning.code}>{warning.message}</li>
              ))}
            </ul>
          )}
          {entry.kind === 'cin' && entry.result.status === 'valid' && (
            <>
              <CinAnatomy value={result.value} parts={entry.result.parts} />
              <p className={styles.note}>
                This is what the CIN says. A company can get a new CIN if its listing, state or type
                changes.
              </p>
            </>
          )}
          {entry.kind === 'llpin' && (
            <p>
              An LLPIN is only a serial number. It doesn’t say anything about the state, year or type
              of LLP.
            </p>
          )}
        </>
      )}

      {duplicateOf !== null && <p>This repeats line {duplicateOf}, where it first appears.</p>}

      {result.changes.length > 0 && (
        <p className={styles.note}>
          You entered <span className={styles.mono}>{shorten(result.input.trim())}</span>. To read it,
          we {joinWithAnd(result.changes.map((change) => CHANGE_LABELS[change]))}. Your list has not
          been changed.
        </p>
      )}
    </div>
  );
}

const MAX_MARKED_LENGTH = 40;

/** Shows the value with the characters at fault highlighted. */
function MarkedValue({ result }: { result: InvalidResult }) {
  const chars = Array.from(result.value);
  const faulty = new Set(
    result.errors.flatMap(({ code, position }) =>
      // For a part of the wrong length, the position is only where that part starts.
      position && code !== 'wrong-segment-length' ? [position] : [],
    ),
  );
  if (faulty.size === 0 || chars.length > MAX_MARKED_LENGTH) return null;

  return (
    <p className={styles.marked}>
      {chars.map((char, i) =>
        faulty.has(i + 1) ? <mark key={i}>{char}</mark> : <span key={i}>{char}</span>,
      )}
    </p>
  );
}

const joinWithAnd = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
