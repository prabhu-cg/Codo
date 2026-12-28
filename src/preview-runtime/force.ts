/*
 * CSS pseudo-states cannot be switched on from script. Forcing one rewrites
 * each rule that uses it to also match an attribute, which keeps specificity
 * and works for Tailwind, Bootstrap, Material UI and Chakra alike.
 */
export type Force = "hover" | "focus" | "active" | "disabled";

const PSEUDO: Record<Exclude<Force, "disabled">, string[]> = {
  hover: ["hover"],
  focus: ["focus-visible", "focus"],
  active: ["active"],
};

/** `:hover` -> `:is(:hover,[data-codo-hover])`, leaving class names alone. */
export function forcedSelector(selector: string, force: string): string {
  const names = PSEUDO[force as keyof typeof PSEUDO] ?? [];
  if (!names.length) return selector;
  // An escaped colon belongs to a class name such as `.hover\:underline`.
  const pattern = new RegExp(`(?<!\\\\):(${names.join("|")})(?![\\w-])`, "g");
  return selector.replace(pattern, `:is(:$1,[data-codo-${force}])`);
}

const done = new WeakMap<CSSRule, Set<string>>();

function rewrite(rules: CSSRuleList, force: string) {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) {
      const seen = done.get(rule) ?? new Set();
      if (!seen.has(force)) {
        const next = forcedSelector(rule.selectorText, force);
        if (next !== rule.selectorText) rule.selectorText = next;
        done.set(rule, seen.add(force));
      }
    } else if (
      force === "hover" &&
      rule instanceof CSSMediaRule &&
      rule.conditionText.includes("hover: hover")
    ) {
      // Touch screens report no hover, which would hide a forced one.
      rule.media.mediaText = "all";
    }
    if ("cssRules" in rule) rewrite((rule as CSSGroupingRule).cssRules, force);
  }
}

export function applyForce(container: Element, force: Force) {
  if (force !== "disabled")
    for (const sheet of document.styleSheets) rewrite(sheet.cssRules, force);
  for (const element of container.querySelectorAll("*")) {
    if (force === "disabled") {
      if (
        element.matches("button, input, textarea, select") &&
        !element.hasAttribute("disabled")
      )
        element.setAttribute("disabled", "");
    } else if (!element.hasAttribute(`data-codo-${force}`)) {
      element.setAttribute(`data-codo-${force}`, "");
    }
    // Material UI styles these states with classes of its own.
    const mui = [...element.classList].some((c) => /^Mui\w+-root$/.test(c));
    const name =
      force === "disabled"
        ? "Mui-disabled"
        : force === "focus"
          ? "Mui-focusVisible"
          : null;
    if (mui && name && !element.classList.contains(name))
      element.classList.add(name);
    if (
      force === "focus" &&
      element.matches(".MuiInputBase-root:not(.Mui-focused)")
    )
      element.classList.add("Mui-focused");
  }
}
