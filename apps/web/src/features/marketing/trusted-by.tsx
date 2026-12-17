// Real organizations already running on ParotHR, by name. Text only - no
// logo files to source, and no tenant lookup needed to keep this accurate.
const CUSTOMER_NAMES = ['NALAG', 'Josh Travels', 'Venture G', "Awo's Bakery", 'Ringlife Home Healthcare'];

export function TrustedBy() {
  return (
    <section className="border-b border-border px-4 py-10 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Trusted by growing businesses across Ghana
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {CUSTOMER_NAMES.map((name) => (
            <span key={name} className="text-base font-semibold text-muted-foreground/70">
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
