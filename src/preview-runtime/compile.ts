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
      throw new Error(
        `The preview can't import "${name}". It has React and this component's libraries.`,
      );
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
