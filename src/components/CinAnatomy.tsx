import { registrarName } from '../app/format.ts';
import type { CinParts } from '../domain/parseCin.ts';
import styles from './CinAnatomy.module.css';

/** The CIN pulled apart in order, each piece above what it means. */
export function CinAnatomy({ value, parts }: { value: string; parts: CinParts }) {
  const { registrar, companyType, incorporationYear } = parts;
  const pieces = [
    {
      code: value.slice(0, 1),
      label: 'Listing status',
      meaning: parts.listing === 'listed' ? 'Listed' : 'Unlisted',
    },
    { code: parts.industryCode, label: 'Industry code', meaning: 'Shown as written' },
    {
      code: registrar.code,
      label: 'State or registrar',
      meaning: registrar.details ? registrarName(registrar.details) : 'Not recognised',
      isUnknown: !registrar.details,
    },
    {
      code: value.slice(8, 12),
      label: 'Incorporated',
      meaning: incorporationYear === null ? 'Year not recorded' : String(incorporationYear),
    },
    {
      code: companyType.code,
      label: 'Company type',
      meaning: companyType.name ?? 'Not recognised',
      isUnknown: !companyType.name,
    },
    { code: parts.registrationNumber, label: 'Registration number', meaning: 'Given by the registrar' },
  ];

  return (
    <dl className={styles.anatomy}>
      {pieces.map(({ code, label, meaning, isUnknown }) => (
        <div key={label} className={isUnknown ? `${styles.piece} ${styles.unknown}` : styles.piece}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.code}>{code}</dd>
          <dd className={styles.meaning}>{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
