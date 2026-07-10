import * as readline from 'node:readline';
import { handleAsk, type HandleAskOptions } from './handle-ask.js';

export function runInteractiveAsk(
  options: Omit<HandleAskOptions, 'output' | 'error'>,
  input: NodeJS.ReadableStream = process.stdin,
  output: NodeJS.WritableStream = process.stdout,
): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input, output });

    rl.on('line', (line) => {
      if (line.trim() === 'exit') {
        rl.close();
        return;
      }
      rl.pause();
      handleAsk(line, { ...options, output })
        .catch(() => undefined)
        .finally(() => rl.resume());
    });

    rl.on('close', () => resolve());
  });
}
