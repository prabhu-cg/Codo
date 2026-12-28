import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Showcase } from "./showcase";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

/** Internal reference for reviewing components; hidden in production. */
export default function DesignSystemPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <Showcase />;
}
