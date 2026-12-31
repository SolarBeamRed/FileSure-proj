import type { KeyboardEvent, Ref } from 'react';
import { plural } from '../app/format.ts';
import styles from './InputPanel.module.css';

/** Covers a clean line, clean-up, an error, a warning, a duplicate and a GSTIN. */
export const EXAMPLE = [
  'L13100AP1958GOI001674',
  'u72900 pn2013 ptc149003',
  'AAB-1234',
  'U7220OKA2010PTC096843',
  'U7220KA2010PTC096843',
  'U72200XX2020PTC012345',
  'aab1234',
  '27AAPFU0939F1ZV',
].join('\n');

interface Props {
  ref: Ref<HTMLTextAreaElement>;
  text: string;
  lineCount: number;
  error: string | null;
  isAnalysing: boolean;
  onChange: (text: string) => void;
  onAnalyse: () => void;
  onClear: () => void;
}

export function InputPanel(props: Props) {
  const { ref, text, lineCount, error, isAnalysing, onChange, onAnalyse, onClear } = props;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onAnalyse();
    }
  };

  return (
    <form
      className={styles.panel}
      onSubmit={(event) => {
        event.preventDefault();
        onAnalyse();
      }}
    >
      <div className={styles.top}>
        <label htmlFor="identifiers" className={styles.label}>
          One CIN or LLPIN per line
        </label>
        {text === '' ? (
          <button type="button" className={styles.link} onClick={() => onChange(EXAMPLE)}>
            Try an example
          </button>
        ) : (
          <button type="button" className={styles.link} onClick={onClear}>
            Clear
          </button>
        )}
      </div>

      <textarea
        id="identifiers"
        ref={ref}
        className={styles.input}
        value={text}
        rows={9}
        placeholder={'L13100AP1958GOI001674\nAAB-1234'}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        aria-invalid={error !== null}
        aria-describedby="input-help"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />

      <div className={styles.bottom}>
        <p id="input-help" className={styles.help} role={error ? 'alert' : undefined}>
          {error ? (
            <span className={styles.error}>{error}</span>
          ) : (
            <>
              {lineCount > 0 && <strong>{plural(lineCount, 'line')}. </strong>}
              Your list stays in this browser.
            </>
          )}
        </p>
        <button type="submit" className={styles.analyse} disabled={isAnalysing}>
          {isAnalysing ? 'Analysing…' : 'Analyse'}
        </button>
      </div>
    </form>
  );
}
