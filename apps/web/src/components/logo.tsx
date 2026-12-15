import { Skeleton } from './ui/skeleton';

// `loading` is for the one real ambiguity this component can't resolve on
// its own: `src` undefined because there genuinely isn't a tenant logo vs.
// `src` undefined because the tenant hasn't loaded yet. Defaulting to the
// ParotHR mark in the second case is what caused it to visibly flash in
// front of every tenant's own branding on each fresh page load - a neutral
// placeholder instead keeps that transition silent. Callers that always
// know their own logo up front (marketing pages, the public login screen)
// just never pass it and keep today's behavior.
export function Logo({
  className,
  src,
  loading,
}: {
  className?: string;
  src?: string | null;
  loading?: boolean;
}) {
  if (loading) {
    return <Skeleton className={className} />;
  }
  return <img src={src ?? '/logo.png'} alt="Logo" className={`object-contain ${className ?? ''}`} />;
}
