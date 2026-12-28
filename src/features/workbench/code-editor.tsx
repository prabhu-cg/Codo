"use client";

import Editor, {
  type BeforeMount,
  DiffEditor,
  loader,
  type OnMount,
} from "@monaco-editor/react";
import { useSyncExternalStore } from "react";

// Served by Codo itself (copied by `pnpm assets`), not from a CDN.
loader.config({ paths: { vs: "/monaco/vs" } });

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
};
/** Follows Codo's own light or dark setting. */
const useEditorTheme = () =>
  useSyncExternalStore(
    subscribe,
    () =>
      document.documentElement.classList.contains("dark") ? "vs-dark" : "light",
    () => "light",
  );

/** Imports and React types aren't available here, so only syntax is checked. */
const configure: BeforeMount = (monaco) => {
  type Defaults = {
    setDiagnosticsOptions(options: object): void;
    setCompilerOptions(options: object): void;
  };
  type Api = { typescriptDefaults: Defaults; javascriptDefaults: Defaults };
  const api = ((monaco as unknown as { typescript?: Api }).typescript ??
    (monaco.languages as unknown as { typescript: Api }).typescript) as Api;
  for (const defaults of [api.typescriptDefaults, api.javascriptDefaults]) {
    defaults.setDiagnosticsOptions({ noSemanticValidation: true });
    defaults.setCompilerOptions({ jsx: 4, allowNonTsExtensions: true });
  }
};

const OPTIONS = {
  minimap: { enabled: false },
  fontSize: 13,
  fontFamily: "var(--font-geist-mono), monospace",
  tabSize: 2,
  automaticLayout: true,
  scrollBeyondLastLine: false,
  accessibilitySupport: "auto",
} as const;

const loading = (
  <p className="text-muted-foreground p-4 text-sm">Loading the editor</p>
);

export function CodeEditor({
  language,
  value,
  onChange,
  onSave,
  onReady,
}: {
  language: "ts" | "js";
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  /** Hands the parent a way to open the editor's search box. */
  onReady: (find: () => void) => void;
}) {
  const theme = useEditorTheme();
  const mount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () =>
      onSave(),
    );
    onReady(() => {
      editor.focus();
      void editor.getAction("actions.find")?.run();
    });
  };
  return (
    <Editor
      height="32rem"
      theme={theme}
      language={language === "ts" ? "typescript" : "javascript"}
      path={language === "ts" ? "component.tsx" : "component.jsx"}
      value={value}
      onChange={(next) => onChange(next ?? "")}
      beforeMount={configure}
      onMount={mount}
      loading={loading}
      options={{ ...OPTIONS, ariaLabel: "Component code" }}
    />
  );
}

export function CodeDiff({
  language,
  before,
  after,
}: {
  language: "ts" | "js";
  before: string;
  after: string;
}) {
  const theme = useEditorTheme();
  return (
    <DiffEditor
      height="32rem"
      theme={theme}
      language={language === "ts" ? "typescript" : "javascript"}
      original={before}
      modified={after}
      // Without these, closing a comparison throws inside the wrapper.
      keepCurrentOriginalModel
      keepCurrentModifiedModel
      beforeMount={configure}
      loading={loading}
      options={{
        ...OPTIONS,
        readOnly: true,
        renderSideBySide: true,
        useInlineViewWhenSpaceIsLimited: true,
      }}
    />
  );
}

export async function formatCode(
  code: string,
  language: "ts" | "js",
): Promise<string> {
  const [{ format }, estree, parser] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/estree"),
    language === "ts"
      ? import("prettier/plugins/typescript")
      : import("prettier/plugins/babel"),
  ]);
  return format(code, {
    parser: language === "ts" ? "typescript" : "babel",
    plugins: [estree, parser],
  });
}
