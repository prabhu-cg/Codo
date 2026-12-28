/** About, Privacy and Terms: desk ground, one white card of sections. */
export function LegalPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-surface flex-1">
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {subtitle ? (
          <p className="text-muted-foreground mt-3">{subtitle}</p>
        ) : null}
        <div className="doc-card bg-card text-muted-foreground rounded-card [&_a]:text-primary-text [&_h2]:text-foreground mt-10 border p-6 text-sm leading-relaxed sm:p-8 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:text-base [&_li+li]:mt-1.5 [&_p+p]:mt-3 [&_section+section]:mt-8 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </div>
    </div>
  );
}
