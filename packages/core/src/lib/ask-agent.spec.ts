import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { askAgent } from './ask-agent.js';
import type { Tool } from './tool.js';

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

  it('dispatches a tool_use block to the matching tool by name and records the step', async () => {
    let callCount = 0;
    const fakeClient = {
      messages: {
        create: async () => {
          callCount += 1;
          if (callCount === 1) {
            return {
              content: [
                {
                  type: 'tool_use',
                  id: 'tool_1',
                  name: 'listCategories',
                  input: {},
                },
              ],
              model: 'claude-sonnet-5',
              stop_reason: 'tool_use',
              usage: { input_tokens: 5, output_tokens: 5 },
            };
          }
          return {
            content: [{ type: 'text', text: 'Két kategória van.' }],
            model: 'claude-sonnet-5',
            stop_reason: 'end_turn',
            usage: { input_tokens: 3, output_tokens: 3 },
          };
        },
      },
    } as unknown as Anthropic;

    const fakeListCategoriesTool: Tool = {
      spec: {
        name: 'listCategories',
        description: 'teszt',
        input_schema: { type: 'object', properties: {} },
      },
      run: async () => ({
        content: '[{"category":"kaktusz","product_count":2}]',
        isError: false,
      }),
    };

    const result = await askAgent('milyen kategóriák vannak?', {
      client: fakeClient,
      config: FAKE_CONFIG,
      tools: [fakeListCategoriesTool],
    });

    expect(result.answer).toBe('Két kategória van.');
    expect(result.toolSteps).toEqual([
      {
        tool: 'listCategories',
        input: {},
        result: '[{"category":"kaktusz","product_count":2}]',
        isError: false,
      },
    ]);
    expect(result.usage).toEqual({ inputTokens: 8, outputTokens: 8 });
  });

  it('reports an unknown tool name instead of crashing', async () => {
    let callCount = 0;
    const fakeClient = {
      messages: {
        create: async () => {
          callCount += 1;
          if (callCount === 1) {
            return {
              content: [
                {
                  type: 'tool_use',
                  id: 'tool_1',
                  name: 'nemLetezoTool',
                  input: {},
                },
              ],
              model: 'claude-sonnet-5',
              stop_reason: 'tool_use',
              usage: { input_tokens: 1, output_tokens: 1 },
            };
          }
          return {
            content: [{ type: 'text', text: 'Nem tudtam válaszolni.' }],
            model: 'claude-sonnet-5',
            stop_reason: 'end_turn',
            usage: { input_tokens: 1, output_tokens: 1 },
          };
        },
      },
    } as unknown as Anthropic;

    const result = await askAgent('kérdés', {
      client: fakeClient,
      config: FAKE_CONFIG,
      tools: [],
    });

    expect(result.toolSteps[0].isError).toBe(true);
    expect(result.toolSteps[0].result).toContain('nemLetezoTool');
  });
});
