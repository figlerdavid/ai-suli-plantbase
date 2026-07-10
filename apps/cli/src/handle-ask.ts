import type { AskAgent, InteractionLoggerLike } from 'core';

export type HandleAskOptions = {
  askAgent: AskAgent;
  logger: InteractionLoggerLike;
  showPrompt: boolean;
  output?: NodeJS.WritableStream;
  error?: NodeJS.WritableStream;
};

export async function handleAsk(
  question: string,
  options: HandleAskOptions,
): Promise<void> {
  const output = options.output ?? process.stdout;
  const error = options.error ?? process.stderr;

  try {
    const result = await options.askAgent(question);

    if (options.showPrompt) {
      const prompt = { system: result.systemPrompt, messages: result.messages };
      output.write(`${JSON.stringify(prompt, null, 2)}\n`);
    }

    output.write(`${result.answer}\n`);

    options.logger.log({
      timestamp: new Date().toISOString(),
      systemPrompt: result.systemPrompt,
      messages: result.messages,
      answer: result.answer,
      model: result.model,
      usage: result.usage,
      toolSteps: result.toolSteps,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ismeretlen hiba';
    error.write(`Hiba: ${message}\n`);
  }
}
