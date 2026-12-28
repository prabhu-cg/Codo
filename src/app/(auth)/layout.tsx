import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CodoLogo, CodoMark } from "@/components/branding/codo-logo";
import { ThemeMenu } from "@/components/theme-menu";

export const metadata: Metadata = { robots: { index: false } };

/**
 * From `lg`: photograph on the left (58%), form on the desk ground to the
 * right. Below that, the form alone. Photo credit: public/auth/CREDITS.md.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[58fr_42fr]">
      <aside className="relative hidden overflow-hidden lg:block">
        <Image
          src="/auth/panel.jpg"
          alt=""
          fill
          sizes="58vw"
          fetchPriority="high"
          className="object-cover"
        />
        <div className="photo-scrim absolute inset-0 flex flex-col justify-between p-12 text-white">
          <Link href="/" className="w-fit rounded-lg">
            <span className="inline-flex items-center gap-3">
              <CodoMark mono className="h-8" />
              <span className="font-display text-3xl leading-none">Codo</span>
            </span>
          </Link>
          <div className="max-w-md">
            <p className="font-display text-5xl leading-[1.05] text-balance">
              Say what you need. Keep the code.
            </p>
            <p className="mt-5 text-lg text-white/85">
              Describe a component, check it over and copy React you can read.
            </p>
          </div>
          <p className="text-sm text-white/75">
            © {new Date().getFullYear()} Codo
          </p>
        </div>
      </aside>
      <div className="bg-surface flex flex-1 flex-col">
        <header className="flex items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="rounded-lg lg:invisible">
            <CodoLogo />
          </Link>
          <ThemeMenu />
        </header>
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-8">
          <div className="mb-8 hidden flex-col items-center gap-3 lg:flex">
            <CodoMark className="h-12" />
            <p className="text-muted-foreground text-sm">
              Build components. Your way.
            </p>
          </div>
          <div className="bg-card rounded-card w-full max-w-sm border p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
