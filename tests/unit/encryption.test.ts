import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import {
  decryptSensitiveText,
  encryptSensitiveText,
  generateSecureToken,
  hashToken,
} from "@/lib/encryption/crypto";

describe("AES-256-GCM Encryption & Token Hashing", () => {
  const TEST_KEY = crypto.randomBytes(32).toString("hex");

  it("encrypts and decrypts confidential legal notes accurately", () => {
    const original = "Confidential strategy: Cross-examine witness on Exhibit P-4.";
    const encrypted = encryptSensitiveText(original, TEST_KEY);
    const parsed = JSON.parse(encrypted);

    expect(parsed.v).toBe("v1");
    expect(parsed.alg).toBe("aes-256-gcm");
    expect(parsed.ct).not.toContain("Confidential");

    const decrypted = decryptSensitiveText(encrypted, TEST_KEY);
    expect(decrypted).toBe(original);
  });

  it("uses a unique random IV on every encryption call", () => {
    const text = "Same plaintext";
    const first = JSON.parse(encryptSensitiveText(text, TEST_KEY));
    const second = JSON.parse(encryptSensitiveText(text, TEST_KEY));

    expect(first.iv).not.toBe(second.iv);
    expect(first.ct).not.toBe(second.ct);
  });

  it("fails authentication if ciphertext or tag is tampered with", () => {
    const encrypted = encryptSensitiveText("Sensitive record", TEST_KEY);
    const parsed = JSON.parse(encrypted);
    parsed.ct = Buffer.from("tampered-payload").toString("base64");

    expect(() =>
      decryptSensitiveText(JSON.stringify(parsed), TEST_KEY)
    ).toThrow();
  });

  it("generates single-use tokens whose SHA-256 hash matches deterministically", () => {
    const { rawToken, tokenHash } = generateSecureToken();
    expect(rawToken.length).toBeGreaterThan(20);
    expect(hashToken(rawToken)).toBe(tokenHash);
    expect(tokenHash).toHaveLength(64);
  });
});
