import { transform } from "sucrase";

/** Turns component source into a CommonJS body. Runs in the preview frame. */
export function compileComponent(
  code: string,
  modules: Record<string, unknown>,
): unknown {
  const { code: js } = transform(code, {
    transforms: ["typescript", "jsx", "imports"],
    jsxRuntime: "automatic",
    production: true,
  });
  const exports: Record<string, unknown> = {};
  const require = (name: string) => {
    if (!Object.hasOwn(modules, name))
      throw new Error(`The preview can only import React, not "${name}".`);
    return modules[name];
  };
  new Function("require", "exports", "module", js)(require, exports, {
    exports,
  });
  const component =
    exports.default ??
    Object.values(exports).find((value) => typeof value === "function");
  if (typeof component !== "function")
    throw new Error("Export the component as the default export.");
  return component;
}

const PSEUDO: Record<string, string[]> = {
  hover: ["hover"],
  focus: ["focus", "focus-visible"],
  active: ["active"],
};

/**
 * CSS pseudo-states cannot be switched on from script, so a forced state adds
 * the plain, important form of each matching class: hover:bg-x -> bg-x!
 */
export function forcedClasses(classes: string[], force: string): string[] {
  const wanted = PSEUDO[force] ?? [];
  return classes.flatMap((name) => {
    const parts = name.split(":");
    const utility = parts.pop()!;
    if (!parts.some((p) => wanted.includes(p))) return [];
    const kept = parts.filter((p) => !wanted.includes(p));
    return [[...kept, `${utility}!`].join(":")];
  });
}
