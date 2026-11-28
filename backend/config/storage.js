import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { env } from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.resolve(__dirname, "../uploads");

// Ensure dir exists on boot
await fs.mkdir(UPLOAD_DIR, { recursive: true });

const PROVIDER = env.STORAGE_PROVIDER ?? "local";

export const storage = {
  provider: PROVIDER,

  /**
   * Save a buffer under a generated key. Returns { storage_key, checksum, file_size }.
   */
  async put({ buffer, originalName }) {
    if (PROVIDER === "local") {
      const ext = path.extname(originalName).toLowerCase();
      const key = `${crypto.randomUUID()}${ext}`;
      const fullPath = path.join(UPLOAD_DIR, key);
      await fs.writeFile(fullPath, buffer);
      const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
      return { storage_key: key, checksum, file_size: buffer.length };
    }
    throw new Error(`Unknown storage provider: ${PROVIDER}`);
  },

  /**
   * Read a file by storage_key. Returns a readable stream + mime hint.
   */
  async getStream(storageKey) {
    if (PROVIDER === "local") {
      const fullPath = path.join(UPLOAD_DIR, path.basename(storageKey));
      await fs.access(fullPath); // throws if missing
      const stream = (await import("node:fs")).createReadStream(fullPath);
      return { stream };
    }
    throw new Error(`Unknown storage provider: ${PROVIDER}`);
  },

  /**
   * Delete a file by storage_key.
   */
  async delete(storageKey) {
    if (PROVIDER === "local") {
      const fullPath = path.join(UPLOAD_DIR, path.basename(storageKey));
      await fs.unlink(fullPath).catch(() => {});
      return;
    }
    throw new Error(`Unknown storage provider: ${PROVIDER}`);
  },
};
