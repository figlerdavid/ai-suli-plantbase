import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { askAgent } from './ask-agent.js';

const FAKE_CONFIG = {
  apiKey: 'sk-ant-test',
  model: 'claude-sonnet-5',
  databaseUrlReadonly:
    'postgresql://plantbase_ro:plantbase_ro@localhost:5433/plantbase',
};

describe('askAgent', () => {
  it('extracts the answer text and token usage from a tool-less response', async () => {
    const fakeClient = {
      messages: {
        create: async () => ({
          content: [{ type: 'text', text: 'Válasz szövege' }],
          model: 'claude-sonnet-5',
          stop_reason: 'end_turn',
          usage: { input_tokens: 42, output_tokens: 7 },
        }),
      },
    } as unknown as Anthropic;

    const result = await askAgent('teszt kérdés', {
      client: fakeClient,
      config: FAKE_CONFIG,
    });

    expect(result.answer).toBe('Válasz szövege');
    expect(result.usage).toEqual({ inputTokens: 42, outputTokens: 7 });
    expect(result.messages[0]).toEqual({
      role: 'user',
      content: 'teszt kérdés',
    });
    expect(result.model).toBe('claude-sonnet-5');
    expect(result.systemPrompt).toContain('Plantbase asszisztens');
    expect(result.toolSteps).toEqual([]);
  });

  it('joins multiple text blocks with a newline', async () => {
    const fakeClient = {
      messages: {
        create: async () => ({
          content: [
            { type: 'text', text: 'első rész' },
            { type: 'text', text: 'második rész' },
          ],
          model: 'claude-sonnet-5',
          stop_reason: 'end_turn',
          usage: { input_tokens: 1, output_tokens: 1 },
        }),
      },
    } as unknown as Anthropic;

    const result = await askAgent('kérdés', {
      client: fakeClient,
      config: FAKE_CONFIG,
    });

    expect(result.answer).toBe('első rész\nmásodik rész');
  });
});
