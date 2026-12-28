import "server-only";
import type { Selection } from "@/features/compatibility/registry";
import { resolveStack } from "@/features/generation/adapters/registry";
import { GenerationError } from "@/features/generation/errors";
import { formatSource } from "@/features/generation/package-files";
import type { ComponentSpec } from "@/features/generation/spec";
import { readme, reference, usage } from "./docs";

export type PackageFiles = Record<string, string>;

const kebab = (name: string) =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Type definitions for the JavaScript build, taken from the TypeScript one. */
function declarations(name: string, source: string): string {
  const interfaces = source.match(/export interface [\s\S]*?\n}\n/g) ?? [];
  return `import type { ReactElement } from "react";

${interfaces.join("\n")}
export declare function ${name}(props: ${name}Props): ReactElement;
export default ${name};
`;
}

/**
 * The export adapter: a component as a package someone can drop into a
 * project. Everything but the component's source is written from the
 * specification and the registry, never by AI.
 */
export async function buildPackage({
  spec,
  code,
  selection,
  validation = "",
}: {
  spec: ComponentSpec;
  /** The component source as the user has it, hand edits included. */
  code: string;
  selection: Selection;
  /** The result of the last checks, for the documentation. */
  validation?: string;
}): Promise<PackageFiles> {
  const stack = resolveStack(selection);
  if (!stack) throw new GenerationError("unsupported_stack");
  const { language, css, library, verdict, peerDependencies } = stack;
  const { name } = spec;
  const ts = language.id === "ts";
  const ext = language.extension;

  const files: PackageFiles = {
    "package.json": `${JSON.stringify(
      {
        name: kebab(name),
        version: "0.1.0",
        description: spec.purpose,
        type: "module",
        private: true,
        exports: { ".": `./src/index.${ts ? "ts" : "js"}` },
        ...(!ts && { types: `./src/${name}.d.ts` }),
        peerDependencies,
        ...(ts && {
          devDependencies: {
            typescript: "^5.0.0",
            "@types/react": "^19.0.0",
          },
        }),
      },
      null,
      2,
    )}\n`,
    "README.md": readme(spec, selection, verdict, peerDependencies),
    [`docs/${name}.md`]: `# ${name}

${spec.description}

${reference(spec)}
## Validation

${validation || "Not checked before this export."}
`,
    [`src/${name}.${ext}`]: code,
    [`src/index.${ts ? "ts" : "js"}`]: `export * from "./${name}";
export { default } from "./${name}";
`,
    [`examples/Usage.${ext}`]: await formatSource(
      usage(spec, `../src/${name}`),
      language,
    ),
  };

  if (!ts) {
    const [source] = stack.framework.generate(spec, { css, library });
    files[`src/${name}.d.ts`] = declarations(name, source.content);
  }
  if (library)
    files[`src/providers.${ext}`] = await formatSource(
      library.providers(spec.tokens, css.id),
      language,
    );
  if (css.id === "bootstrap")
    files["src/styles.css"] = css.stylesheet(spec.tokens);
  if (css.id === "tailwind")
    files["src/styles.css"] = `${
      library ? "@layer theme, base, mui, components, utilities;\n" : ""
    }@import "tailwindcss";
@source "./";
`;
  if (ts)
    files["tsconfig.json"] = `${JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "Bundler",
          jsx: "react-jsx",
          strict: true,
          noEmit: true,
          skipLibCheck: true,
        },
        include: ["src", "examples"],
      },
      null,
      2,
    )}\n`;
  return files;
}
