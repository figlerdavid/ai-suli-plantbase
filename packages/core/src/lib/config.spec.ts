import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const READONLY_URL =
  'postgresql://plantbase_ro:plantbase_ro@localhost:5433/plantbase';

describe('loadConfig', () => {
  it('reads apiKey, model, and databaseUrlReadonly from env', () => {
    const config = loadConfig({
      ANTHROPIC_API_KEY: 'sk-ant-real',
      ANTHROPIC_MODEL: 'claude-haiku-4-5',
      DATABASE_URL_READONLY: READONLY_URL,
    });

    expect(config).toEqual({
      apiKey: 'sk-ant-real',
      model: 'claude-haiku-4-5',
      databaseUrlReadonly: READONLY_URL,
    });
  });

  it('defaults model to claude-sonnet-5 when ANTHROPIC_MODEL is not set', () => {
    const config = loadConfig({
      ANTHROPIC_API_KEY: 'sk-ant-real',
      DATABASE_URL_READONLY: READONLY_URL,
    });

    expect(config.model).toBe('claude-sonnet-5');
  });

  it('throws when ANTHROPIC_API_KEY is missing', () => {
    expect(() => loadConfig({ DATABASE_URL_READONLY: READONLY_URL })).toThrow();
  });

  it('throws when ANTHROPIC_API_KEY is still the .env.example placeholder', () => {
    expect(() =>
      loadConfig({
        ANTHROPIC_API_KEY: 'sk-ant-...',
        DATABASE_URL_READONLY: READONLY_URL,
      }),
    ).toThrow();
  });

  it('throws when DATABASE_URL_READONLY is missing', () => {
    expect(() => loadConfig({ ANTHROPIC_API_KEY: 'sk-ant-real' })).toThrow();
  });
});
