# plantbase

A `plantbase` egy AI agent, amivel egy lakberendező (vagy otthoni felhasználó) növénycsomagot állít össze egy ügyfél szobájához — természetes nyelven kérdez a növény-katalógusról ("milyen alacsony fényt bíró szobanövényeim vannak 5000 Ft alatt, raktáron?"), az agent lefordítja SQL-re, lefuttatja a katalóguson, és érthető, magyar nyelvű választ ad. SQL-tudás vagy elemző nélkül is önkiszolgáló módon lekérdezhető a katalógus.

## A probléma, amit megold

A lakberendező sok időt tölt azzal, hogy a szoba adottságai (fény, méret, szín), az ügyfél igényei és a növény-katalógus alapján összeállítsa a megfelelő növénycsomagot: webshop-nézegetés, méricskélés (belefér-e a térbe), raktárkészlet-ellenőrzés, akció-figyelés, büdzsé-egyeztetés. Az adat megvan, csak a kinyerése aprómunka, és SQL-tudást igényelne. A `plantbase` ezt az aprómunkát váltja ki: kérdezel, és választ kapsz.

**v1 hatókör:** csak a `products` katalógus feletti kérdés-válasz, kizárólag olvasva (nincs rendelés/készlet-módosítás), CLI felület (`ask` parancs + interaktív mód). Bővebben: [`docs/brs-plantbase.md`](docs/brs-plantbase.md).

## Hogyan működik

```
felhasználó ──▶ CLI (apps/cli) ──▶ askAgent (packages/core) ──▶ Anthropic API
                                         │        ▲
                                         ▼        │ tool_result
                                  runSql / listCategories ──┘
                                         │
                                         ▼
                              PostgreSQL (read-only kapcsolat)
```

- **Kézzel írt tool-use loop.** Az `askAgent` az `@anthropic-ai/sdk` `messages.create`-je fölé épített, kézzel írt ciklus (nem az SDK beépített `toolRunner`-je), hogy a mechanika — kérdés → tool-hívás → futtatás → válasz — végig látható maradjon. Legfeljebb 8 tool-lépés után egy záró, tool nélküli hívással kényszeríti ki a természetes nyelvű összegzést, akkor is, ha nincs pontos találat.
- **Két tool, egy közös `Tool` szerződés.** `runSql(query)`: a modell által generált, tetszőleges `SELECT` lekérdezést futtat. `listCategories()`: fix (nem LLM-generált) lekérdezéssel kilistázza a kategóriákat, kategóriánként a hozzá tartozó termékek darabszámával. Mindkettő a `packages/core/src/lib/tool.ts`-ben definiált egységes `{ spec, run }` alakot követi — az `askAgent` végrehajtó ciklusa a tool nevéből dispatchol, így egy új tool bekötése csak egy bejegyzés a toolset-tömbben, nem igényel új elágazást a ciklusban.
- **Két adatbázis-kapcsolat, két jogosultság.** Mindkét tool egy READ-ONLY Postgres-szerepen (`plantbase_ro`) fut, ami csak `SELECT`-et engedélyez — ezt a DB maga kényszeríti ki, nem csak az alkalmazás kódja. Emellett egy alkalmazás-szintű guard (`sql-guard.ts`) is tiltja az INSERT/UPDATE/DELETE/DDL-t a `runSql`-nél, és automatikusan `LIMIT`-et told a lekérdezésekhez. A séma/migráció/seed egy külön, írható-olvasható kapcsolaton megy Prismán keresztül — az agent maga sosem kérdez Prismán át.
- **Átláthatóság.** Minden interakció (system prompt, üzenetek, meghívott tool-ok bemenete/eredménye, válasz, token-felhasználás) egy `logs/<munkamenet-kezdete>.jsonl` fájlba naplózódik. A `--show-prompt` kapcsoló kiírja a teljes promptot a válasz elé.

## Tech stack

- **Nyelv / monorepo:** TypeScript (strict), Nx, pnpm, Node LTS (22+)
- **Adatbázis:** PostgreSQL, lokálisan docker-compose-ban; Prisma (séma, migráció, seed — csak a tooling oldalon, az agent nem ezen kérdez)
- **Agent:** `@anthropic-ai/sdk` (hivatalos kliens) + saját tool-use loop; Zod a validációhoz
- **CLI:** commander + `node:readline`
- **Tesztelés / tooling:** Vitest, ESLint + Prettier, tsx

## Projekt struktúra

```
plantbase/
├── packages/core   agent-logika: config, system-prompt, ask-agent (tool-use loop),
│                   tool (közös Tool-szerződés), run-sql-tool, list-categories-tool,
│                   sql-guard, db-readonly, interaction-logger
├── packages/db     Prisma lib: schema.prisma, migrations/, seed, generált kliens
├── apps/cli        CLI: program.ts (commander), handle-ask.ts, interactive-ask.ts, main.ts
├── docker-compose.yml + docker/postgres/init/   lokális Postgres, RW + RO szerepek
├── docs/           a projekt build-brief-je (üzleti követelmény, architektúra,
│                   konvenciók, tech stack, dev-workflow, domain-modell)
└── seed/           referencia seed-kit (~30 növény, `plants.ts` + `seed.ts`)
```

## Indítás

