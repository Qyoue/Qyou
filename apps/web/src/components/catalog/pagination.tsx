import Link from 'next/link';
import { searchQueryString, type SearchParams } from '@/lib/catalog';

/** Previous/next links (plain anchors, so pagination works without JavaScript). */
export function Pagination({
  page,
  totalPages,
  params,
  basePath = '/search',
  hrefFor,
}: {
  page: number;
  totalPages: number;
  params?: SearchParams;
  basePath?: string;
  /** Build the link for a page yourself (used by pages whose filters are not the catalog's). */
  hrefFor?: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const href =
    hrefFor ??
    ((target: number) => {
      const query = searchQueryString({ ...params, page: target });
      return query ? `${basePath}?${query}` : basePath;
    });
  const base =
    'inline-flex h-11 items-center rounded-xl border border-control px-4 text-sm font-semibold hover:border-ink';
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className={base}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-ink-muted">
        Page {page} of {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={href(page + 1)} rel="next" className={base}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
