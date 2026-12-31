import { parseCin } from '../domain/parseCin.ts';
import { CinAnatomy } from './CinAnatomy.tsx';
import styles from './Introduction.module.css';

const EXAMPLE_CIN = parseCin('L13100AP1958GOI001674');

/** Shown before the first analysis. */
export function Introduction() {
  return (
    <section className={styles.introduction}>
      <h2 className={styles.heading}>Your results will appear here</h2>
      <p>Every CIN is broken down like this one, which belongs to NMDC Limited.</p>
      <div className={styles.example}>
        {EXAMPLE_CIN.status === 'valid' && (
          <CinAnatomy value={EXAMPLE_CIN.value} parts={EXAMPLE_CIN.parts} />
        )}
      </div>
      <p>
        An LLPIN, such as AAB-1234, is only a serial number. It doesn’t say anything about the state,
        year or type of LLP.
      </p>
    </section>
  );
}
