import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export type InteractionLogEntry = {
  timestamp: string;
  systemPrompt: string;
  messages: unknown;
  answer: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number };
  toolSteps?: unknown;
};

export interface InteractionLoggerLike {
  log(entry: InteractionLogEntry): void;
}

export class InteractionLogger implements InteractionLoggerLike {
  private readonly filePath: string;

  constructor(logsDir: string, sessionStartedAt: Date = new Date()) {
    mkdirSync(logsDir, { recursive: true });
    const fileName = `${sessionStartedAt.toISOString().replace(/[:.]/g, '-')}.jsonl`;
    this.filePath = join(logsDir, fileName);
  }

  log(entry: InteractionLogEntry): void {
    appendFileSync(this.filePath, `${JSON.stringify(entry)}\n`, 'utf-8');
  }

  getFilePath(): string {
    return this.filePath;
  }
}
