"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Blocks,
  CreditCard,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { CodoLogo } from "@/components/branding/codo-logo";
import { LinkButton } from "@/components/link-button";
import { ThemeMenu } from "@/components/theme-menu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { signOut } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/projects", label: "Projects", icon: FolderKanban },
  { href: "/app/components", label: "Components", icon: Blocks },
  { href: "/app/providers", label: "Providers", icon: KeyRound },
  { href: "/app/workspaces", label: "Workspaces", icon: Users },
  { href: "/app/billing", label: "Billing", icon: CreditCard },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  name,
  email,
  children,
}: {
  name: string;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav aria-label="Application" className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-medium",
              current
                ? "bg-primary-soft text-primary-text font-semibold"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex flex-1">
      <aside className="bg-sidebar hidden w-60 shrink-0 border-r p-4 lg:block">
        <Link href="/app/dashboard" className="mb-6 block rounded-lg px-2">
          <CodoLogo />
        </Link>
        {nav}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background flex h-16 items-center gap-2 border-b px-4 sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button variant="ghost" size="icon" className="lg:hidden" />
              }
            >
              <Menu aria-hidden="true" />
              <span className="sr-only">Open menu</span>
            </SheetTrigger>
            <SheetContent side="left" className="bg-sidebar p-4">
              <SheetTitle>Menu</SheetTitle>
              {nav}
            </SheetContent>
          </Sheet>
          <div className="ml-auto flex items-center gap-1.5">
            <LinkButton href="/app/new">
              <Plus aria-hidden="true" />
              <span>
                New<span className="hidden sm:inline"> component</span>
              </span>
            </LinkButton>
            <ThemeMenu />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" size="icon" />}
                aria-label="Account menu"
              >
                {name.slice(0, 1).toUpperCase()}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    <span className="block truncate">{name}</span>
                    <span className="text-muted-foreground block truncate text-xs font-normal">
                      {email}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/app/settings")}>
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut()}>
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
