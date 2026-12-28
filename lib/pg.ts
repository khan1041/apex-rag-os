
import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & { __pgPool?: Pool };

export const pgPool =
  globalForPg.__pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") globalForPg.__pgPool = pgPool;





