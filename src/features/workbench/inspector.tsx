"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ComponentSpec } from "@/features/generation/spec";
import { restingValues } from "./states";
import type { Values } from "./schema";

const select = "border-input bg-card h-9 w-full rounded-lg border text-sm";
type Json = Values[string];
type Scalar = "string" | "number" | "boolean" | "stringList";

function Field({
  id,
  label,
  type,
  value,
  onChange,
}: {
  id: string;
  label: string;
  type: Scalar;
  value: Json;
  onChange: (value: Json) => void;
}) {
  if (type === "boolean")
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="accent-primary size-4"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
        {label}
      </label>
    );
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-semibold">
        {label}
      </label>
      {type === "stringList" ? (
        <Textarea
          id={id}
          rows={3}
          value={Array.isArray(value) ? value.join("\n") : ""}
          onChange={(e) => onChange(e.target.value.split("\n"))}
        />
      ) : (
        <Input
          id={id}
          type={type === "number" ? "number" : "text"}
          value={String(value ?? "")}
          onChange={(e) =>
            onChange(
              type === "number" ? Number(e.target.value) : e.target.value,
            )
          }
        />
      )}
    </div>
  );
}

const empty: Record<Scalar, Json> = {
  string: "",
  number: 0,
  boolean: false,
  stringList: [],
};

function ListField({
  name,
  fields,
  items,
  onChange,
}: {
  name: string;
  fields: { name: string; type: Scalar }[];
  items: Record<string, Json>[];
  onChange: (items: Record<string, Json>[]) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold">{name}</legend>
      {items.map((item, index) => (
        <details key={index} className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer text-sm">
            {String(item[fields[0]?.name] ?? "") || `Item ${index + 1}`}
          </summary>
          <div className="space-y-2 pt-2">
            {fields.map((field) => (
              <Field
                key={field.name}
                id={`${name}-${index}-${field.name}`}
                label={field.name}
                type={field.type}
                value={item[field.name]}
                onChange={(value) =>
                  onChange(
                    items.map((entry, i) =>
                      i === index ? { ...entry, [field.name]: value } : entry,
                    ),
                  )
                }
              />
            ))}
            <Button
              size="xs"
              variant="outline"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              <Trash2 aria-hidden /> Remove item
            </Button>
          </div>
        </details>
      ))}
      <Button
        size="xs"
        variant="outline"
        disabled={items.length >= 30}
        onClick={() =>
          onChange([
            ...items,
            Object.fromEntries(fields.map((f) => [f.name, empty[f.type]])),
          ])
        }
      >
        <Plus aria-hidden /> Add item
      </Button>
    </fieldset>
  );
}

/** The value in the preview: the user's choice, else the specification's. */
function current(values: Values, name: string, defaultJson: string): Json {
  return Object.hasOwn(values, name) ? values[name] : JSON.parse(defaultJson);
}

/**
 * The values the component's own buttons can set a state to, so they can be
 * picked rather than guessed. Empty for a state that takes free input.
 */
export function stateChoices(
  spec: ComponentSpec,
  name: string,
  values: Values,
): { value: string; label: string }[] {
  const found = new Map<string, string>();
  for (const el of spec.elements) {
    const action = el.onClick;
    if (action?.type !== "setState" || action.target !== name) continue;
    const field = action.value.match(/^\{item\.([A-Za-z0-9]+)\}$/)?.[1];
    if (!field) {
      if (!action.value.includes("{")) found.set(action.value, action.value);
      continue;
    }
    const list = el.repeat?.replace(/^props\./, "");
    const prop = spec.props.find((p) => p.name === list);
    if (!prop) continue;
    const items = current(values, prop.name, prop.defaultJson);
    for (const item of items as Record<string, Json>[])
      found.set(String(item[field]), String(item.label ?? item[field]));
  }
  return [...found].map(([value, label]) => ({ value, label }));
}

/** False while a background variant has something other than the picture. */
export function showsImage(spec: ComponentSpec, values: Values): boolean {
  const variant = spec.variants.find(
    (v) => /background|^bg/i.test(v.name) && v.options.includes("image"),
  );
  return !variant || (values[variant.name] ?? variant.default) === "image";
}

