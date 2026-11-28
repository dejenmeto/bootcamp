import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { pool } from "../config/db.js";
import { logger } from "../config/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, "../database/migrations");

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id                BIGSERIAL PRIMARY KEY,
      filename          VARCHAR(255) NOT NULL UNIQUE,
      checksum          VARCHAR(128),
      executed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      execution_time_ms INTEGER
    );
  `);
}

async function appliedFilenames() {
  const { rows } = await pool.query("SELECT filename FROM schema_migrations");
  return new Set(rows.map((r) => r.filename));
}

async function runFile(filename) {
  const fullPath = path.join(MIGRATIONS_DIR, filename);
  const sql = await fs.readFile(fullPath, "utf8");
  const checksum = crypto.createHash("sha256").update(sql).digest("hex");

  const client = await pool.connect();
  const start = Date.now();
  try {
    await client.query("BEGIN");
    await client.query(sql);
    const ms = Date.now() - start;
    await client.query(
      "INSERT INTO schema_migrations (filename, checksum, execution_time_ms) VALUES ($1, $2, $3)",
      [filename, checksum, ms],
    );
    await client.query("COMMIT");
    logger.info(`✓ ${filename} (${ms}ms)`);
  } catch (err) {
    await client.query("ROLLBACK");
    logger.error(`✗ ${filename}`, err.message);
    throw err;
  } finally {
    client.release();
  }
}

async function main() {
  try {
    await ensureMigrationsTable();
    const applied = await appliedFilenames();
    const files = (await fs.readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const pending = files.filter((f) => !applied.has(f));
    if (pending.length === 0) {
      logger.info("No pending migrations.");
      return;
    }
    logger.info(`Running ${pending.length} migration(s)…`);
    for (const file of pending) await runFile(file);
    logger.info("All migrations complete.");
  } catch (err) {
    logger.error("Migration failed", err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
