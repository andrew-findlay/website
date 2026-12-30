/** Load public CSV seeds into the browser database by column name. */
import type { AsyncDuckDB } from '@duckdb/duckdb-wasm';

const SEEDS = [
  'person',
  'contact_method',
  'social_profile',
  'employer',
  'role',
  'role_achievement',
  'skill_category',
  'skill',
  'person_skill',
  'role_skill',
  'education',
  'certification',
  'project',
  'project_skill',
] as const;

type SeedName = typeof SEEDS[number];

/**
 * Resolve the URL for a seed CSV.
 * Works both locally (Vite dev server) and in production (Vercel).
 */
function seedUrl(name: SeedName): string {
  return new URL(`../public/seeds/${name}.csv`, import.meta.url).href;
}

/**
 * Fetch a CSV file and return its text content.
 */
async function fetchCsv(name: SeedName): Promise<string> {
  const url = seedUrl(name);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch seed CSV: ${name} (${response.status} ${url})`);
  }
  return response.text();
}

/**
 * Load all seed CSVs into DuckDB in dependency order.
 * Each CSV is registered as a virtual file then read via read_csv_auto().
 */
export async function loadSeedsFromCsv(db: AsyncDuckDB): Promise<void> {
  const conn = await db.connect();

  try {
    for (const name of SEEDS) {
      const csvText = await fetchCsv(name);

      // Register CSV as an in-memory file that DuckDB can read
      await db.registerFileText(`seed_${name}.csv`, csvText);

      // Match CSV fields to table columns by name so schema defaults are used for
      // omitted fields such as person.source and person_skill.highlighted.
      await conn.query(
        `INSERT INTO ${name} BY NAME SELECT * FROM read_csv_auto('seed_${name}.csv', header=true, nullstr='');`
      );
    }
  } finally {
    await conn.close();
  }
}
