import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { pool } from "../config/db.js";
import { logger } from "../config/logger.js";
import { seedPermissions } from "../database/seeders/permissions.seeder.js";
import { userRepository } from "../repositories/user.repository.js";
import { hashPassword } from "../utils/password.js";
import { withTransaction } from "../config/db.js";

async function prompt(rl, q, { silent = false } = {}) {
  if (!silent) return rl.question(q);
  // crude masked input
  process.stdout.write(q);
  return new Promise((resolve) => {
    const onData = (char) => {
      const s = char.toString();
      if (s === "\n" || s === "\r" || s === "\u0004") {
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(buffer);
      } else if (s === "\u0003") {
        process.exit(1);
      } else if (s === "\u007f" || s === "\b") {
        buffer = buffer.slice(0, -1);
      } else {
        buffer += s;
      }
    };
    let buffer = "";
    stdin.on("data", onData);
    stdin.setRawMode?.(true);
    stdin.resume();
  });
}

async function main() {
  const rl = readline.createInterface({ input: stdin, output: stdout });

  logger.info("Seeding permissions and default role mappings…");
  await seedPermissions();

  const email = (await prompt(rl, "Super admin email: ")).trim().toLowerCase();
  const firstName = (await prompt(rl, "First name: ")).trim();
  const lastName = (await prompt(rl, "Last name: ")).trim();
  const password = await prompt(rl, "Password (min 8): ", { silent: true });

  if (!email || !firstName || !lastName || password.length < 8) {
    logger.error("Invalid input. Aborting.");
    rl.close();
    await pool.end();
    process.exit(1);
  }

  const existing = await userRepository.findByEmail(email);
  if (existing) {
    logger.error(`User with email ${email} already exists.`);
    rl.close();
    await pool.end();
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const user = await withTransaction(async (client) => {
    const created = await userRepository.createWithProfile(
      { email, passwordHash, firstName, lastName },
      client,
    );
    await userRepository.assignRole(created.id, "super_admin", null, client);
    return created;
  });

  logger.info(`✓ Super admin created: ${user.email} (${user.id})`);
  rl.close();
  await pool.end();
}

main().catch(async (err) => {
  logger.error("create-super-admin failed", err);
  await pool.end();
  process.exit(1);
});
