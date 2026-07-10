// Plantbase — Prisma seed script (előre kész, nem kell élőben generálni).
// Futtatás: `pnpm prisma db seed`  (vagy közvetlenül: `pnpm tsx packages/db/prisma/seed.ts`)
//
// Feltételezés: van egy `products` tábla, Prisma `Product` modellként, és a mezőnevek
// megegyeznek a `plants.ts`-ben használtakkal (snake_case). Ha a Prisma modellben más a
// névadás, csak igazítsd a `createMany` hívást, vagy a séma @map-jeit.
//
// Módosítás a kész scripthez képest: a Prisma 7 `prisma-client` generátora driver
// adaptert igényel a PrismaClient konstruktorhoz (nincs többé csupasz `new PrismaClient()`),
// és a kliens a `packages/db/generated`-ből importálódik, nem az `@prisma/client` csomagból
// (lásd packages/db/prisma/schema.prisma generator blokkja).

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/client.js';
import { plants } from './plants.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.product.deleteMany(); // idempotens újraseedeléshez
  const result = await prisma.product.createMany({ data: plants });
  console.log(`Seed kész: ${result.count} növény betöltve.`);
}

main()
  .catch((e) => {
    console.error('Seed hiba:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
