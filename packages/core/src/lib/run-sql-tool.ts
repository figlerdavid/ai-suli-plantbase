import { z } from 'zod';
import { queryReadonly } from './db-readonly.js';
import { guardSelectOnly, SqlGuardError } from './sql-guard.js';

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
