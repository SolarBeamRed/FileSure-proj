import { useMemo, useRef, useState } from 'react';
import { InputPanel } from '../components/InputPanel.tsx';
import { Introduction } from '../components/Introduction.tsx';
import { Results } from '../components/Results.tsx';
import { Toast } from '../components/Toast.tsx';
import { LINE_BREAK, parseList, type ListEntry } from '../domain/list/parseList.ts';
import styles from './App.module.css';
import { formatNumber, shorten } from './format.ts';
import { replaceLine } from './replaceLine.ts';

export const MAX_LINES = 50_000;
/** Above this, let the button show "Analysing" before the work blocks the page. */
const SHOW_PROGRESS_ABOVE = 2_000;

interface Analysis {
  readonly text: string;
  readonly entries: readonly ListEntry[];
  /** What the user first entered on lines where they accepted a suggestion. */
  readonly originals: ReadonlyMap<number, string>;
  /** Changes on each Analyse, not on a fix, so fixing keeps the filter and page. */
  readonly run: number;
}

interface Notice {
  readonly message: string;
  readonly takeFocus: boolean;
  readonly undo: () => void;
}

export function App() {
  const [text, setText] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const lineCount = useMemo(
    () => text.split(LINE_BREAK).filter((line) => line.trim() !== '').length,
    [text],
  );
  const isStale = analysis !== null && analysis.text !== text;

  const changeText = (next: string) => {
    setText(next);
    setError(null);
  };

  const run = (nextText: string) => {
    setAnalysis((previous) => ({
      text: nextText,
      entries: parseList(nextText),
      originals: new Map(),
      run: (previous?.run ?? 0) + 1,
    }));
    setIsAnalysing(false);
  };

  const analyse = () => {
    if (isAnalysing) return;
    setNotice(null);
    const problem =
      lineCount === 0
        ? 'Paste at least one CIN or LLPIN to analyse.'
        : lineCount > MAX_LINES
          ? `This list has ${formatNumber(lineCount)} lines. Analyse up to ${formatNumber(MAX_LINES)} at a time.`
          : null;
    setError(problem);
    if (problem) {
      inputRef.current?.focus();
      return;
    }
    if (lineCount <= SHOW_PROGRESS_ABOVE) {
      run(text);
    } else {
      setIsAnalysing(true);
      setTimeout(() => run(text), 30);
    }
  };

  /** Edits the pasted list itself and refreshes the results in place. */
  const editLine = (
    source: string,
    line: number,
    from: string,
    to: string,
    originals: ReadonlyMap<number, string>,
  ): string | null => {
    const next = replaceLine(source, line, from, to);
    if (next === null) return null;
    changeText(next);
    setAnalysis(
      (previous) => previous && { ...previous, text: next, entries: parseList(next), originals },
    );
    return next;
  };

  const applyFix = (line: number, original: string, suggestion: string) => {
    const before = analysis?.originals ?? new Map<number, string>();
    const after = new Map(before).set(line, original);
    const fixed = editLine(text, line, original, suggestion, after);
    if (fixed === null) return;
    setNotice({
      message: `Line ${line} changed from “${shorten(original.trim())}” to “${suggestion}”.`,
      takeFocus: true,
      undo: () => {
        editLine(fixed, line, suggestion, original, before);
        setNotice(null);
      },
    });
  };

  const clear = () => {
    const previous = { text, analysis };
    changeText('');
    setAnalysis(null);
    setNotice({
      message: 'List cleared.',
      takeFocus: false,
      undo: () => {
        setText(previous.text);
        setAnalysis(previous.analysis);
        setNotice(null);
      },
    });
    inputRef.current?.focus();
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.container}>
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span className={styles.name}>CIN &amp; LLPIN Checker</span>
        </div>
      </header>

      <main>
        <section className={styles.band}>
          <div className={styles.container}>
            <h1 className={styles.heading}>Check a list of CINs and LLPINs</h1>
            <p className={styles.lead}>
              See what each number says about the company, and exactly what to fix when one is wrong.
            </p>
            <InputPanel
              ref={inputRef}
              text={text}
              lineCount={lineCount}
              error={error}
              isAnalysing={isAnalysing}
              onChange={(next) => {
                changeText(next);
                // Undo restores one known state, so it must not outlive a manual edit.
                setNotice(null);
              }}
              onAnalyse={analyse}
              onClear={clear}
            />
          </div>
        </section>

        <div className={styles.container}>
          {analysis ? (
            <Results
              key={analysis.run}
              entries={analysis.entries}
              originals={analysis.originals}
              isStale={isStale}
              onApplyFix={applyFix}
            />
          ) : (
            <Introduction />
          )}
        </div>
      </main>

      {notice && (
        <Toast
          key={notice.message}
          message={notice.message}
          takeFocus={notice.takeFocus}
          onUndo={notice.undo}
          onDismiss={() => setNotice(null)}
        />
      )}
    </>
  );
}
