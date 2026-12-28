import Link from "next/link";
import { CodoLogo } from "@/components/branding/codo-logo";
import { ThemeMenu } from "@/components/theme-menu";

export function MarketingHeader() {
  return (
    <header className="bg-background border-b">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="rounded-lg">
          <CodoLogo />
        </Link>
        <ThemeMenu />
      </div>
    </header>
  );
}
