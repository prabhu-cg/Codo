import {
  type Selection,
  stackName,
  type Verdict,
} from "@/features/compatibility/registry";
import type { ComponentSpec } from "@/features/generation/spec";

/* README and reference text, written from the specification and registry. */

const list = (items: string[]) =>
  items.length ? items.map((i) => `- ${i}`).join("\n") : "- None";

/** A short example that uses the component's variants and events. */
export function usage(spec: ComponentSpec, from: string): string {
  const props = [
    ...spec.variants.map((v) => `      ${v.name}="${v.default}"`),
    ...spec.props
      .filter((p) => p.type === "event")
      .map((p) => `      ${p.name}={(value) => console.log(value)}`),
  ];
  return `import { ${spec.name} } from "${from}";

export function Example() {
  return (
    <${spec.name}${props.length ? `\n${props.join("\n")}\n    ` : " "}/>
  );
}
`;
}

export function reference(spec: ComponentSpec): string {
  const rows = [
    ...spec.props.map(
      (p) => `| \`${p.name}\` | ${p.type} | ${p.description} |`,
    ),
    ...spec.variants.map(
      (v) =>
        `| \`${v.name}\` | ${v.options.map((o) => `\`${o}\``).join(" \\| ")} | Variant, default \`${v.default}\` |`,
    ),
    "| `className` | string | Added to the outer element |",
  ];
  return `## Properties and variants

| Name | Type | Description |
| ---- | ---- | ----------- |
${rows.join("\n")}

## Behaviour

${list([...spec.interactions, ...spec.responsive])}

## Accessibility and keyboard

${list([...spec.accessibility, ...spec.keyboard])}
`;
}

export function readme(
  spec: ComponentSpec,
  selection: Selection,
  verdict: Verdict,
  peerDependencies: Record<string, string>,
): string {
  const install = Object.entries(peerDependencies)
    .map(([name, range]) => `"${name}@${range}"`)
    .join(" ");
  const ownership = verdict.ownership;
  return `# ${spec.name}

${spec.description}

React, ${selection.language === "ts" ? "TypeScript" : "JavaScript"}, ${stackName(selection)}.

## Setup

\`\`\`sh
npm install ${install}
\`\`\`

${list(verdict.configuration)}

## Usage

\`\`\`jsx
${usage(spec, `./${spec.name}`)}\`\`\`
${
  ownership
    ? `
## Styling ownership

- Layout: ${ownership.layout}
- Components: ${ownership.components}
- Tokens: ${ownership.tokens}
- Precedence: ${ownership.precedence}
`
    : ""
}
${reference(spec)}`;
}
