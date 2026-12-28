"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ComponentSpec } from "@/features/generation/spec";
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

export function Inspector({
  spec,
  values,
  onValues,
  stateValues,
  onStateValues,
}: {
  spec: ComponentSpec;
  values: Values;
  onValues: (values: Values) => void;
  stateValues: Values;
  onStateValues: (values: Values) => void;
}) {
  const set = (name: string, value: Json) =>
    onValues({ ...values, [name]: value });
  const props = spec.props.filter((p) => p.type !== "event");
  const events = spec.props.filter((p) => p.type === "event");

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className="font-sans text-sm">Properties</h2>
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
            <Field
              key={p.name}
              id={`prop-${p.name}`}
              label={p.name}
              type={p.type as "string" | "number" | "boolean"}
              value={current(values, p.name, p.defaultJson)}
              onChange={(value) => set(p.name, value)}
            />
          ),
        )}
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
          <h2 className="font-sans text-sm">Starting state</h2>
          <p className="text-muted-foreground text-xs">
            For the preview only; not saved.
          </p>
          {spec.states.map((s) => (
            <Field
              key={s.name}
              id={`state-${s.name}`}
              label={s.name}
              type={s.type}
              value={current(stateValues, s.name, s.initialJson)}
              onChange={(value) =>
                onStateValues({ ...stateValues, [s.name]: value })
              }
            />
          ))}
        </section>
      ) : null}
    </div>
  );
}
