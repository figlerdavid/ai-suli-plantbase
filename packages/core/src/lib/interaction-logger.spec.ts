import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { InteractionLogger } from './interaction-logger.js';

describe('InteractionLogger', () => {
  let dir: string | undefined;

  afterEach(() => {
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('appends one JSON line per logged interaction', () => {
    dir = mkdtempSync(join(tmpdir(), 'plantbase-logs-'));
    const logger = new InteractionLogger(
      dir,
      new Date('2026-01-01T00:00:00.000Z'),
    );

    logger.log({
      timestamp: '2026-01-01T00:00:01.000Z',
      systemPrompt: 'sys',
      messages: [{ role: 'user', content: 'szia' }],
      answer: 'szia válasz',
      model: 'claude-sonnet-5',
      usage: { inputTokens: 10, outputTokens: 5 },
    });
    logger.log({
      timestamp: '2026-01-01T00:00:02.000Z',
      systemPrompt: 'sys',
      messages: [{ role: 'user', content: 'mizu' }],
      answer: 'mizu válasz',
      model: 'claude-sonnet-5',
      usage: { inputTokens: 8, outputTokens: 4 },
    });

    const lines = readFileSync(logger.getFilePath(), 'utf-8')
      .trim()
      .split('\n');

    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]).answer).toBe('szia válasz');
    expect(JSON.parse(lines[1]).answer).toBe('mizu válasz');
  });

  it('names the log file after the session start time', () => {
    dir = mkdtempSync(join(tmpdir(), 'plantbase-logs-'));
    const logger = new InteractionLogger(
      dir,
      new Date('2026-01-01T00:00:00.000Z'),
    );

    expect(logger.getFilePath()).toContain('2026-01-01T00-00-00-000Z.jsonl');
  });
});
