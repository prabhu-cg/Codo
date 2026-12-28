import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LinkButton } from "@/components/link-button";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return (
    <PageContainer>
      <PageHeader title="Billing" />
      <EmptyState
        title="You are on the Free plan"
        description="Paid plans are not on sale, so there is nothing to pay."
        action={
          <LinkButton href="/pricing" variant="outline">
            See planned plans
          </LinkButton>
        }
      />
    </PageContainer>
  );
}
