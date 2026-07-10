const FORBIDDEN_KEYWORDS = [
  'insert',
  'update',
  'delete',
  'drop',
  'alter',
  'truncate',
  'create',
  'grant',
  'revoke',
  'replace',
  'merge',
  'call',
  'execute',
];

const DEFAULT_LIMIT = 50;

export class SqlGuardError extends Error {}

function stripComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

export function guardSelectOnly(rawSql: string): string {
  const stripped = stripComments(rawSql)
    .trim()
    .replace(/;+\s*$/, '');

  if (!/^select\b/i.test(stripped)) {
    throw new SqlGuardError('Csak SELECT lekérdezés engedélyezett.');
  }

  const lower = stripped.toLowerCase();
  for (const keyword of FORBIDDEN_KEYWORDS) {
    if (new RegExp(`\\b${keyword}\\b`).test(lower)) {
      throw new SqlGuardError(`Tiltott kulcsszó a lekérdezésben: ${keyword}`);
    }
  }

  if (!/\blimit\s+\d+/i.test(stripped)) {
    return `${stripped} LIMIT ${DEFAULT_LIMIT}`;
  }

  return stripped;
}
