-- Read-only role for the agent's runSql tool (architektura.md #2, NFR1).
-- Runs once, on first container init, as POSTGRES_USER (plantbase).
CREATE ROLE plantbase_ro WITH LOGIN PASSWORD 'plantbase_ro';

GRANT CONNECT ON DATABASE plantbase TO plantbase_ro;
GRANT USAGE ON SCHEMA public TO plantbase_ro;

-- Existing tables (none yet at first init, but harmless if there are).
GRANT SELECT ON ALL TABLES IN SCHEMA public TO plantbase_ro;

-- Tables Prisma creates later (migrations run as plantbase) get SELECT
-- automatically, without re-running a grant script after every migration.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO plantbase_ro;
