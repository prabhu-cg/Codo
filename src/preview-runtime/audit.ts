/* Accessibility and responsive checks, run on what the frame has rendered. */
type Axe = {
  run(
    context: Element,
    options: unknown,
  ): Promise<{
    violations: { id: string; help: string; impact?: string | null }[];
  }>;
};

export type Audit = {
  violations: { id: string; help: string }[];
  /** Pixels the content is wider than the frame. */
  overflow: number;
};

let loading: Promise<Axe> | null = null;

const loadAxe = () =>
  (loading ??= new Promise<Axe>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/preview/axe.js";
    script.onload = () => resolve((window as unknown as { axe: Axe }).axe);
    script.onerror = () => reject(new Error("Couldn't load the checker."));
    document.head.append(script);
  }));

const settle = () => new Promise((resolve) => setTimeout(resolve, 500));

export async function audit(
  container: Element,
  setTheme: (theme: "light" | "dark") => void,
): Promise<Audit> {
  const axe = await loadAxe();
  // Colours are measured at rest, not part way through a transition.
  const still = document.createElement("style");
  still.textContent =
    "*, *::before, *::after { transition: none !important; animation: none !important; }";
  document.head.append(still);
  const violations = new Map<string, string>();
  let overflow = 0;
  for (const theme of ["light", "dark"] as const) {
    setTheme(theme);
    await settle();
    const result = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
    });
    for (const v of result.violations)
      violations.set(v.id, `${v.help} (${theme})`);
    const page = document.documentElement;
    overflow = Math.max(overflow, page.scrollWidth - page.clientWidth);
  }
  still.remove();
  setTheme("light");
  return {
    violations: [...violations]
      .slice(0, 10)
      .map(([id, help]) => ({ id, help: help.slice(0, 200) })),
    overflow: Math.max(0, overflow),
  };
}
