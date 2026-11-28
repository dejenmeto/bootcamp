import crypto from "node:crypto";
import { env } from "../config/env.js";

const SECRET = env.JWT_ACCESS_SECRET; // reuse existing secret
const TTL_SECONDS = 15 * 60; // 15 minutes

export function signFileUrl(fileId) {
  const expires = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = `${fileId}.${expires}`;
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex")
    .slice(0, 32);
  return `/api/files/${fileId}?expires=${expires}&sig=${signature}`;
}

export function verifyFileSignature(fileId, expires, signature) {
  if (!expires || !signature) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Number(expires) < now) return false;

  const payload = `${fileId}.${expires}`;
  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex")
    .slice(0, 32);
  return crypto.timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expected, "hex"),
  );
}
