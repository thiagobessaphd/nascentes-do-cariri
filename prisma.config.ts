import "dotenv/config";
import { defineConfig } from "prisma/config";
import { resolveDatabaseUrl } from './src/lib/db/database-url';

const hasDatabase = process.env.DATABASE_URL || process.env.TIDB_HOST;
const databaseUrl = hasDatabase ? resolveDatabaseUrl() : undefined;
if (databaseUrl) process.env.DATABASE_URL = databaseUrl;

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
