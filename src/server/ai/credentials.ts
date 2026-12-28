import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/*
 * AES-256-GCM for users' provider keys. The encryption keys come from the
 * environment, outside the database, as `version:base64` pairs:
 *
 *   AI_ENCRYPTION_KEYS="2:<new key>,1:<old key>"
 *
 * The highest version encrypts; every listed version can still decrypt.
 */
export type Sealed = {
  ciphertext: string;
  iv: string;
  tag: string;
  keyVersion: number;
};

function keyring(): Map<number, Buffer> {
  const keys = new Map<number, Buffer>();
  for (const entry of (process.env.AI_ENCRYPTION_KEYS ?? "").split(",")) {
    if (!entry.trim()) continue;
    const [version, encoded] = entry.trim().split(":");
    const key = Buffer.from(encoded ?? "", "base64");
    if (!/^[1-9]\d*$/.test(version) || key.length !== 32)
      // Says nothing about the value, which may be a real key.
      throw new Error("AI_ENCRYPTION_KEYS is malformed");
    keys.set(Number(version), key);
  }
  return keys;
}

export const currentKeyVersion = () => Math.max(0, ...keyring().keys());

export const encryptionConfigured = () => currentKeyVersion() > 0;

/** `owner` binds the ciphertext to its row, so it cannot be moved to another. */
export function seal(secret: string, owner: string): Sealed {
  const keyVersion = currentKeyVersion();
  const key = keyring().get(keyVersion);
  if (!key) throw new Error("AI_ENCRYPTION_KEYS is not set");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(owner));
  const ciphertext = Buffer.concat([cipher.update(secret), cipher.final()]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    keyVersion,
  };
}

export function open(sealed: Sealed, owner: string): string {
  const key = keyring().get(sealed.keyVersion);
  if (!key) throw new Error(`No encryption key version ${sealed.keyVersion}`);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(sealed.iv, "base64"),
    { authTagLength: 16 },
  );
  decipher.setAAD(Buffer.from(owner));
  decipher.setAuthTag(Buffer.from(sealed.tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(sealed.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

export const ownerOf = (row: { userId: string; provider: string }) =>
  `${row.userId}:${row.provider}`;
