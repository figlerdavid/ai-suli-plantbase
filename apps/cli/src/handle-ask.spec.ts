import { Writable } from 'node:stream';
import type { AskAgent, AskAgentResult, InteractionLogEntry } from 'core';
import { describe, expect, it } from 'vitest';
import { handleAsk } from './handle-ask.js';

class CollectingWritable extends Writable {
  private chunks: string[] = [];

  override _write(
    chunk: unknown,
    _encoding: string,
    callback: (error?: Error | null) => void,
  ): void {
    this.chunks.push(String(chunk));
    callback();
  }

  get text(): string {
    return this.chunks.join('');
  }
}

function fakeAskAgent(answer: string): AskAgent {
  return async (question: string): Promise<AskAgentResult> => ({
    answer,
    systemPrompt: 'sys',
    messages: [{ role: 'user', content: question }],
    model: 'claude-sonnet-5',
    usage: { inputTokens: 1, outputTokens: 2 },
    toolSteps: [],
  });
}

describe('handleAsk', () => {
  it('prints the answer and logs the interaction', async () => {
    const output = new CollectingWritable();
    const error = new CollectingWritable();
    const logged: InteractionLogEntry[] = [];

    await handleAsk('szia', {
      askAgent: fakeAskAgent('Válasz erre: szia'),
      logger: { log: (entry) => logged.push(entry) },
      showPrompt: false,
      output,
      error,
    });

    expect(output.text).toBe('Válasz erre: szia\n');
    expect(error.text).toBe('');
    expect(logged).toHaveLength(1);
    expect(logged[0].answer).toBe('Válasz erre: szia');
  });

  it('prints the system prompt and messages first when showPrompt is set', async () => {
    const output = new CollectingWritable();
    const error = new CollectingWritable();

    await handleAsk('szia', {
      askAgent: fakeAskAgent('válasz'),
      logger: { log: () => undefined },
      showPrompt: true,
      output,
      error,
    });

    expect(output.text).toContain('"system"');
    expect(output.text).toContain('"messages"');
    expect(output.text.trim().endsWith('válasz')).toBe(true);
  });

  it('writes a friendly error message instead of throwing when askAgent fails', async () => {
    const output = new CollectingWritable();
    const error = new CollectingWritable();
    const logged: InteractionLogEntry[] = [];

    await expect(
      handleAsk('szia', {
        askAgent: async () => {
          throw new Error('API hiba');
        },
        logger: { log: (entry) => logged.push(entry) },
        showPrompt: false,
        output,
        error,
      }),
    ).resolves.toBeUndefined();

    expect(error.text).toBe('Hiba: API hiba\n');
    expect(output.text).toBe('');
    expect(logged).toHaveLength(0);
  });
});
