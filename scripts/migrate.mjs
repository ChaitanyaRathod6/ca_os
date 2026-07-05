import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(__dirname, "..", "supabase", "migrations");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment");
  console.error("Usage: SUPABASE_URL=<url> SUPABASE_SERVICE_ROLE_KEY=<key> node scripts/migrate.mjs");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function runMigrations() {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  if (files.length === 0) {
    console.log("No migration files found in", MIGRATIONS_DIR);
    return;
  }

  console.log(`Found ${files.length} migration file(s):\n`);

  for (const file of files) {
    const filePath = resolve(MIGRATIONS_DIR, file);
    const sql = readFileSync(filePath, "utf-8");

    console.log(`Running ${file}...`);

    const { error } = await supabase.rpc("exec_sql", { query: sql }).single();

    if (error) {
      const { error: rawError } = await supabase.rpc("__execute_sql", { query: sql });
      if (rawError) {
        console.error(`  Failed: ${rawError.message}`);
        process.exit(1);
      }
    }

    console.log(`  Done\n`);
  }

  console.log("All migrations applied successfully.");
}

runMigrations().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});