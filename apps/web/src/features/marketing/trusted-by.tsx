// Real organizations already running on ParotHR. Each with a logo file
// shows it (wrapped in a small white card so a logo with its own dark or
// transparent background still reads cleanly against this light strip);
// anyone without one on hand yet just shows their name as text instead.
const CUSTOMERS: { name: string; logoSrc?: string }[] = [
  { name: 'NALAG', logoSrc: '/logos/nalag.webp' },
  { name: 'Josh Travels', logoSrc: '/logos/josh-travels.png' },
  { name: 'Venture G', logoSrc: '/logos/venture-g.png' },
  { name: "Awo's Bakery" },
  { name: 'Ringlife Home Healthcare', logoSrc: '/logos/ringlife-home-healthcare.png' },
];

export function TrustedBy() {
  return (
    <section className="border-b border-border px-4 py-10 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Trusted by growing businesses across Ghana
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
          {CUSTOMERS.map((customer) =>
            customer.logoSrc ? (
              <div
                key={customer.name}
                className="flex h-14 w-28 items-center justify-center rounded-lg border border-border bg-white p-2"
              >
                <img
                  src={customer.logoSrc}
                  alt={customer.name}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <span key={customer.name} className="text-base font-semibold text-muted-foreground/70">
                {customer.name}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
