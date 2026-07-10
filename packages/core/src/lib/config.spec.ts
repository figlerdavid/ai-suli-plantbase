import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

describe('loadConfig', () => {
  it('reads apiKey and model from env', () => {
    const config = loadConfig({
      ANTHROPIC_API_KEY: 'sk-ant-real',
      ANTHROPIC_MODEL: 'claude-haiku-4-5',
    });

    expect(config).toEqual({
      apiKey: 'sk-ant-real',
      model: 'claude-haiku-4-5',
    });
  });

  it('defaults model to claude-sonnet-5 when ANTHROPIC_MODEL is not set', () => {
    const config = loadConfig({ ANTHROPIC_API_KEY: 'sk-ant-real' });

    expect(config.model).toBe('claude-sonnet-5');
  });

  it('throws when ANTHROPIC_API_KEY is missing', () => {
    expect(() => loadConfig({})).toThrow();
  });

  it('throws when ANTHROPIC_API_KEY is still the .env.example placeholder', () => {
    expect(() => loadConfig({ ANTHROPIC_API_KEY: 'sk-ant-...' })).toThrow();
  });
});
