export const STAGES = {
  interpret: "Interpreting your request",
  validate: "Checking the specification",
  repair: "Fixing the specification",
  generate: "Generating code",
  build: "Validating the build",
} as const;
export type Stage = keyof typeof STAGES;
