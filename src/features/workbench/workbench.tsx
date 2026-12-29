"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { strToU8, zipSync } from "fflate";
import {
  Copy,
  Download,
  Monitor,
  Moon,
  RefreshCw,
  Ruler,
  Search,
  Smartphone,
  StretchHorizontal,
  Sun,
  Tablet,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { optionLabel } from "@/features/compatibility/registry";
import { removals } from "@/features/generation/patch";
import {
  duplicateComponent,
  exportPackage,
  loadVersion,
  loadWorkbench,
  saveDefaults,
  saveDraft,
  saveVersion,
  switchVersion,
} from "./actions";
import { Inspector } from "./inspector";
import { Preview } from "./preview";
import { type Checked, Quality } from "./quality";
import { Refine } from "./refine";
import type { Snapshot, Values, Version, WorkbenchState } from "./schema";
import { showState, STATES, type StateKey, withInitialState } from "./states";

const loadingEditor = () => (
  <p className="text-muted-foreground p-4 text-sm">Loading the editor</p>
);
const CodeEditor = dynamic(
  () => import("./code-editor").then((m) => m.CodeEditor),
  { ssr: false, loading: loadingEditor },
);
const CodeDiff = dynamic(
  () => import("./code-editor").then((m) => m.CodeDiff),
  { ssr: false, loading: loadingEditor },
);

const VIEWPORTS = {
  full: { label: "Full width", icon: StretchHorizontal, width: 0, height: 520 },
  desktop: { label: "Desktop", icon: Monitor, width: 1280, height: 720 },
  tablet: { label: "Tablet", icon: Tablet, width: 768, height: 900 },
  mobile: { label: "Mobile", icon: Smartphone, width: 390, height: 720 },
  custom: { label: "Custom", icon: Ruler, width: 1024, height: 640 },
};
type Viewport = keyof typeof VIEWPORTS;
type View = "preview" | "code" | "split";

const NARROW = "(max-width: 40rem)";
const subscribeNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const SOURCE = { GENERATED: "Generated", REFINED: "Refined", EDITED: "Saved" };
const segmented = "bg-surface flex gap-0.5 rounded-full border p-0.5";

const snapshotOf = (s: WorkbenchState): Snapshot =>
  s.draft ?? { code: s.current.code, values: s.current.values };

const clamp = (value: string, fallback: number) => {
  const n = Math.round(Number(value));
  return n >= 240 && n <= 2560 ? n : fallback;
};

function Toggle({
  pressed,
  onClick,
  children,
  label,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
  /** For a button that shows only an icon. */
  label?: string;
}) {
  return (
    <Button
      size="xs"
      variant={pressed ? "secondary" : "ghost"}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function Facts({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="text-xs font-semibold">{title}</h3>
      <ul className="text-muted-foreground mt-1 space-y-1 text-xs">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Removed({ before, after }: { before: Version; after: Version }) {
  const gone = removals(before.spec, after.spec);
  return (
    <p className="text-muted-foreground text-xs">
      {gone.length
        ? `This removes: ${gone.join(", ")}.`
        : "Every property, variant, state and element is still there."}
    </p>
  );
}

function download(
  name: string,
  content: BlobPart,
  type: string = "text/plain",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function Workbench({
  initial,
  refineCost,
}: {
  initial: WorkbenchState;
  /** Which AI a refinement will use. */
  refineCost: string;
}) {
  const router = useRouter();
  const [server, setServer] = useState(initial);
  const [snapshot, setSnapshot] = useState(() => snapshotOf(initial));
  const [saving, setSaving] = useState<"saved" | "saving" | "failed">("saved");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stateValues, setStateValues] = useState<Values>({});
  // A local background file: shown in the preview, never saved.
  const [picture, setPicture] = useState("");
  const [shownState, setShownState] = useState<StateKey>("default");
  // Until one is chosen, a phone gets the phone viewport.
  const narrow = useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
  const [chosen, setViewport] = useState<Viewport | null>(null);
  const viewport = chosen ?? (narrow ? "mobile" : "full");
  const [custom, setCustom] = useState({ width: 1024, height: 640 });
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [refreshes, setRefreshes] = useState(0);
  const [view, setView] = useState<View>("preview");
  const [log, setLog] = useState<string[]>([]);
  const [compare, setCompare] = useState<{
    version: Version;
    proposal: boolean;
  } | null>(null);
  const [checked, setChecked] = useState<Checked | null>(null);
  const find = useRef<() => void>(() => {});
  const viewBefore = useRef<View>("preview");
  const codePanel = useRef<HTMLElement>(null);

  const { current, language } = server;
  const { code, values } = snapshot;
  const dirty =
    code !== current.code ||
    JSON.stringify(values) !== JSON.stringify(current.values);

  /*
   * Autosave. Writes are queued so each carries the revision the last one
   * returned; a conflict stops saving rather than overwriting.
   */
  const revision = useRef(initial.revision);
  const saved = useRef(JSON.stringify(initial.draft));
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const conflicted = useRef(false);
  const unsaved = dirty ? snapshot : null;
  const pending = JSON.stringify(unsaved);

  useEffect(() => {
    if (pending === saved.current || conflicted.current) return;
    setSaving("saving");
    const timer = setTimeout(() => {
      queue.current = queue.current.then(async () => {
        if (pending === saved.current || conflicted.current) return;
        const result = await saveDraft(
          initial.id,
          revision.current,
          JSON.parse(pending),
        ).catch(() => ({ success: false as const, error: "Couldn't save." }));
        if (result.success) {
          revision.current = result.revision;
          saved.current = pending;
          setSaving("saved");
        } else {
          conflicted.current = result.error.includes("somewhere else");
          setSaving("failed");
          setProblem(result.error);
        }
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [pending, initial.id]);

  // On narrow screens the side panel is below, so bring the comparison up.
  useEffect(() => {
    if (compare) codePanel.current?.scrollIntoView({ block: "nearest" });
  }, [compare]);

  useEffect(() => {
    if (saving === "saved") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);

  function adopt(state: WorkbenchState) {
    revision.current = state.revision;
    saved.current = JSON.stringify(state.draft);
    setServer(state);
    setSnapshot(snapshotOf(state));
    setStateValues({});
    setShownState("default");
    if (compare) closeCompare();
    setSaving("saved");
    setProblem(null);
  }

  /** Runs a change that returns the whole state, after any autosave. */
  async function run(
    work: (
      revision: number,
    ) => Promise<
      | { success: true; state: WorkbenchState }
      | { success: false; error: string }
    >,
    done: string,
  ) {
    setBusy(true);
    setProblem(null);
    // Stops a pending autosave from racing this change.
    saved.current = pending;
    try {
      await queue.current;
      const result = await work(revision.current);
      if (result.success) {
        adopt(result.state);
        toast.success(done);
      } else {
        saved.current = "";
        setProblem(result.error);
      }
    } catch {
      saved.current = "";
      setProblem("The connection was lost. Try again.");
    }
    setBusy(false);
  }

  const save = () => {
    if (!dirty || busy) return;
    void run(
      (r) => saveVersion(server.id, r, snapshot),
      "Saved as a new version",
    );
  };
  const restore = (number: number, message: string) =>
    run((r) => switchVersion(server.id, r, number, unsaved), message);

  // The editor keeps the first handler it is given.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  async function open(number: number, proposal = false) {
    const result = await loadVersion(server.id, number);
    if (!result.success) return setProblem(result.error);
    if (!compare) viewBefore.current = view;
    setCompare({ version: result.version, proposal });
    setView("code");
  }

  /** Back to whatever was on screen before comparing. */
  function closeCompare() {
    setCompare(null);
    setView(viewBefore.current);
  }

  /** After a refinement: list the new version and show it for a decision. */
  async function refined(number: number | undefined) {
    const result = await loadWorkbench(server.id);
    if (!result.success) return setProblem(result.error);
    setServer(result.state);
    revision.current = result.state.revision;
    await open(number ?? result.state.versions[0].number, true);
  }

  // What the preview is given: the chosen state applied over the edits.
  const base = useMemo(() => {
    const next = Object.entries(stateValues).reduce(
      (source, [name, value]) => withInitialState(source, name, value),
      code,
    );
    return { code: next, values };
  }, [code, values, stateValues]);
  const shown = showState(shownState, current.spec, base) ?? {
    ...base,
    force: null,
  };
  const size = viewport === "custom" ? custom : VIEWPORTS[viewport as Viewport];
  const onEvent = useCallback(
    (name: string, value: string) =>
      setLog((entries) => [`${name}(${value})`, ...entries].slice(0, 5)),
    [],
  );

  const copy = () =>
    navigator.clipboard.writeText(code).then(
      () => toast.success("Copied the code"),
      () => toast.error("Couldn't copy. Select the text instead."),
    );
  const stack = `${server.css}-${server.library}`;
  const events = current.spec.props
    .filter((p) => p.type === "event")
    .map((p) => p.name);

  async function downloadZip() {
    setBusy(true);
    const result = await exportPackage(
      server.id,
      code,
      // Only results for this exact code go into the documentation.
      checked?.code === code ? checked.checks : [],
    ).catch(() => ({
      success: false as const,
      error: "The connection was lost. Try again.",
    }));
    setBusy(false);
    if (!result.success) return setProblem(result.error);
    const root = `${current.spec.name}/`;
    const zip = zipSync(
      Object.fromEntries(
        Object.entries(result.files).map(([path, content]) => [
          root + path,
          strToU8(content),
        ]),
      ),
    );
    download(`${current.spec.name}.zip`, zip.slice(), "application/zip");
  }

  const file = `${current.spec.name}.${language === "ts" ? "tsx" : "jsx"}`;

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="View" className={segmented}>
        {(["preview", "code", "split"] as const).map((key) => (
          <Toggle key={key} pressed={view === key} onClick={() => setView(key)}>
            {title(key)}
          </Toggle>
        ))}
      </div>
      {view !== "code" ? (
        <>
          <div role="group" aria-label="Viewport" className={segmented}>
            {(Object.keys(VIEWPORTS) as Viewport[]).map((key) => {
              const { label, icon: Icon } = VIEWPORTS[key];
              return (
                <Toggle
                  key={key}
                  label={label}
                  pressed={viewport === key}
                  onClick={() => setViewport(key)}
                >
                  <Icon aria-hidden />
                </Toggle>
              );
            })}
          </div>
          {viewport === "custom" ? (
            <div className="flex items-center gap-1">
              {(["width", "height"] as const).map((side) => (
                <Input
                  key={side}
                  type="number"
                  aria-label={`Viewport ${side}`}
                  className="h-8 w-20"
                  defaultValue={custom[side]}
                  onChange={(e) =>
                    setCustom((c) => ({
                      ...c,
                      [side]: clamp(e.target.value, c[side]),
                    }))
                  }
                />
              ))}
            </div>
          ) : null}
          <div className="ml-auto flex gap-1">
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Preview in ${theme === "light" ? "dark" : "light"} mode`}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? <Moon aria-hidden /> : <Sun aria-hidden />}
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Refresh"
              title="Refresh"
              onClick={() => {
                setRefreshes((n) => n + 1);
                setLog([]);
              }}
            >
              <RefreshCw aria-hidden />
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );

  const preview = (
    <section aria-label="Preview" className="space-y-2">
      {/* Only the states this component has. */}
      <div role="group" aria-label="State" className="flex flex-wrap gap-1">
        {STATES.filter(
          (state) => showState(state, current.spec, base) !== null,
        ).map((state) => (
          <Toggle
            key={state}
            pressed={shownState === state}
            onClick={() => setShownState(state)}
          >
            {title(state)}
          </Toggle>
        ))}
      </div>
      <Preview
        key={`${stack}-${refreshes}`}
        controls
        stack={stack}
        width={size.width}
        height={size.height}
        onEvent={onEvent}
        render={{
          code: shown.code,
          props: picture
            ? { ...shown.values, backgroundImage: picture }
            : shown.values,
          force: shown.force,
          theme,
          tokens: current.spec.tokens,
          events,
        }}
      />
      {log.length ? (
        <ul
          aria-label="Events from the preview"
          aria-live="polite"
          className="text-muted-foreground font-mono text-xs"
        >
          {log.map((entry, i) => (
            <li key={i} className="truncate">
              {entry}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );

  const editor = (
    <section
      ref={codePanel}
      aria-label="Code"
      className="bg-card rounded-card overflow-hidden border"
    >
      {compare ? (
        <>
          <div className="bg-surface space-y-2 border-b px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-sm font-semibold">
                {compare.proposal
                  ? `Proposed version ${compare.version.number}, compared with yours`
                  : `Version ${compare.version.number} (left) and your code (right)`}
              </p>
              {compare.proposal ? (
                <Button
                  size="xs"
                  disabled={busy}
                  onClick={() =>
                    restore(compare.version.number, "Using the new version")
                  }
                >
                  Use this version
                </Button>
              ) : null}
              <Button size="xs" variant="outline" onClick={closeCompare}>
                {compare.proposal ? "Keep current" : "Close comparison"}
              </Button>
            </div>
            {compare.proposal ? (
              <Removed before={current} after={compare.version} />
            ) : null}
          </div>
          <CodeDiff
            language={language}
            before={compare.proposal ? code : compare.version.code}
            after={compare.proposal ? compare.version.code : code}
          />
        </>
      ) : (
        <>
          <div className="bg-surface flex flex-wrap items-center gap-1 border-b px-3 py-2">
            <p className="mr-auto font-mono text-xs">{file}</p>
            <Button size="xs" variant="ghost" onClick={() => find.current()}>
              <Search aria-hidden /> Find
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={async () => {
                const { formatCode } = await import("./code-editor");
                formatCode(code, language).then(
                  (next) => setSnapshot((s) => ({ ...s, code: next })),
                  () => toast.error("Fix the syntax errors first."),
                );
              }}
            >
              Format
            </Button>
            <Button size="xs" variant="ghost" onClick={copy}>
              <Copy aria-hidden /> Copy
            </Button>
          </div>
          <CodeEditor
            language={language}
            value={code}
            onChange={(next) => setSnapshot((s) => ({ ...s, code: next }))}
            onSave={() => saveRef.current()}
            onReady={(open) => (find.current = open)}
          />
        </>
      )}
    </section>
  );

  return (
    <div className="@container mx-auto w-full max-w-[1760px] space-y-4 px-4 py-4 sm:px-6">
      <Link
        href="/app/components"
        className="text-primary-text text-sm underline"
      >
        All components
      </Link>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 basis-full @2xl:flex-1 @2xl:basis-0">
          <h1 className="text-[28px] leading-tight break-words">
            {server.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">React</Badge>
            <Badge variant="outline">
              {language === "ts" ? "TypeScript" : "JavaScript"}
            </Badge>
            {server.css !== "none" ? (
              <Badge variant="outline">{optionLabel("css", server.css)}</Badge>
            ) : null}
            {server.library !== "none" ? (
              <Badge variant="outline">
                {optionLabel("library", server.library)}
              </Badge>
            ) : null}
            {server.project ? (
              <Badge variant="soft">{server.project.name}</Badge>
            ) : null}
            <span role="status" className="text-muted-foreground ml-2 text-xs">
              Version {server.currentNumber}
              {saving === "saving"
                ? ", saving edits"
                : saving === "failed"
                  ? ", edits not saved"
                  : dirty
                    ? ", with autosaved edits"
                    : ""}
            </span>
          </div>
        </div>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy || (!dirty && current.baseNumber === current.number)}
          onClick={() =>
            restore(current.baseNumber, "Back to the generated version")
          }
        >
          Reset to generated
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await queue.current;
            const result = await duplicateComponent(server.id);
            setBusy(false);
            if (!result.success) return setProblem(result.error);
            toast.success("Duplicated");
            router.push(`/app/components/${result.id}`);
          }}
        >
          Duplicate
        </Button>
        <Button size="sm" disabled={busy || !dirty} onClick={save}>
          Save version
        </Button>
      </div>
      {problem ? (
        <p
          role="alert"
          className="bg-destructive-soft text-destructive rounded-lg border px-3 py-2 text-sm"
        >
          {problem}
        </p>
      ) : null}

      {server.outdated && code === current.code ? (
        <div className="bg-primary-soft flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3">
          <p className="mr-auto max-w-[75ch] text-sm">
            <strong>This component is out of date.</strong> Codo now builds it
            better. Rebuilding is free, keeps your property values and leaves
            this version in History.
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              run(
                (r) => saveDefaults(server.id, r, values, true),
                "Rebuilt as a new version",
              )
            }
          >
            Rebuild
          </Button>
        </div>
      ) : null}

      {/* Columns follow the room there is: the app sidebar takes some of it.
          Narrow, everything stacks with the preview first. */}
      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:grid-rows-[auto_1fr]">
        <div className="min-w-0 space-y-3">
          {toolbar}
          {view !== "code" ? preview : null}
          {view !== "preview" ? editor : null}
        </div>

        <aside
          aria-label="Component tools"
          className="bg-card rounded-card min-w-0 border p-4 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1"
        >
          <Tabs defaultValue="properties">
            <TabsList
              variant="line"
              className="grid w-full grid-cols-4 gap-0 border-b p-0 pb-1"
            >
              <TabsTrigger value="properties">Properties</TabsTrigger>
              <TabsTrigger value="refine">Refine</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
              <TabsTrigger value="export">Export</TabsTrigger>
            </TabsList>
            {/* Kept mounted, so a half-written refinement is not lost. */}
            <TabsContent
              keepMounted
              value="properties"
              className="space-y-4 p-1"
            >
              <Inspector
                picture={picture}
                onPicture={setPicture}
                spec={current.spec}
                values={values}
                onValues={(next) =>
                  setSnapshot((s) => ({ ...s, values: next }))
                }
                stateValues={stateValues}
                onStateValues={setStateValues}
              />
              {Object.keys(values).length ? (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={
                      busy || current.handEdited || code !== current.code
                    }
                    title={
                      current.handEdited || code !== current.code
                        ? "The code has hand edits, which new defaults would overwrite."
                        : undefined
                    }
                    onClick={() =>
                      run(
                        (r) => saveDefaults(server.id, r, values),
                        "Saved as the new defaults",
                      )
                    }
                  >
                    Make these the defaults
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setSnapshot((s) => ({ ...s, values: {} }))}
                  >
                    Clear values
                  </Button>
                </div>
              ) : null}
            </TabsContent>
            <TabsContent keepMounted value="refine" className="p-1">
              <Refine
                componentId={server.id}
                requirements={current.requirements}
                handEdited={current.handEdited || code !== current.code}
                versionNumber={current.number}
                disabled={busy}
                cost={refineCost}
                beforeStart={async () => void (await queue.current)}
                onDone={refined}
              />
            </TabsContent>
            <TabsContent keepMounted value="history" className="p-1">
              <ul className="space-y-3">
                {server.versions.map((v) => (
                  <li
                    key={v.number}
                    className="border-b pb-3 text-sm last:border-0 last:pb-0"
                  >
                    <p className="break-words">
                      <span className="font-semibold">{v.number}.</span>{" "}
                      {v.label}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {SOURCE[v.source]} ·{" "}
                      <time dateTime={v.createdAt} suppressHydrationWarning>
                        {new Date(v.createdAt).toLocaleString()}
                      </time>
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      <Button
                        size="xs"
                        variant="outline"
                        aria-label={`Compare version ${v.number}`}
                        onClick={() => open(v.number)}
                      >
                        Compare
                      </Button>
                      {v.number === server.currentNumber ? (
                        <Badge variant="soft">Current</Badge>
                      ) : (
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={busy}
                          aria-label={`Restore version ${v.number}`}
                          onClick={() =>
                            restore(v.number, `Restored version ${v.number}`)
                          }
                        >
                          Restore
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </TabsContent>
            <TabsContent keepMounted value="export" className="space-y-3 p-1">
              <Button
                size="sm"
                variant="outline"
                className="w-full justify-start"
                disabled={busy}
                onClick={downloadZip}
              >
                <Download aria-hidden /> Download package (.zip)
              </Button>
              <div className="grid gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={copy}
                >
                  <Copy aria-hidden /> Copy code
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => download(file, code)}
                >
                  <Download aria-hidden /> {file}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => download("README.md", current.readme)}
                >
                  <Download aria-hidden /> README.md
                </Button>
              </div>
              <p className="text-muted-foreground text-xs">
                The package has the source, types, styles, setup, an example and
                documentation. The code&apos;s own defaults are exported; use
                “Make these the defaults” to include your values.
              </p>
            </TabsContent>
          </Tabs>
        </aside>

        <div className="min-w-0 space-y-3 @4xl:col-start-1">
          <Quality
            componentId={server.id}
            code={code}
            stack={stack}
            tokens={current.spec.tokens}
            events={events}
            result={checked}
            onResult={setChecked}
          />
          <details className="bg-card rounded-card border p-4">
            <summary className="cursor-pointer text-sm font-semibold">
              About this component
            </summary>
            <div className="mt-3 max-w-[75ch] space-y-3">
              <p className="text-sm">{current.spec.description}</p>
              <Facts title="Your request" items={[server.prompt]} />
              <Facts
                title="Dependencies"
                items={current.spec.dependencies.map(
                  (d) => `${d.name} ${d.version} (${d.kind})`,
                )}
              />
              <Facts
                title="Accessibility"
                items={[
                  ...current.spec.accessibility,
                  ...current.spec.keyboard,
                ]}
              />
              <details>
                <summary className="cursor-pointer text-xs font-semibold">
                  Specification (version {current.spec.specVersion})
                </summary>
                <pre
                  tabIndex={0}
                  aria-label="Specification JSON"
                  className="bg-surface mt-2 max-h-80 overflow-auto rounded-lg border p-3 font-mono text-xs"
                >
                  {JSON.stringify(current.spec, null, 2)}
                </pre>
              </details>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
