import { Command } from 'commander';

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
    .action(() => {
      console.log('nincs implementálva');
    });

  return program;
}
