import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/features/auth/queries";
import { adoptGenerations, readState } from "@/features/workbench/store";
import { Workbench } from "@/features/workbench/workbench";

export const metadata: Metadata = { title: "Component" };

export default async function ComponentPage({
  params,
}: PageProps<"/app/components/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await adoptGenerations(user.id);
  // Someone else's component looks exactly like a missing one.
  const state = await readState(user.id, id);
  if (!state) notFound();
  return <Workbench key={state.id} initial={state} />;
}
