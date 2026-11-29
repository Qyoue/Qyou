import Link from 'next/link';
import type { Category } from '@/lib/catalog';
import { CategoryIcon } from './category-icon';

/**
 * A compact way into posting a request for a type of place. Deliberately shows no venue counts: a
 * customer can post with just a city, so "no locations yet" on every card told them nothing useful.
 */
export function CategoryLink({ category }: { category: Category }) {
  return (
    <Link
      href={`/requests/new?category=${category.slug}`}
      className="flex min-h-16 items-center gap-3 rounded-2xl border border-line px-4 py-2 font-semibold hover:border-brand-600 hover:bg-brand-50"
    >
      <CategoryIcon iconKey={category.iconKey} className="h-6 w-6 shrink-0 text-brand-600" />
      <span>{category.name}</span>
    </Link>
  );
}
