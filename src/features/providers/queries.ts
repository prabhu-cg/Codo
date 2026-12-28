import "server-only";
import { requireUser } from "@/features/auth/queries";
import { findModel, PROVIDERS, type ProviderId } from "@/lib/ai-catalog";
import { db } from "@/server/db";

/** Everything the browser may know. The encrypted key is never selected. */
export async function listConnections() {
  const user = await requireUser();
  const [profile, connections] = await Promise.all([
    db.profile.findUnique({
      where: { id: user.id },
      select: { defaultProvider: true },
    }),
    db.providerConnection.findMany({
      where: { userId: user.id },
      select: {
        provider: true,
        model: true,
        last4: true,
        status: true,
        checkedAt: true,
      },
    }),
  ]);
  return { defaultProvider: profile?.defaultProvider ?? null, connections };
}

/** Which AI the next generation uses, in words. */
export async function getActiveAI() {
  const { defaultProvider, connections } = await listConnections();
  const connection = connections.find((c) => c.provider === defaultProvider);
  if (!connection) return { byok: false as const };
  const id = connection.provider as ProviderId;
  return {
    byok: true as const,
    provider: PROVIDERS[id].name,
    model: findModel(id, connection.model)?.label ?? connection.model,
  };
}
