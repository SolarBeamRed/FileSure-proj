import type { RegistrarCode } from '../domain/reference/registrarCodes.ts';
import type { Change } from '../domain/types.ts';

/** Indian digit grouping: 1,00,000. */
export const formatNumber = (n: number) => n.toLocaleString('en-IN');

export const plural = (n: number, noun: string) => `${formatNumber(n)} ${noun}${n === 1 ? '' : 's'}`;

export const registrarName = ({ state, office }: RegistrarCode) =>
  office ? `${state} (${office})` : state;

export const CHANGE_LABELS: Readonly<Record<Change, string>> = {
  uppercased: 'changed to capital letters',
  'removed-spaces': 'removed spaces',
  'removed-invisible-characters': 'removed invisible characters',
  'converted-full-width': 'converted full-width characters',
  'converted-dash': 'converted a dash to a hyphen',
  'removed-hyphens': 'removed hyphens',
  'added-hyphen': 'added the missing hyphen',
};

const MAX_SHOWN = 160;
/** Keeps a huge pasted line from filling the page. The CSV has the full text. */
export const shorten = (text: string) =>
  text.length <= MAX_SHOWN
    ? text
    : `${text.slice(0, MAX_SHOWN)}… (${formatNumber(text.length)} characters)`;
