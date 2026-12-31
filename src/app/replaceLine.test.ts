import { describe, expect, it } from 'vitest';
import { replaceLine } from './replaceLine.ts';

describe('replaceLine', () => {
  it('changes one line and keeps blank lines and mixed line endings', () => {
    expect(replaceLine('a\r\n\nb\rc\n', 3, 'b', 'X')).toBe('a\r\n\nX\rc\n');
  });

  it('refuses if the line has changed or does not exist', () => {
    expect(replaceLine('a\nb', 2, 'c', 'X')).toBeNull();
    expect(replaceLine('a\nb', 5, 'b', 'X')).toBeNull();
  });
});
