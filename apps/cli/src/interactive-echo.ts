import * as readline from 'node:readline';
import { echo } from 'core';

export function runInteractiveEcho(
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
      output.write(`${echo(line)}\n`);
    });

    rl.on('close', () => resolve());
  });
}
