// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App, MAX_LINES } from './App.tsx';

const NMDC = 'L13100AP1958GOI001674'; // real

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn(); // Not implemented by jsdom.
});
afterEach(cleanup);

const input = () => screen.getByLabelText<HTMLTextAreaElement>(/one cin or llpin per line/i);
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const row = (line: number) => button(new RegExp(`^Line ${line}\\b`));
const rowCount = () => screen.queryAllByRole('button', { name: /^Line \d/ }).length;
const count = (term: string) =>
  screen.getAllByRole('term').find((t) => t.textContent === term)?.nextElementSibling?.textContent;

const user = userEvent.setup();
function paste(text: string) {
  fireEvent.change(input(), { target: { value: text } });
}
async function analyse(text: string) {
  render(<App />);
  paste(text);
  await user.click(button('Analyse'));
}

describe('analysing a list', () => {
  it('shows counts and one row for each line', async () => {
    await analyse(`${NMDC}\n\nAAB-1234\nhello\naab1234`);
    expect([count('Total'), count('Valid format'), count('Invalid')]).toEqual(['4', '3', '1']);
    expect(rowCount()).toBe(4);
    expect(row(1).textContent).toContain('Union government company');
    expect(row(5).textContent).toContain('Same as line 3');
    expect(document.activeElement?.textContent).toBe('Results');
  });

  it('says that nothing was looked up with MCA', async () => {
    await analyse(NMDC);
    expect(screen.getByText(/doesn’t look anything up in MCA records/)).toBeTruthy();
  });

  it('asks for input when the box is empty', async () => {
    await analyse('  \n ');
    expect(screen.getByRole('alert').textContent).toBe('Paste at least one CIN or LLPIN to analyse.');
    expect(document.activeElement).toBe(input());
  });

  it('runs with Ctrl + Enter', async () => {
    render(<App />);
    paste(NMDC);
    fireEvent.keyDown(input(), { key: 'Enter', ctrlKey: true });
    expect(count('Total')).toBe('1');
  });

  it('refuses a list over the limit and says why', async () => {
    await analyse('x\n'.repeat(MAX_LINES + 1));
    expect(screen.getByRole('alert').textContent).toContain('50,001 lines');
  });

  it('warns when the list has changed since the results', async () => {
    await analyse(NMDC);
    paste(`${NMDC}\nAAB-1234`);
    expect(screen.getByText(/Your list has changed since these results/)).toBeTruthy();
  });
});

describe('results', () => {
  it('opens and closes the details', async () => {
    await analyse(NMDC);
    await user.click(row(1));
    expect(row(1).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('001674')).toBeTruthy();
    await user.click(row(1));
    expect(screen.queryByText('001674')).toBeNull();
  });

  it('shows the original input and explains any clean-up', async () => {
    await analyse('l13100 ap1958goi001674');
    expect(row(1).textContent).toContain('l13100 ap1958goi001674');
    expect(row(1).textContent).toContain(`Read as ${NMDC}`);
    await user.click(row(1));
    expect(screen.getByText(/we removed spaces and changed to capital letters/)).toBeTruthy();
    expect(input().value).toBe('l13100 ap1958goi001674');
  });

  it('filters, and explains an empty filter', async () => {
    await analyse(`${NMDC}\nhello`);
    const filters = within(screen.getByRole('group', { name: 'Filter results' }));
    await user.click(filters.getByRole('button', { name: /^Invalid/ }));
    expect(rowCount()).toBe(1);
    await user.click(filters.getByRole('button', { name: /^Duplicates/ }));
    expect(screen.getByText('No duplicates. Every line is different.')).toBeTruthy();
  });

  it('pages through a long list', async () => {
    const lines = Array.from({ length: 120 }, (_, i) => `AAB-${String(i).padStart(4, '0')}`);
    await analyse(lines.join('\n'));
    expect(rowCount()).toBe(50);
    await user.click(button('Next'));
    await user.click(button('Next'));
    expect(rowCount()).toBe(20);
    expect(screen.getByText(/101 to 120 of/)).toBeTruthy();
    expect(button('Next').disabled).toBe(true);
  });
});

describe('editing the list on request', () => {
  it('changes only the chosen line, says so, and can undo it', async () => {
    const original = 'AAB-12O4\nAAC-12O4';
    await analyse(original);
    expect(input().value).toBe(original); // Never changed without a click.
    await user.click(row(1));
    await user.click(button('Use this in line 1'));
    expect(input().value).toBe('AAB-1204\nAAC-12O4');
    expect(screen.getByRole('status').textContent).toContain('from “AAB-12O4” to “AAB-1204”');
    expect(count('Valid format')).toBe('1');
    expect(document.activeElement).toBe(button('Undo'));
    expect(row(1).textContent).toContain('You first entered AAB-12O4');

    await user.click(button('Undo'));
    expect(input().value).toBe(original);
    expect(count('Valid format')).toBe('0');
  });

  it('keeps the first text visible after the notice is dismissed', async () => {
    await analyse('AAB-12O4');
    await user.click(row(1));
    await user.click(button('Use this in line 1'));
    await user.click(button('Dismiss'));
    expect(row(1).textContent).toContain('You first entered AAB-12O4');
  });

  it('does not offer a fix against out-of-date results', async () => {
    await analyse('AAB-12O4');
    await user.click(row(1));
    paste('something else\nAAB-12O4');
    expect(button('Use this in line 1').disabled).toBe(true);
  });

  it('can undo Clear', async () => {
    await analyse(NMDC);
    await user.click(button('Clear'));
    expect(input().value).toBe('');
    await user.click(button('Undo'));
    expect(input().value).toBe(NMDC);
    expect(count('Total')).toBe('1');
  });
});
