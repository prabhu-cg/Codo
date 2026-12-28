import type { LibraryAdapter } from "./types";

/** Plain semantic elements. Material UI and Chakra UI adapters come later. */
export const noLibrary: LibraryAdapter = {
  id: "none",
  label: "None (semantic HTML)",
  dependencies: [],
  setup: "",
};