Előfeltétel: Node LTS, pnpm, Docker (a Postgres-hez), Anthropic API kulcs.

```bash
pnpm install
cp .env.example .env      # majd töltsd ki: ANTHROPIC_API_KEY
docker compose up -d      # Postgres a host 5433-as portján (5432 gyakran foglalt)
pnpm exec prisma migrate deploy
pnpm exec prisma db seed  # ~30 növény betöltése
pnpm plantbase ask "Milyen pozsgásaim vannak raktáron, 3000 Ft alatt?"
```

Az `.env` négy kulcsot vár:

| Kulcs                   | Jelentés                                                      |
| ----------------------- | ------------------------------------------------------------- |
| `DATABASE_URL`          | Írható-olvasható kapcsolat — ezt használja a Prisma           |
| `DATABASE_URL_READONLY` | Csak olvasható kapcsolat — ezt használja az agent `runSql`-je |
| `ANTHROPIC_API_KEY`     | LLM API kulcs                                                 |
| `ANTHROPIC_MODEL`       | Alapértelmezett: `claude-sonnet-5`                            |

## Használat

**Egyszeri kérdés:**

```bash
pnpm plantbase ask "Milyen pozsgásaim vannak raktáron, 3000 Ft alatt?"
```

```
3000 Ft alatt, raktáron lévő pozsgásaid ezek:

1. Echeveria (Echeveria elegans) – 1500 Ft, 50 db raktáron. Direkt napot
   igényel, ritkán öntözendő, kezdőknek ideális. Háziállatbarát.
2. Pénzfa (Crassula ovata) – 2900 Ft helyett 2200 Ft akciós áron, 28 db
   raktáron. Nem háziállatbarát.
3. Aloe vera – 2500 Ft, 35 db raktáron. Nem háziállatbarát.
...
```

**Kategóriák listázása** (a `listCategories` toolt hívja, nem a `runSql`-t):

```bash
pnpm plantbase ask "Milyen kategóriák vannak a katalógusban?"
```

```
A katalógusban a következő kategóriák találhatók:

- Szobanövény (11)
- Virágzó (5)
- Fa-cserje (3)
- Lógó (3)
- Pozsgás (3)
- Fűszer (2)
- Kaktusz (2)
- Kerti (1)
```

**Interaktív mód** (argumentum nélkül; soronként kérdezhetsz, `exit`-tel lépsz ki):

```bash
pnpm plantbase ask
```

**A teljes prompt megjelenítése** (a system prompt + a küldött üzenetek a válasz előtt):

```bash
pnpm plantbase ask --show-prompt "Mitől függ egy növény fényigénye?"
```

**Naplók:** minden futtatás egy `logs/<időbélyeg>.jsonl` fájlt hoz létre; soronként egy JSON objektum (system prompt, üzenetek, a meghívott tool-ok bemenete + eredménye, válasz, token-felhasználás).

## Fejlesztés

```bash
pnpm nx run-many -t build test lint   # mindhárom projekt (core, db, cli)
pnpm nx graph                         # projekt-függőségek vizualizálása
pnpm nx show projects                 # projektek listája
pnpm nx g @nx/js:library packages/x --bundler=tsc --unitTestRunner=vitest --linter=none
```

A kódkonvenciók (`konvenciok.md`) TDD-t várnak el, ahol értelmes: piros (bukó teszt) → zöld (minimál implementáció) → refaktor. Új workspace-függőség hozzáadása után (pl. egy csomag mostantól importál egy másikat) futtasd le a `pnpm nx sync`-et, hogy a TypeScript project-referenciák frissüljenek.

## Jelenlegi korlátok (v1)

- Csak a `products` katalógus felett kérdezhetsz, kizárólag olvasva — nincs rendelés/bevétel-adat, írás vagy módosítás.
- Nincs web vagy voice felület, csak CLI.
- Egyfelhasználós, jogosultságkezelés nélkül.

## Hibaelhárítás

- **"port is already allocated" a `docker compose up`-nál:** az 5432-t gyakran foglalja más helyi Postgres; ezért fut a `plantbase` Postgres-e az 5433-as porton (lásd `docker-compose.yml`).
- **Új workspace-függőség után `nx build`/`nx test` panaszkodik hiányzó project-referenciára:** futtasd le a `pnpm nx sync`-et.
- **A `.env` kitöltése nem elég a Prisma-parancsokhoz, de a CLI-hez sem fut:** a `prisma.config.ts` (gyökér) és az `apps/cli/src/main.ts` is külön tölti be a `.env`-et (`dotenv/config`) — mindkettőnek megfelelő `.env`-re van szüksége a repo gyökerében.

## Továbbiak

- A projekt teljes build-brief-je: [`docs/`](docs/) (üzleti követelmény, architektúra, konvenciók, tech stack, fejlesztői workflow, domain-modell).
- A fázisolt build-terv, amivel a v1 elkészült: [`docs/proposal-implementacio.md`](docs/proposal-implementacio.md).
- A projekt Claude Code-nak szóló working-agreement-je: [`CLAUDE.md`](CLAUDE.md).
- **Roadmap:** a kurzus további óráin a minta (LLM + tool + adat) skálázódik: otthoni segéd → ecommerce → ügyfélszolgálat → logisztika (lásd BRS).
