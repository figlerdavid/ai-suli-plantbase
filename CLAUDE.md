<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

`plantbase`: a CLI AI agent that translates natural-language questions into read-only SQL over a plant-catalog (`products`) table and answers in natural language. It's the build project for an AI-agent course (Hungarian docs).

**Build brief:** the six docs in `docs/` (`brs-plantbase.md`, `stack.md`, `architektura.md`, `konvenciok.md`, `dev-workflow.md`, `system-prompt.md`) are the authoritative build brief — read them before doing implementation work here. `docs/proposal-implementacio.md` is the current phased implementation plan (phases A1–A6 environment scaffold, then B1–B3 echo → LLM-without-DB → SQL-agent); check it and the task list for where the build currently stands.

**Important caveat:** `docs/convention-audit-report.md` and everything under `docs/superpowers/` (plans/specs) describe a _later, more evolved_ state of this project (e.g. `apps/web`, `apps/server`, `packages/core/src/lib/tools/*`, a pnpm workspace with `@plantbase/web` filters, shadcn/ui, streaming chat). Treat those as illustrative course material for a future stage, not as a description of current code — verify with `find`/`ls` before assuming a referenced file exists.

## Commands

- `pnpm nx graph` — visualize project dependencies. `pnpm nx show projects` — list projects.
- `pnpm nx build <project>` / `pnpm nx test <project>` / `pnpm nx lint <project>` — per-project tasks (run through `nx`, not the underlying tool directly — see Nx guidance above).
- `pnpm prettier --check .` / `pnpm prettier --write .` — formatting.
- `docker compose up -d` — starts the local Postgres (once `docker-compose.yml` lands in A3).
- `prisma migrate dev`, `prisma db seed` — run from the repo root once `packages/db` exists (A4/A5); `prisma.config.ts` at the root points at `packages/db/prisma/`.

## Planned architecture (Nx monorepo, per `docs/architektura.md`)

```
plantbase/
├── packages/core   agent logic (LLM calls, runSql tool, schema-context, logging)
├── packages/db     Prisma lib (schema, migrations, client, seed) — NOT at repo root
├── apps/cli        CLI (ask command + interactive mode)
└── docs/
```

Key decisions to preserve when building this out:

1. **Framework-agnostic core.** `packages/core` must not know about entry points (CLI/API/web). A new interface is a new app, not a rewrite.
2. **Two DB connections, two privilege levels.** The agent's `runSql` tool runs on a READ-ONLY connection (`DATABASE_URL_READONLY`), SELECT only. Prisma (schema/migrations/seed) uses the read-write connection (`DATABASE_URL`). The agent never queries through Prisma. This is enforced at the DB role level, not just in application code.
3. **Hand-written agent loop.** `askAgent` is a manually written tool-use loop on top of the official `@anthropic-ai/sdk` (not raw HTTP, not an agent framework, and explicitly not the SDK's `client.beta.messages.toolRunner()` helper) — the mechanics must stay visible.
4. **Transparency by design.** Every interaction is logged to JSONL (`logs/<timestamp>.jsonl`): system prompt, messages, generated SQL, result, answer, token usage. A `--show-prompt` flag dumps the full message array.
5. **Local DB only.** Postgres via `docker-compose` (run by OrbStack on macOS), no cloud DB.
6. **Prisma lives in `packages/db`**, not the repo root, with a root-level `prisma.config.ts` pointing at it, so the schema is part of the Nx dependency graph and both core and the seed script import from there.
7. **Docs before code for unfamiliar APIs.** Before coding against a new/rarely-used library (Prisma, `@anthropic-ai/sdk`, commander, Nx generators), pull current docs via the Context7 MCP server first.

## Conventions (`docs/konvenciok.md`) — project-independent, applies to any TS work here

- Naming: `camelCase` vars/functions, `PascalCase` types/classes, `UPPER_SNAKE` constants, `kebab-case` filenames. Filenames carry role suffixes: `*-agent.ts`, `*-tool.ts`, `*-prompt.ts`, `*-schema.ts`, `*.spec.ts`.
- TypeScript strict mode. `unknown` (never `any`) for untrusted input, narrow safely. `interface` for object shapes, `type` for unions/intersections. String literal unions instead of `enum`. No mutation — spread into new objects.
- Errors: `try/catch` + `instanceof Error` narrowing; never swallow silently; validate at system boundaries with Zod, fail fast.
- Testing: TDD where it makes sense (red → green → refactor). Unit + integration + E2E (Playwright) for critical flows. One assertion focus per test, deterministic/isolated, target 80%+ coverage. Tests live next to the code they test (e.g. `run-sql/run-sql-tool.spec.ts`), not in a separate tree.
- File organization: small focused files (200–400 lines, max 800), organized by feature/domain not by type. No deep nesting (>4 levels), prefer early return. **One concept = one directory** containing everything it needs (schema, guard, client, DB connection, test) — e.g. each agent tool gets its own directory. Shared code lives one level up at the concept level (`agents/agent-loop.ts`, `tools/tool-outcome.ts`). Wiring a new tool into the agent should be a one-line addition to its toolset — no central registry to maintain in parallel.
- No `console.log` in product code — use the structured logger.
- Secrets only in `.env` (gitignored, never committed). Treat all external data (user input, API responses, LLM output) as untrusted — validate it. Parameterized queries only, never string-concatenated SQL.
- **Product-facing prompts use XML-like tags** (`<role>`, `<schema>`, `<rules>`, `<examples>`, `<question>`, etc.) — this applies to what the _product_ sends the LLM (system prompt, `askAgent` messages), to reduce hallucination. This does NOT apply to natural-language instructions given to Claude Code itself.
- Git: Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `perf:`), feature branches (`feat/<short-desc>`, also `fix/`, `refactor/`, `docs/`, `chore/`), never commit directly to `main`. One coherent step = one small commit.

