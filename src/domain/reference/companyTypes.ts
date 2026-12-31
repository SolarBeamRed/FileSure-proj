/**
 * Characters 13-15 of a CIN.
 *
 * Meanings come from the class and sub-category columns of the government Company
 * Master Data, not from articles. In particular FLC is a public subsidiary of a
 * foreign company, not a "Financial Lease Company". See docs/engineering-notes.md.
 */
export const COMPANY_TYPES: ReadonlyMap<string, string> = new Map([
  ['FLC', 'Public company, subsidiary of a foreign company'],
  ['FTC', 'Private company, subsidiary of a foreign company'],
  ['GAP', 'Public guarantee and association company'],
  ['GAT', 'Private guarantee and association company'],
  ['GOI', 'Union government company'],
  ['NPL', 'Not-for-profit company (Section 8, formerly Section 25)'],
  ['OPC', 'One Person Company'],
  ['PLC', 'Public limited company'],
  ['PTC', 'Private limited company'],
  ['SGC', 'State government company'],
  ['ULL', 'Public unlimited company'],
  ['ULT', 'Private unlimited company'],
]);
