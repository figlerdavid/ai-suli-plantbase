import { queryReadonly } from './db-readonly.js';
import type { Tool } from './tool.js';

const LIST_CATEGORIES_QUERY = `SELECT DISTINCT category, COUNT(*) OVER (PARTITION BY category) AS product_count
FROM products
ORDER BY category
LIMIT 25`;

export function createListCategoriesTool(databaseUrlReadonly: string): Tool {
  return {
    spec: {
      name: 'listCategories',
      description:
        'A katalógusban szereplő összes kategóriát listázza ki, kategóriánként a hozzá tartozó termékek darabszámával. Nincs bemeneti paramétere.',
      input_schema: { type: 'object', properties: {} },
    },
    run: async () => {
      try {
        const rows = await queryReadonly(
          databaseUrlReadonly,
          LIST_CATEGORIES_QUERY,
        );
        return { content: JSON.stringify(rows), isError: false };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Ismeretlen adatbázis-hiba';
        return {
          content: `Hiba a kategóriák lekérdezésekor: ${message}`,
          isError: true,
        };
      }
    },
  };
}
