import { Command } from 'commander';
import { echo } from 'core';
import { runInteractiveEcho } from './interactive-echo.js';

export function createProgram(): Command {
  const program = new Command();

  program
    .name('plantbase')
    .description('Plantbase — AI agent a növény-katalógus felett.')
    .version('0.0.1');

  program
    .command('ask')
    .argument('[question]', 'természetes nyelvű kérdés a növény-katalógusról')
    .description('kérdés a katalógusról; kérdés nélkül interaktív mód')
    .action((question?: string) => {
      if (question === undefined) {
        return runInteractiveEcho();
      }
      process.stdout.write(`${echo(question)}\n`);
      return undefined;
    });

  return program;
}
