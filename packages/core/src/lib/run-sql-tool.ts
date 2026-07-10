import { z } from 'zod';
import { queryReadonly } from './db-readonly.js';
import { guardSelectOnly, SqlGuardError } from './sql-guard.js';
import type { Tool } from './tool.js';

const RunSqlInputSchema = z.object({
  query: z.string().min(1),
});

export type RunSqlOutcome = {
  sql: string;
  content: string;
  isError: boolean;
};

export async function runSql(
  input: unknown,
  connectionString: string,
): Promise<RunSqlOutcome> {
  const parsed = RunSqlInputSchema.safeParse(input);
  if (!parsed.success) {
    return { sql: '', content: 'Érvénytelen tool-bemenet.', isError: true };
  }

  let guardedSql: string;
  try {
    guardedSql = guardSelectOnly(parsed.data.query);
  } catch (error) {
    const message =
      error instanceof SqlGuardError ? error.message : 'Ismeretlen guard-hiba';
    return { sql: parsed.data.query, content: message, isError: true };
  }

  try {
    const rows = await queryReadonly(connectionString, guardedSql);
    return { sql: guardedSql, content: JSON.stringify(rows), isError: false };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Ismeretlen adatbázis-hiba';
    return {
      sql: guardedSql,
      content: `Hiba a lekérdezés futtatásakor: ${message}`,
      isError: true,
    };
  }
}

export function createRunSqlTool(databaseUrlReadonly: string): Tool {
  return {
    spec: {
      name: 'runSql',
      description:
        'Read-only SQL SELECT lekérdezés futtatása a products katalóguson.',
      input_schema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'A futtatandó SELECT lekérdezés.',
          },
        },
        required: ['query'],
      },
    },
    run: async (input: unknown) => {
      const outcome = await runSql(input, databaseUrlReadonly);
      return { content: outcome.content, isError: outcome.isError };
    },
  };
}
