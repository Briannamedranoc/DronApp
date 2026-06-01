import crypto from "crypto";

const ITERATIONS = 120000;
const KEYLEN = 32;
const DIGEST = "sha256";

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const pass = String(password ?? "");
  const passwordSalt = String(salt);
  const passwordHash = crypto.pbkdf2Sync(pass, passwordSalt, ITERATIONS, KEYLEN, DIGEST).toString("hex");
  return { passwordHash, passwordSalt };
}

export function verifyPassword(password, passwordHash, passwordSalt) {
  if (!passwordHash || !passwordSalt) return false;
  const candidate = hashPassword(password, passwordSalt).passwordHash;
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(String(passwordHash), "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
