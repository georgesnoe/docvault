import { drizzle, createPool } from 'drizzle-orm/postgres';

const pool = createPool(process.env.DATABASE_URL!);
const db = drizzle({ client: pool });

export { db };
