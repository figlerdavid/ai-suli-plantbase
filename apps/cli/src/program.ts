import { Command } from 'commander';
import { askAgent, InteractionLogger } from 'core';
import { handleAsk } from './handle-ask.js';
import { runInteractiveAsk } from './interactive-ask.js';

export function createProgram(): Command {
  const program = new Command();

  program
    .name('plantbase')
    .description('Plantbase — AI agent a növény-katalógus felett.')
    .version('0.0.1');

  program
    .command('ask')
    .argument('[question]', 'természetes nyelvű kérdés a növény-katalógusról')
    .option('--show-prompt', 'a teljes prompt (system + üzenetek) kiírása')
    .description('kérdés a katalógusról; kérdés nélkül interaktív mód')
    .action(
      (question: string | undefined, options: { showPrompt?: boolean }) => {
        const logger = new InteractionLogger('logs');
        const showPrompt = Boolean(options.showPrompt);

        if (question === undefined) {
          return runInteractiveAsk({ askAgent, logger, showPrompt });
        }
        return handleAsk(question, { askAgent, logger, showPrompt });
      },
    );

  return program;
}
