import "server-only";
import { createHash, randomBytes } from "node:crypto";

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes (0/o, 1/l/i)

function randomChars(n: number) {
  const bytes = randomBytes(n);
  return Array.from(bytes, (b) => ALPHA[b % ALPHA.length]).join("");
}

/** "Maya Rose" → "maya-rose-x7k2" (falls back to "you" for names with no latin letters) */
export function makeSlug(name: string) {
  const base =
    name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 20)
      .replace(/-+$/g, "") || "you";
  return `${base}-${randomChars(4)}`;
}

/** 43-char url-safe secret */
export const makeManageToken = () => randomBytes(32).toString("base64url");

/** salted hash so raw IPs are never stored */
export const hashKey = (value: string) =>
  createHash("sha256")
    .update(`${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}:${value}`)
    .digest("hex")
    .slice(0, 32);
