import { drizzle } from "drizzle-orm/node-postgres";
import { getPool } from "./client";
import * as schema from "./schema";

/**
 * Drizzle handle over the same pool the CMS uses. The CMS itself runs raw SQL
 * through `sqlDatabase()`; this is here for typed queries in new code.
 */
export function getDb() {
  return drizzle(getPool(), { schema });
}