/** Says so when an address isn't a picture, such as a link to a web page. */
function ImageCheck({ url }: { url: string }) {
  const [broken, setBroken] = useState("");
  useEffect(() => {
    if (!url) return;
    let current = true;
    // Half-typed addresses aren't worth a request.
    const timer = setTimeout(() => {
      const image = new Image();
      image.referrerPolicy = "no-referrer";
      image.onload = () => current && setBroken("");
      image.onerror = () => current && setBroken(url);
      image.src = url;
    }, 500);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [url]);
  return url && broken === url ? (
    <p role="alert" className="text-destructive text-xs">
      This address doesn&apos;t load as a picture. Use the image&apos;s own
      https address, not the page it is on: right-click the picture and choose
      “Copy image address”.
    </p>
  ) : null;
}

/** Large enough for a desktop banner, small enough to send on every edit. */
const MAX_SIDE = 1920;

/** The file as a data address, which the preview frame is allowed to show. */
async function readPicture(file: File) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Tries a file from this device in the preview. It is never saved. */
function ImageUpload({
  picture,
  onPicture,
}: {
  picture: string;
  onPicture: (picture: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Emptied with the picture, so the same file can be picked again.
  useEffect(() => {
    if (!picture && input.current) input.current.value = "";
  }, [picture]);
  return (
    <div className="space-y-1">
      <label htmlFor="background-file" className="text-xs font-semibold">
        Or try a file from this device
      </label>
      <Input
        ref={input}
        id="background-file"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setFailed(false);
          readPicture(file).then(onPicture, () => setFailed(true));
        }}
      />
      {failed ? (
        <p role="alert" className="text-destructive text-xs">
          That file couldn&apos;t be read. Choose a JPEG, PNG or WebP image.
        </p>
      ) : null}
      {picture ? (
        <div
          role="status"
          className="bg-primary-soft space-y-2 rounded-lg border px-3 py-2"
        >
          <p className="text-xs">
            <strong>Preview only.</strong> This picture is from your device, so
            it isn&apos;t saved with the component or included in exported code.
            To keep a picture, use its web address above.
          </p>
          <Button size="xs" variant="outline" onClick={() => onPicture("")}>
            Remove file
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function Inspector({
  spec,
  values,
  onValues,
  stateValues,
  onStateValues,
  picture,
  onPicture,
}: {
  spec: ComponentSpec;
  values: Values;
  onValues: (values: Values) => void;
  stateValues: Values;
  onStateValues: (values: Values) => void;
  /** A local file standing in for backgroundImage, as a data address. */
  picture: string;
  onPicture: (picture: string) => void;
}) {
  const set = (name: string, value: Json) =>
    onValues({ ...values, [name]: value });
  // The state buttons above the preview control these.
  const resting = restingValues(spec);
  const image = showsImage(spec, values);
  const props = spec.props.filter(
    (p) =>
      p.type !== "event" &&
      !Object.hasOwn(resting, p.name) &&
      (image || p.name !== "backgroundImage"),
  );
  const events = spec.props.filter((p) => p.type === "event");

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className="sr-only">Properties</h2>
        {props.length ? null : (
          <p className="text-muted-foreground text-sm">
            This component has no properties.
          </p>
        )}
        {props.map((p) =>
          p.type === "list" ? (
            <ListField
              key={p.name}
              name={p.name}
              fields={p.itemFields}
              items={
                current(values, p.name, p.defaultJson) as Record<string, Json>[]
              }
              onChange={(items) => set(p.name, items)}
            />
          ) : (
            <Fragment key={p.name}>
              <Field
                id={`prop-${p.name}`}
                label={p.name}
                type={p.type as "string" | "number" | "boolean"}
                value={current(values, p.name, p.defaultJson)}
                onChange={(value) => {
                  set(p.name, value);
                  // A newly typed address takes over from the file.
                  if (p.name === "backgroundImage") onPicture("");
                }}
              />
              {p.name === "backgroundImage" ? (
                <>
                  <ImageCheck
                    url={String(current(values, p.name, p.defaultJson))}
                  />
                  <ImageUpload picture={picture} onPicture={onPicture} />
                </>
              ) : null}
            </Fragment>
          ),
        )}
        {Object.keys(resting).length ? (
          <p className="text-muted-foreground text-xs">
            To see {Object.keys(resting).join(" or ")}, use the buttons above
            the preview.
          </p>
        ) : null}
        {events.length ? (
          <p className="text-muted-foreground text-xs">
            Events: {events.map((e) => e.name).join(", ")}. Calls appear under
            the preview.
          </p>
        ) : null}
      </section>

      {spec.variants.length ? (
        <section className="space-y-3 border-t pt-4">
          <h2 className="font-sans text-sm">Variants</h2>
          {spec.variants.map((v) => (
            <div key={v.name} className="space-y-1">
              <label
                htmlFor={`variant-${v.name}`}
                className="text-xs font-semibold"
              >
                {v.name}
              </label>
              <select
                id={`variant-${v.name}`}
                className={select}
                value={String(values[v.name] ?? v.default)}
                onChange={(e) => set(v.name, e.target.value)}
              >
                {v.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </div>
          ))}
        </section>
      ) : null}

      {spec.states.length ? (
        <section className="space-y-3 border-t pt-4">
          <h2 className="font-sans text-sm">Try a state</h2>
          <p className="text-muted-foreground text-xs">
            What the component remembers, such as the picked option. Set it here
            to see it in the preview. This isn&apos;t saved.
          </p>
          {spec.states.map((s) => {
            const value = current(stateValues, s.name, s.initialJson);
            const change = (next: Json) =>
              onStateValues({ ...stateValues, [s.name]: next });
            const choices =
              s.type === "string" ? stateChoices(spec, s.name, values) : [];
            return choices.length ? (
              <div key={s.name} className="space-y-1">
                <label
                  htmlFor={`state-${s.name}`}
                  className="text-xs font-semibold"
                >
                  {s.name}
                </label>
                <select
                  id={`state-${s.name}`}
                  className={select}
                  value={String(value)}
                  onChange={(e) => change(e.target.value)}
                >
                  {choices.some((c) => c.value === value) ? null : (
                    <option value={String(value)}>
                      {value === "" ? "Nothing picked" : String(value)}
                    </option>
                  )}
                  {choices.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <Field
                key={s.name}
                id={`state-${s.name}`}
                label={s.name}
                type={s.type}
                value={value}
                onChange={change}
              />
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
