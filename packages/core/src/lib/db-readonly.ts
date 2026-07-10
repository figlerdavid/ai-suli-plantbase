import { Pool } from 'pg';

let pool: Pool | undefined;

function getPool(connectionString: string): Pool {
  pool ??= new Pool({ connectionString, statement_timeout: 5000 });
  return pool;
}

export async function queryReadonly(
  connectionString: string,
  sql: string,
): Promise<Record<string, unknown>[]> {
  const client = getPool(connectionString);
  const result = await client.query(sql);
  return result.rows;
}
