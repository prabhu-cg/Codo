import { redirect } from "next/navigation";

/** The wizard is a drawer on Components; this keeps older links working. */
export default async function NewComponentPage({
  searchParams,
}: PageProps<"/app/new">) {
  const params = await searchParams;
  const query = new URLSearchParams({ new: "1" });
  for (const key of ["project", "example", "prompt"]) {
    const value = params[key];
    if (typeof value === "string") query.set(key, value);
  }
  redirect(`/app/components?${query}`);
}
