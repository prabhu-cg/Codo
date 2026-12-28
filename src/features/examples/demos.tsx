"use client";

import { type ReactNode, useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { ExampleSlug } from "./data";

function Choices({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((option) => (
        <Button
          key={option}
          size="xs"
          variant={option === value ? "secondary" : "ghost"}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {option}
        </Button>
      ))}
    </div>
  );
}

function Buttons() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setTimeout(() => setBusy(false), 1200);
        }}
      >
        {busy ? "Saving…" : "Save"}
      </Button>
      <Button variant="outline">Cancel</Button>
    </div>
  );
}

function ProfileCard() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="bg-card rounded-card flex w-full items-center gap-3 border p-4">
      <span
        aria-hidden="true"
        className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-full font-semibold"
      >
        AR
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-foreground truncate text-sm font-semibold">
          Asha Rao
        </p>
        <p className="text-muted-foreground text-xs">Sample person</p>
      </div>
      <Button
        size="sm"
        variant={following ? "secondary" : "outline"}
        aria-pressed={following}
        onClick={() => setFollowing(!following)}
      >
        {following ? "Following" : "Follow"}
      </Button>
    </div>
  );
}

function PricingToggle() {
  const [period, setPeriod] = useState("Monthly");
  return (
    <div className="bg-card rounded-card w-full space-y-3 border p-4 text-center">
      <Choices
        label="Billing period"
        options={["Monthly", "Yearly"]}
        value={period}
        onChange={setPeriod}
      />
      <p className="text-foreground text-2xl font-semibold tabular-nums">
        {period === "Monthly" ? "₹499/month" : "₹4,990/year"}
      </p>
    </div>
  );
}

function Navigation() {
  const [page, setPage] = useState("Home");
  return (
    <nav aria-label="Example" className="bg-card rounded-full border p-1">
      <Choices
        label="Pages"
        options={["Home", "Library", "Settings"]}
        value={page}
        onChange={setPage}
      />
    </nav>
  );
}

function Newsletter() {
  const id = useId();
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <p role="status" className="text-success text-sm font-semibold">
        Subscribed. (Nothing was sent.)
      </p>
    );
  }
  return (
    <form
      className="w-full space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
      }}
    >
      <label htmlFor={id} className="text-sm font-semibold">
        Email
      </label>
      <div className="flex gap-2">
        <Input id={id} type="email" required placeholder="you@example.com" />
        <Button type="submit">Join</Button>
      </div>
    </form>
  );
}

function SortableTable() {
  const [desc, setDesc] = useState(false);
  const rows = [
    ["Button", 12],
    ["Dialog", 4],
    ["Table", 7],
  ] as const;
  const sorted = [...rows].sort((a, b) => (desc ? b[1] - a[1] : a[1] - b[1]));
  return (
    <table className="bg-card w-full text-left text-sm">
      <caption className="sr-only">Sample component usage</caption>
      <thead>
        <tr className="border-b">
          <th scope="col" className="p-2 font-semibold">
            Component
          </th>
          <th
            scope="col"
            aria-sort={desc ? "descending" : "ascending"}
            className="p-2"
          >
            <button
              type="button"
              className="font-semibold"
              onClick={() => setDesc(!desc)}
            >
              Uses {desc ? "↓" : "↑"}
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(([name, uses]) => (
          <tr key={name} className="border-b">
            <td className="p-2">{name}</td>
            <td className="p-2 tabular-nums">{uses}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ContentTabs() {
  return (
    <Tabs defaultValue="Usage" className="w-full">
      <TabsList>
        {["Usage", "Props"].map((tab) => (
          <TabsTrigger key={tab} value={tab}>
            {tab}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="Usage">Import it and drop it in.</TabsContent>
      <TabsContent value="Props">title, variant, state</TabsContent>
    </Tabs>
  );
}

function ConfirmDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="destructive" />}>
        Delete item
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete this item?</DialogTitle>
        <DialogDescription>
          This is a demonstration. Nothing will be deleted.
        </DialogDescription>
        <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function Alerts() {
  const tones = [
    ["bg-success-soft text-success", "Changes saved."],
    ["bg-warning-soft text-warning", "Your trial ends soon."],
    ["bg-destructive-soft text-destructive", "Upload failed."],
  ];
  return (
    <ul className="w-full space-y-2 text-sm">
      {tones.map(([tone, text]) => (
        <li key={text} className={cn("rounded-lg px-3 py-2", tone)}>
          {text}
        </li>
      ))}
    </ul>
  );
}

function FilterChips() {
  const [kind, setKind] = useState("All");
  const items = [
    ["Login", "Forms"],
    ["Invoice", "Tables"],
    ["Signup", "Forms"],
  ];
  return (
    <div className="space-y-3 text-center">
      <Choices
        label="Kind"
        options={["All", "Forms", "Tables"]}
        value={kind}
        onChange={setKind}
      />
      <div className="flex justify-center gap-1.5">
        {items
          .filter(([, k]) => kind === "All" || k === kind)
          .map(([name]) => (
            <Badge key={name} variant="outline">
              {name}
            </Badge>
          ))}
      </div>
    </div>
  );
}

function InstantSearch() {
  const [query, setQuery] = useState("");
  const names = ["Accordion", "Avatar", "Badge", "Breadcrumb"].filter((n) =>
    n.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="w-full space-y-2">
      <Input
        type="search"
        aria-label="Search sample components"
        placeholder="Search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="text-muted-foreground text-sm" role="status">
        {names.join(", ") || "No matches"}
      </p>
    </div>
  );
}

function StatTiles() {
  const [range, setRange] = useState("Week");
  const stats = range === "Week" ? [18, 4] : [72, 15];
  return (
    <div className="w-full space-y-2">
      <Choices
        label="Range"
        options={["Week", "Month"]}
        value={range}
        onChange={setRange}
      />
      <dl className="grid grid-cols-2 gap-2">
        {["Views", "Exports"].map((label, i) => (
          <div key={label} className="bg-card rounded-xl border p-3">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="text-foreground text-2xl font-semibold tabular-nums">
              {stats[i]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const DEMOS: Record<ExampleSlug, () => ReactNode> = {
  buttons: Buttons,
  cards: ProfileCard,
  "pricing-cards": PricingToggle,
  navigation: Navigation,
  forms: Newsletter,
  tables: SortableTable,
  tabs: ContentTabs,
  dialogs: ConfirmDialog,
  alerts: Alerts,
  filters: FilterChips,
  search: InstantSearch,
  dashboards: StatTiles,
};
