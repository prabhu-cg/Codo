"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CodoLogo, CodoMark } from "@/components/branding/codo-logo";
import { Drawer } from "@/components/drawer";
import { EmptyState } from "@/components/empty-state";
import { FormField } from "@/components/form-field";
import { PageContainer, PageHeader } from "@/components/layout/page-shell";
import { LoadingState } from "@/components/loading-state";
import { ThemeMenu } from "@/components/theme-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-xl">{title}</h2>
      {children}
    </section>
  );
}

export function Showcase() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <main>
      <PageContainer>
        <PageHeader
          title="Design system"
          description="Internal reference for Codo's interface components."
          actions={<ThemeMenu />}
        />
        <Section title="Brand">
          <div className="flex items-center gap-6">
            <CodoLogo />
            <CodoLogo compact />
            <CodoMark mono />
          </div>
        </Section>
        <Section title="Buttons">
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Section>
        <Section title="Badges">
          <div className="flex flex-wrap gap-2">
            {(
              [
                "soft",
                "outline",
                "secondary",
                "success",
                "warning",
                "info",
                "destructive",
              ] as const
            ).map((variant) => (
              <Badge key={variant} variant={variant}>
                {variant}
              </Badge>
            ))}
          </div>
        </Section>
        <Section title="Inputs and selects">
          <div className="grid max-w-md gap-4">
            <FormField label="Component name" htmlFor="ds-name">
              <Input id="ds-name" placeholder="Pricing card" />
            </FormField>
            <FormField
              label="Description"
              htmlFor="ds-description"
              error="Describe the component."
            >
              <Textarea id="ds-description" aria-invalid />
            </FormField>
            <FormField label="Framework (native select)" htmlFor="ds-framework">
              <select
                id="ds-framework"
                className="border-input bg-card h-10 rounded-lg border text-sm"
              >
                <option>React</option>
              </select>
            </FormField>
            <Select defaultValue="TypeScript">
              <SelectTrigger aria-label="Language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TypeScript">TypeScript</SelectItem>
                <SelectItem value="JavaScript">JavaScript</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Section>
        <Section title="Tabs">
          <Tabs defaultValue="preview">
            <TabsList>
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="code">Code</TabsTrigger>
            </TabsList>
            <TabsContent value="preview">Preview panel.</TabsContent>
            <TabsContent value="code">Code panel.</TabsContent>
          </Tabs>
        </Section>
        <Section title="Cards">
          <Card className="max-w-sm">
            <CardHeader>
              <CardTitle>Pricing card</CardTitle>
              <CardDescription>Flat at rest, 20px corners.</CardDescription>
            </CardHeader>
            <CardContent>Sample content.</CardContent>
          </Card>
        </Section>
        <Section title="Overlays and feedback">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              Open drawer
            </Button>
            <Dialog>
              <DialogTrigger render={<Button variant="outline" />}>
                Open dialog
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Delete component?</DialogTitle>
                <DialogDescription>
                  Dialogs are for destructive confirmations.
                </DialogDescription>
              </DialogContent>
            </Dialog>
            <Tooltip>
              <TooltipTrigger render={<Button variant="outline" />}>
                Hover for tooltip
              </TooltipTrigger>
              <TooltipContent>A short hint</TooltipContent>
            </Tooltip>
            <Button variant="outline" onClick={() => toast.success("Saved")}>
              Show toast
            </Button>
          </div>
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title="Project settings"
            description="Create and edit flows open in a drawer."
          >
            Drawer body.
          </Drawer>
        </Section>
        <Section title="Loading and empty states">
          <div className="max-w-md">
            <LoadingState />
          </div>
          <EmptyState
            title="No components yet"
            description="Components you save appear here."
            action={<Button variant="outline">New component</Button>}
          />
        </Section>
      </PageContainer>
    </main>
  );
}
