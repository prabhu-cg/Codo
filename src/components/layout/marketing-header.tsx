"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { CodoLogo } from "@/components/branding/codo-logo";
import { LinkButton } from "@/components/link-button";
import { ThemeMenu } from "@/components/theme-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MARKETING_NAV } from "@/lib/site";
import { cn } from "@/lib/utils";

export function MarketingHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = MARKETING_NAV.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={() => setOpen(false)}
      aria-current={pathname === item.href ? "page" : undefined}
      className={cn(
        "rounded-full px-3.5 py-2 text-sm font-medium",
        pathname === item.href
          ? "bg-primary-soft text-primary-text font-semibold"
          : "text-muted-foreground hover:bg-secondary",
      )}
    >
      {item.label}
    </Link>
  ));

  return (
    <header className="bg-background sticky top-0 z-40 border-b">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="rounded-lg">
          <CodoLogo />
        </Link>
        <nav aria-label="Main" className="hidden gap-1 min-[769px]:flex">
          {links}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeMenu />
          <LinkButton
            href="/login"
            variant="ghost"
            className="hidden min-[769px]:inline-flex"
            prefetch={false}
          >
            Log in
          </LinkButton>
          <LinkButton href="/signup" variant="outline" prefetch={false}>
            <span>
              Start <span className="hidden min-[769px]:inline">building </span>
              free
            </span>
          </LinkButton>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-[769px]:hidden"
                />
              }
            >
              <Menu aria-hidden="true" />
              <span className="sr-only">Open menu</span>
            </SheetTrigger>
            <SheetContent side="right" className="p-4">
              <SheetTitle>Menu</SheetTitle>
              <nav aria-label="Main" className="flex flex-col gap-1">
                {links}
                <Link
                  href="/login"
                  prefetch={false}
                  className="text-muted-foreground hover:bg-secondary rounded-full px-3.5 py-2 text-sm font-medium"
                >
                  Log in
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
