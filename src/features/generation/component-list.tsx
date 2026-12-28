import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export function ComponentList({
  items,
}: {
  items: { id: string; name: string | null; language: string }[];
}) {
  return (
    <ul className="bg-card rounded-card divide-y border">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/app/components/${item.id}`}
            className="hover:bg-surface flex items-center justify-between gap-3 px-5 py-3"
          >
            <span className="text-foreground truncate text-sm font-semibold">
              {item.name}
            </span>
            <Badge variant="outline">
              {item.language === "ts" ? "TypeScript" : "JavaScript"}
            </Badge>
          </Link>
        </li>
      ))}
    </ul>
  );
}
