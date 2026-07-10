import { PassThrough, Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { runInteractiveEcho } from './interactive-echo.js';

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

describe('runInteractiveEcho', () => {
  it('echoes each line until "exit", then closes', async () => {
    const input = new PassThrough();
    const output = new CollectingWritable();

    const done = runInteractiveEcho(input, output);

    input.write('szia\n');
    input.write('mizu\n');
    input.write('exit\n');

    await done;

    expect(output.text).toBe('echo: szia\necho: mizu\n');
  });
});
