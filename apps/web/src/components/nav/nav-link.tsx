'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Is `href` the current section? "/" matches only itself. */
export function isCurrent(pathname: string, href: string, exact = false): boolean {
  if (href === '/' || exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** A navigation link that marks the current section with `aria-current` (not colour alone). */
export function NavLink({
  href,
  children,
  className,
  activeClassName,
  exact,
  onClick,
}: {
  href: string;
  children: ReactNode;
  className: string;
  activeClassName: string;
  exact?: boolean;
  onClick?: () => void;
}) {
  const current = isCurrent(usePathname() ?? '', href, exact);
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className={`${className} ${current ? activeClassName : ''}`}
    >
      {children}
    </Link>
  );
}