## `products` schema (per `docs/stack.md`)

```sql
products (
  id, name, latin_name,
  category,           -- szobanövény/kerti/pozsgás/kaktusz/fűszer/fa-cserje/lógó/virágzó
  location,           -- beltéri/kültéri/mindkettő
  price, sale_price, stock,
  light,              -- árnyék/alacsony/közepes/erős/direkt nap
  watering,           -- ritka/közepes/gyakori/állandóan nedves
  difficulty,         -- kezdő/haladó/profi
  current_height_cm, max_height_cm, current_pot_cm,
  pet_safe, kid_safe, air_purifying,
  rating, reviews_count, description
)
```

Effective price is always `COALESCE(sale_price, price)`. The agent's SQL rules (`docs/system-prompt.md`): SELECT-only, always `LIMIT`, `ILIKE` for text search, filter `stock > 0` when "in stock" is asked, never invent columns/tables.

## Domain notes (`docs/ddd/`)

- `ClientPreference` (budget + `careLevel`: ALACSONY/KÖZEPES/MAGAS) is keyed by a fixed `ClientCode` (ACME, GLOBEX, INITECH) — no `Client` entity yet.
- Open question, not yet decided: how `CareLevel` (ALACSONY/KÖZEPES/MAGAS) maps to `Product.difficulty` (kezdő/haladó/profi) — these are different scales; don't assume a 1:1 mapping without checking `docs/ddd/model.md` for the latest state of this decision.
- "Növénycsomag" (plant package/bundle) is a v1 concept only, not a stored entity.

## Environment / secrets

`.env` (gitignored) holds `DATABASE_URL` (read-write, used by Prisma), `DATABASE_URL_READONLY` (read-only, used by the agent's `runSql`), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`. `.env.example` documents the same keys with placeholders — keep it in sync when adding new config. Never commit `.env`.

## MCP / tooling already configured

- `github` MCP server (project scope, in `.mcp.json`) for issue/PR work.
- `context7` MCP server (user scope) for up-to-date library docs — check before coding against an unfamiliar API.
- `postgres` MCP server (local scope, not shared) pointed at the READ-ONLY connection for ad-hoc catalog queries during development.
- Per `docs/dev-workflow.md`, planned Claude Code hooks run `prettier` and `vitest related` after edits — these guard Claude Code's own edits, not the product's runtime SQL (that's protected by the read-only DB role instead).
