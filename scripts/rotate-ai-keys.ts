/**
 * Re-encrypts every stored provider key with the newest encryption key.
 * Add the new version to AI_ENCRYPTION_KEYS (keeping the old one) everywhere
 * the app runs, run `pnpm keys:rotate`, then remove the old version.
 */
import {
  currentKeyVersion,
  open,
  ownerOf,
  seal,
} from "../src/server/ai/credentials";
import { db } from "../src/server/db";

async function main() {
  const version = currentKeyVersion();
  const stale = await db.providerConnection.findMany({
    where: { keyVersion: { not: version } },
  });
  for (const row of stale) {
    const owner = ownerOf(row);
    await db.providerConnection.update({
      where: {
        userId_provider: { userId: row.userId, provider: row.provider },
        // Skip a key the user replaced while this was running.
        ciphertext: row.ciphertext,
      },
      data: seal(open(row, owner), owner),
    });
  }
  console.log(`Re-encrypted ${stale.length} key(s) with version ${version}.`);
  await db.$disconnect();
}

void main();
