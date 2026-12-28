import Link from "next/link";
import { CodoLogo } from "@/components/brand/codo-logo";
import { ThemeMenu } from "@/components/theme-menu";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="bg-background border-b">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="rounded-lg">
            <CodoLogo />
          </Link>
          <ThemeMenu />
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="text-muted-foreground border-t px-4 py-4 text-center text-xs">
        Codo is in development.
      </footer>
    </>
  );
}
