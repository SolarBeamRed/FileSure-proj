import { describe, expect, it } from 'vitest';
import { parseList } from '../domain/list/parseList.ts';
import { toCsv } from './csv.ts';

const rows = (text: string) =>
  toCsv(parseList(text, { currentYear: 2026 })).split('\r\n').slice(1);

describe('toCsv', () => {
  it('writes a decoded CIN', () => {
    expect(rows('U72900PN2013PTC149003')).toEqual([
      '1,U72900PN2013PTC149003,U72900PN2013PTC149003,CIN,Valid format,,,,Unlisted,PTC,Private limited company,PN,Maharashtra,Pune,2013',
    ]);
  });

  it('keeps the original input next to what it was read as', () => {
    expect(rows('aab1234')[0]).toMatch(/^1,aab1234,AAB-1234,LLPIN,/);
  });

  it('exports the first text entered when a suggestion was accepted', () => {
    const csv = toCsv(parseList('AAB-1204'), new Map([[1, 'AAB-12O4']]));
    expect(csv.split('\r\n')[1]).toMatch(/^1,AAB-12O4,AAB-1204,LLPIN,Valid format,/);
  });

  it('includes errors, suggestions and duplicates', () => {
    const [first, second] = rows('AAB-12O4\nAAB-12O4');
    expect(first).toContain('Invalid');
    expect(first).toContain('AAB-1204');
    expect(second?.split(',').at(-8)).toBe('1');
  });

  it('quotes commas and quotation marks', () => {
    expect(rows('Acme, "Best" Ltd')[0]).toMatch(/^1,"Acme, ""Best"" Ltd",/);
  });

  it.each(['=1+1', '+91 98765', '-5', '@SUM(A1)', '  =1+1'])('stops %j running as a formula', (text) => {
    expect(rows(text)[0]).toContain(`1,'${text},`);
  });

  it('says in the heading that nothing was verified', () => {
    expect(toCsv([])).toContain('not verified with MCA');
  });
});
