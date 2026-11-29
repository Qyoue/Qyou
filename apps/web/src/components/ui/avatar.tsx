/** Initials only: Qyou stores no profile photos. Decorative, since the name is always shown beside it. */
export function Avatar({
  name,
  tone = 'accent',
  className = 'h-12 w-12 text-lg',
}: {
  name: string;
  tone?: 'accent' | 'mint';
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${tone === 'accent' ? 'bg-accent text-ink' : 'bg-brand-50 text-brand-700'} ${className}`}
    >
      {initials}
    </span>
  );
}
