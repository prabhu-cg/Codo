import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { getUsage } from "@/features/generation/queries";
import {
  ManagedCard,
  ProviderCards,
} from "@/features/providers/provider-cards";
import { listConnections } from "@/features/providers/queries";

export const metadata: Metadata = { title: "Providers" };

const when = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function ProvidersPage() {
  const [{ defaultProvider, connections }, usage] = await Promise.all([
    listConnections(),
    getUsage(),
  ]);

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="Providers"
        description="The default is used for every generation and refinement. With your own key, the provider bills you and your managed generations are not used."
      />
      <ManagedCard active={!defaultProvider} {...usage} />
      <ProviderCards
        defaultProvider={defaultProvider}
        connections={connections.map((c) => ({
          ...c,
          checkedAt: `${when.format(c.checkedAt)} UTC`,
        }))}
      />
    </PageContainer>
  );
}
