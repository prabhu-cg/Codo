/** What a Server Action returns for expected outcomes. */
export type ActionResult =
  { success: true } | { success: false; error: string };

export function invalid(error: {
  issues: { message: string }[];
}): ActionResult {
  return { success: false, error: error.issues[0]?.message ?? "Invalid input" };
}
