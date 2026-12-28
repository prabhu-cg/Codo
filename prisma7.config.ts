// Prisma CLI configuration. Secrets live in `.env.local` (gitignored).
import { config } from "dotenv";
config({ path: ".env.local" });

import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // CLI only (migrate/studio), so it needs the non-pooled connection. Left
  // unset when absent so `prisma generate` works before a database exists.
  ...(process.env.DIRECT_URL && {
    datasource: { url: process.env.DIRECT_URL },
  }),
});
