import { describe, expect, it } from 'vitest';
import { echo } from './echo.js';

describe('echo', () => {
  it('prefixes the input with "echo: "', () => {
    expect(echo('szia')).toBe('echo: szia');
  });

  it('echoes an empty string', () => {
    expect(echo('')).toBe('echo: ');
  });
});
