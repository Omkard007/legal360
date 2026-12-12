import "server-only";
import crypto from "node:crypto";

const ENCRYPTION_VERSION = "v1";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;

export interface EncryptedPayload {
  v: string;
  alg: string;
  iv: string;
  tag: string;
  ct: string;
}

/**
 * Derives/validates the 32-byte AES-256 encryption key from APP_ENCRYPTION_KEY.
 * Accepts either a 64-character hex string or a 32-byte base64 string.
 */
function getEncryptionKey(overrideKey?: string): Buffer {
  const raw = (overrideKey ?? process.env.APP_ENCRYPTION_KEY)?.trim();
  if (!raw) {
    throw new Error(
      "APP_ENCRYPTION_KEY is not configured. Cannot perform application-level encryption."
    );
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  const base64Buf = Buffer.from(raw, "base64");
  if (base64Buf.length === 32) {
    return base64Buf;
  }

  throw new Error(
    "APP_ENCRYPTION_KEY must be a 64-character hex string or a 32-byte base64 key."
  );
}

/**
 * Encrypts sensitive plaintext using AES-256-GCM with a cryptographically random 12-byte IV.
 * Returns a serialized JSON envelope storing version, algorithm, IV, authentication tag, and ciphertext.
 */
export function encryptSensitiveText(
  plaintext: string,
  overrideKey?: string
): string {
  const key = getEncryptionKey(overrideKey);
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  const payload: EncryptedPayload = {
    v: ENCRYPTION_VERSION,
    alg: ALGORITHM,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: encrypted.toString("base64"),
  };

  return JSON.stringify(payload);
}

/**
 * Decrypts a serialized AES-256-GCM envelope. Throws if tampered or key is invalid.
 */
export function decryptSensitiveText(
  serializedPayload: string,
  overrideKey?: string
): string {
  const key = getEncryptionKey(overrideKey);
  const parsed = JSON.parse(serializedPayload) as Partial<EncryptedPayload>;

  if (
    parsed.v !== ENCRYPTION_VERSION ||
    parsed.alg !== ALGORITHM ||
    !parsed.iv ||
    !parsed.tag ||
    !parsed.ct
  ) {
    throw new Error("Invalid encrypted payload format.");
  }

  const iv = Buffer.from(parsed.iv, "base64");
  const tag = Buffer.from(parsed.tag, "base64");
  const ciphertext = Buffer.from(parsed.ct, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * Safely decrypts an optional database field, returning null if empty or undecryptable.
 */
export function tryDecryptSensitiveText(
  serializedPayload: string | null | undefined,
  overrideKey?: string
): string | null {
  if (!serializedPayload) return null;
  try {
    return decryptSensitiveText(serializedPayload, overrideKey);
  } catch {
    return null;
  }
}

/**
 * Generates a cryptographically random single-use token and its SHA-256 hash.
 */
export function generateSecureToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Computes a SHA-256 hex digest of a raw invitation/verification token.
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}
