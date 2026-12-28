"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Drawer } from "@/components/drawer";
import { FormField } from "@/components/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import {
  findModel,
  PROVIDER_IDS,
  PROVIDERS,
  type ProviderId,
} from "@/lib/ai-catalog";
import {
  connectProvider,
  disconnectProvider,
  selectModel,
  setDefaultProvider,
  testConnection,
} from "./actions";

export type Connection = {
  provider: string;
  model: string;
  last4: string;
  status: string;
  /** Already formatted, so server and browser agree. */
  checkedAt: string;
};

const select = "border-input bg-card h-10 w-full rounded-lg border text-sm";

const STATUS: Record<string, string> = {
  connected: "Connected",
  invalid_key: "Key rejected",
  model_unavailable: "Model unavailable",
  no_credit: "Out of credit",
  rate_limited: "Rate limited",
  timeout: "Didn't respond",
  provider_error: "Check failed",
};

function priceOf(id: ProviderId, model: string) {
  const price = findModel(id, model)?.price;
  return price
    ? `List price: $${price.input} in and $${price.output} out per million tokens.`
    : undefined;
}

function useRun() {
  const [pending, start] = useTransition();
  const run = (
    action: () => Promise<ActionResult>,
    message: string,
    after?: () => void,
  ) =>
    start(async () => {
      try {
        const result = await action();
        if (!result.success) return void toast.error(result.error);
        toast.success(message);
        after?.();
      } catch {
        toast.error("Something went wrong. Try again.");
      }
    });
  return [pending, run] as const;
}

export function ManagedCard({
  active,
  used,
  limit,
}: {
  active: boolean;
  used: number;
  limit: number;
}) {
  const [pending, run] = useRun();
  return (
    <section
      aria-labelledby="managed"
      className="bg-card rounded-card space-y-3 border p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="managed" className="mr-auto text-xl">
          Codo-managed AI
        </h2>
        {active ? <Badge>Default</Badge> : null}
      </div>
      <p className="text-muted-foreground text-sm">
        Runs on Groq with Codo&rsquo;s account. Nothing to set up and nothing to
        pay a provider. You have used {used} of {limit} managed generations this
        month.
      </p>
      {active ? null : (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            run(() => setDefaultProvider(null), "Using Codo-managed AI")
          }
        >
          Use as default
        </Button>
      )}
    </section>
  );
}

export function ProviderCards({
  connections,
  defaultProvider,
}: {
  connections: Connection[];
  defaultProvider: string | null;
}) {
  return PROVIDER_IDS.map((id) => (
    <ProviderCard
      key={id}
      id={id}
      connection={connections.find((c) => c.provider === id)}
      active={defaultProvider === id}
    />
  ));
}

function ProviderCard({
  id,
  connection,
  active,
}: {
  id: ProviderId;
  connection?: Connection;
  active: boolean;
}) {
  const info = PROVIDERS[id];
  const [pending, run] = useRun();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);

  return (
    <section
      aria-labelledby={id}
      className="bg-card rounded-card space-y-3 border p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={id} className="mr-auto text-xl">
          {info.name}
        </h2>
        {active ? <Badge>Default</Badge> : null}
        <Badge variant="outline">
          {!info.verified
            ? "Not available yet"
            : connection
              ? (STATUS[connection.status] ?? "Check failed")
              : "Not connected"}
        </Badge>
      </div>

      {!info.verified ? (
        <p className="text-muted-foreground text-sm">
          Codo offers a provider only after testing it against the real service,
          and {info.name} hasn&rsquo;t been through that yet.
        </p>
      ) : (
        <p className="text-muted-foreground text-sm">{info.billing}</p>
      )}

      {connection ? (
        <>
          <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted-foreground">API key</dt>
            <dd className="font-mono">••••••••{connection.last4}</dd>
            <dt className="text-muted-foreground">Last checked</dt>
            <dd>{connection.checkedAt}</dd>
          </dl>
          {info.verified ? (
            <FormField
              label={`${info.name} model`}
              htmlFor={`${id}-model`}
              hint={priceOf(id, connection.model)}
            >
              <select
                id={`${id}-model`}
                className={select}
                value={connection.model}
                disabled={pending}
                onChange={(e) => {
                  const next = e.target.value;
                  run(() => selectModel(id, next), "Model changed");
                }}
              >
                {info.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {info.verified && !active ? (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() =>
                  run(
                    () => setDefaultProvider(id),
                    `${info.name} is now the default`,
                  )
                }
              >
                Use as default
              </Button>
            ) : null}
            {info.verified ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    run(() => testConnection(id), "The connection works")
                  }
                >
                  {pending ? "Working…" : "Test connection"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(true)}
                >
                  Replace key
                </Button>
              </>
            ) : null}
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setRemoving(true)}
            >
              Disconnect
            </Button>
          </div>
        </>
      ) : info.verified ? (
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          Connect {info.name}
        </Button>
      ) : null}

      <KeyDrawer
        id={id}
        open={editing}
        model={connection?.model}
        replacing={!!connection}
        onClose={() => setEditing(false)}
      />

      <Dialog open={removing} onOpenChange={setRemoving}>
        <DialogContent>
          <DialogTitle>Disconnect {info.name}?</DialogTitle>
          <DialogDescription>
            Codo will delete your stored key.
            {active ? " Codo-managed AI becomes your default." : ""} The key
            stays valid at {info.name} until you revoke it there.
          </DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                run(
                  () => disconnectProvider(id),
                  `${info.name} disconnected`,
                  () => setRemoving(false),
                )
              }
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function KeyDrawer({
  id,
  open,
  model,
  replacing,
  onClose,
}: {
  id: ProviderId;
  open: boolean;
  model?: string;
  replacing: boolean;
  onClose: () => void;
}) {
  const info = PROVIDERS[id];
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const close = () => {
    setError(null);
    onClose();
  };

  return (
    <Drawer
      open={open}
      onOpenChange={(o) => !o && close()}
      title={replacing ? `Replace ${info.name} key` : `Connect ${info.name}`}
      description={info.billing}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          start(async () => {
            try {
              const result = await connectProvider({
                provider: id,
                apiKey: String(data.get("apiKey") ?? ""),
                model: String(data.get("model") ?? ""),
              });
              if (!result.success) return setError(result.error);
              toast.success(
                replacing ? "Key replaced" : `${info.name} connected`,
              );
              close();
            } catch {
              setError("Something went wrong. Try again.");
            }
          });
        }}
      >
        <FormField
          label="API key"
          htmlFor="apiKey"
          error={error ?? undefined}
          hint="Stored encrypted. It is never shown again, only its last four characters."
        >
          <Input
            id="apiKey"
            name="apiKey"
            type="password"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </FormField>
        <p className="text-sm">
          <a
            href={info.keysUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary-text underline"
          >
            Get a key from {info.name}
          </a>
        </p>
        <FormField label="Model" htmlFor="model">
          <select
            id="model"
            name="model"
            className={select}
            defaultValue={model ?? info.models[0].id}
          >
            {info.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </FormField>
        <Button type="submit" disabled={pending}>
          {pending ? "Testing…" : "Test and save"}
        </Button>
      </form>
    </Drawer>
  );
}
