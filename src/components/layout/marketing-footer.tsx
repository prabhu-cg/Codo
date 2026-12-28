import Link from "next/link";
import { CodoLogo } from "@/components/branding/codo-logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      ["/features", "Features"],
      ["/how-it-works", "How it works"],
      ["/examples", "Examples"],
      ["/pricing", "Pricing"],
    ],
  },
  {
    title: "Company",
    links: [
      ["/about", "About"],
      ["#contact", "Contact"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["/privacy", "Privacy"],
      ["/terms", "Terms"],
    ],
  },
];

const link = "text-muted-foreground hover:text-foreground";

export function MarketingFooter() {
  return (
    <footer className="band-desk">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-4 sm:px-6">
        <div>
          <CodoLogo />
          <p className="text-muted-foreground mt-2 text-sm">
            Build components. Your way.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-foreground text-sm font-semibold">
              {column.title}
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {column.links.map(([href, label]) => (
                <li key={href}>
                  {href.startsWith("#") ? (
                    // A drawer, not a page; see ContactDrawer.
                    <a href={href} className={link}>
                      {label}
                    </a>
                  ) : (
                    <Link href={href} className={link}>
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
