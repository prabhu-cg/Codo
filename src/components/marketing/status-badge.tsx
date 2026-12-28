import { Badge } from "@/components/ui/badge";

export type Status = "available" | "building" | "planned";

const LABEL = {
  available: { text: "Available", variant: "success" },
  building: { text: "In development", variant: "soft" },
  planned: { text: "Planned", variant: "outline" },
} as const;

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={LABEL[status].variant}>{LABEL[status].text}</Badge>;
}
