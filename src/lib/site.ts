import type { Metadata } from "next";

export const MARKETING_NAV = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/examples", label: "Examples" },
  { href: "/pricing", label: "Pricing" },
] as const;

export const PUBLIC_ROUTES = [
  "/",
  ...MARKETING_NAV.map((item) => item.href),
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    // A page's openGraph replaces the layout's, so restate the image.
    openGraph: {
      type: "website",
      siteName: "Codo",
      title,
      description,
      url: path,
      images: ["/opengraph-image.png"],
    },
  };
}
