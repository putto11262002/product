import { defineConfig } from "drizzle-kit";
import { resolveDatabaseUrl } from "./src/db/databaseUrl";

export default defineConfig({
  out: "./drizzle",
  schema: "./src/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: resolveDatabaseUrl(),
  },
  schemaFilter: ["product"],
  verbose: true,
  strict: true,
});
