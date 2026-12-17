import crypto from "node:crypto";

const KEYLEN = 32;

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, KEYLEN).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  // Soporte temporal por si algún usuario todavía tiene el PIN en texto plano durante la migración
  if (!storedHash.includes(":")) {
    return pin === storedHash;
  }

  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;

  const derived = crypto.scryptSync(pin, salt, KEYLEN);
  const original = Buffer.from(originalHex, "hex");

  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}