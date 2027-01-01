/**
 * Characters 7-8 of a CIN.
 *
 * These identify a registrar's series, not simply a state: Maharashtra alone has
 * MH, PN, MR and ME. They differ from postal, vehicle and GST state codes.
 *
 * Add a code only with evidence recorded in docs/engineering-notes.md.
 */

/**
 * - `dataset`: counted in the government Company Master Data (to March 2015)
 * - `examples`: seen in individual CINs issued later
 * - `articles`: only listed in secondary articles; no real CIN found
 */
export type Evidence = 'dataset' | 'examples' | 'articles' | "official";

export interface RegistrarCode {
  readonly state: string;
  /** Set only when the code belongs to one registrar office within the state. */
  readonly office?: string;
  readonly evidence: Evidence;
}

export const REGISTRAR_CODES: ReadonlyMap<string, RegistrarCode> = new Map<string, RegistrarCode>([
  ['AN', { state: 'Andaman and Nicobar Islands', evidence: 'dataset' }],
  ['AP', { state: 'Andhra Pradesh', evidence: 'dataset' }],
  ['AR', { state: 'Arunachal Pradesh', evidence: 'dataset' }],
  ['AS', { state: 'Assam', evidence: 'dataset' }],
  ['BR', { state: 'Bihar', evidence: 'dataset' }],
  ['CH', { state: 'Chandigarh', evidence: 'dataset' }],
  ['CT', { state: 'Chhattisgarh', evidence: 'dataset' }],
  ['DD', { state: 'Daman and Diu', evidence: 'dataset' }],
  ['DL', { state: 'Delhi', evidence: 'dataset' }],
  ['DN', { state: 'Dadra and Nagar Haveli', evidence: 'dataset' }],
  ['GA', { state: 'Goa', evidence: 'dataset' }],
  ['GJ', { state: 'Gujarat', evidence: 'dataset' }],
  ['HP', { state: 'Himachal Pradesh', evidence: 'dataset' }],
  ['HR', { state: 'Haryana', evidence: 'dataset' }],
  ['JH', { state: 'Jharkhand', evidence: 'dataset' }],
  ['JK', { state: 'Jammu and Kashmir', evidence: 'dataset' }],
  ['KA', { state: 'Karnataka', evidence: 'dataset' }],
  ['KL', { state: 'Kerala', evidence: 'dataset' }],
  ['LD', { state: 'Lakshadweep', evidence: 'dataset' }],
  ['MH', { state: 'Maharashtra', evidence: 'dataset' }],
  ['ML', { state: 'Meghalaya', evidence: 'dataset' }],
  ['MN', { state: 'Manipur', evidence: 'dataset' }],
  ['MP', { state: 'Madhya Pradesh', evidence: 'dataset' }],
  ['MZ', { state: 'Mizoram', evidence: 'dataset' }],
  ['NL', { state: 'Nagaland', evidence: 'dataset' }],
  ['OR', { state: 'Odisha', evidence: 'dataset' }],
  ['PB', { state: 'Punjab', evidence: 'dataset' }],
  ['PN', { state: 'Maharashtra', office: 'Pune', evidence: 'dataset' }],
  ['PY', { state: 'Puducherry', evidence: 'dataset' }],
  ['RJ', { state: 'Rajasthan', evidence: 'dataset' }],
  ['TG', { state: 'Telangana', evidence: 'dataset' }],
  ['TN', { state: 'Tamil Nadu', evidence: 'dataset' }],
  ['TR', { state: 'Tripura', evidence: 'dataset' }],
  ['TZ', { state: 'Tamil Nadu', office: 'Coimbatore', evidence: 'dataset' }],
  ['UP', { state: 'Uttar Pradesh', evidence: 'dataset' }],
  ['UR', { state: 'Uttarakhand', evidence: 'dataset' }],
  ['WB', { state: 'West Bengal', evidence: 'dataset' }],

  // Later codes for states that already had one, and for Ladakh.
  ['LH', { state: 'Ladakh', evidence: 'examples' }],
  ['OD', { state: 'Odisha', evidence: 'examples' }],
  ['TS', { state: 'Telangana', evidence: 'examples' }],
  ['UT', { state: 'Uttarakhand', evidence: 'examples' }],

  // Registrar offices added in the February 2026 reorganisation.
  ['DC', { state: 'Delhi', office: 'Delhi II', evidence: 'examples' }],
  ['ME', { state: 'Maharashtra', office: 'Nagpur', evidence: 'examples' }],
  ['MR', { state: 'Maharashtra', office: 'Navi Mumbai (Mumbai II)', evidence: 'examples' }],
  ['UW', { state: 'Uttar Pradesh', office: 'Noida (Uttar Pradesh II)', evidence: 'examples' }],
  ['WR', { state: 'West Bengal', office: 'Kolkata II', evidence: 'examples' }],

  ['SK', { state: 'Sikkim', evidence: 'official' }],
]);
