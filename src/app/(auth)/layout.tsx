import type { Metadata } from "next";
import Link from "next/link";
import { CodoLogo } from "@/components/branding/codo-logo";
import { ThemeMenu } from "@/components/theme-menu";

export const metadata: Metadata = { robots: { index: false } };

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="bg-surface flex flex-1 flex-col">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="rounded-lg">
          <CodoLogo />
        </Link>
        <ThemeMenu />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8">
        <div className="bg-card rounded-card w-full max-w-sm border p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
