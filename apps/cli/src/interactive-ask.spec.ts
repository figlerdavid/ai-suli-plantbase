import { PassThrough, Writable } from 'node:stream';
import type { AskAgent, AskAgentResult, InteractionLogEntry } from 'core';
import { describe, expect, it } from 'vitest';
import { runInteractiveAsk } from './interactive-ask.js';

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

const fakeAskAgent: AskAgent = async (
  question: string,
): Promise<AskAgentResult> => ({
  answer: `echo: ${question}`,
  systemPrompt: 'sys',
  messages: [{ role: 'user', content: question }],
  model: 'claude-sonnet-5',
  usage: { inputTokens: 1, outputTokens: 1 },
  toolSteps: [],
});

describe('runInteractiveAsk', () => {
  it('answers each line until "exit", then closes', async () => {
    const input = new PassThrough();
    const output = new CollectingWritable();
    const logged: InteractionLogEntry[] = [];

    const done = runInteractiveAsk(
      {
        askAgent: fakeAskAgent,
        logger: { log: (entry) => logged.push(entry) },
        showPrompt: false,
      },
      input,
      output,
    );

    input.write('szia\n');
    input.write('mizu\n');
    input.write('exit\n');

    await done;

    expect(output.text).toBe('echo: szia\necho: mizu\n');
    expect(logged).toHaveLength(2);
  });
});
