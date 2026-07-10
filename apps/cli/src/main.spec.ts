import { describe, expect, it } from 'vitest';

describe('main', () => {
  it('loads without throwing', async () => {
    await expect(import('./main.js')).resolves.toBeDefined();
  });
});
