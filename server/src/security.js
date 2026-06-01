import crypto from "crypto";

const ITERATIONS = 120000;
const KEYLEN = 32;
const DIGEST = "sha256";

export function hashPassword(plain, salt = crypto.randomBytes(16).toString("hex")) {
  const password = String(plain ?? "");
  const passwordSalt = String(salt);
  const passwordHash = crypto.pbkdf2Sync(password, passwordSalt, ITERATIONS, KEYLEN, DIGEST).toString("hex");
  return { passwordHash, passwordSalt };
}

export function verifyPassword(plain, passwordHash, passwordSalt) {
  if (!passwordHash || !passwordSalt) return false;
  const candidate = hashPassword(plain, passwordSalt).passwordHash;
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(String(passwordHash), "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function issueSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function tokenHash(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}
