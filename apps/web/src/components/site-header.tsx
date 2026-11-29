import Link from 'next/link';
import { getSession } from '@/lib/session';
import { LogoutButton } from './auth/logout-button';
import { MobileMenu } from './nav/mobile-menu';
import { NavLink } from './nav/nav-link';
import { buttonClasses } from './ui/button';

const desktopLink = 'flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold';
const desktopCurrent = 'bg-brand-50 text-brand-700';
const tabLink =
  'flex min-h-[4.5rem] flex-col items-center justify-center text-xs font-bold text-ink-muted';
const tabCurrent = 'text-brand-700 shadow-[inset_0_3px_0_var(--color-brand-600)]';

export async function SiteHeader() {
  const session = await getSession();
  const user = session.state === 'authenticated' ? session.user : null;
  const isAssistant = user?.role === 'ASSISTANT';
  // Only customers and assistants can post; the API enforces it, the header just doesn't tempt.
  const canPost = !user || user.role === 'CUSTOMER' || isAssistant;

  const primary = [
    { href: '/assistants', label: 'Assistants' },
    { href: '/search', label: 'Places' },
    ...(user ? [{ href: '/requests', label: 'Requests' }] : []),
    ...(isAssistant ? [{ href: '/assistant/requests', label: 'Jobs' }] : []),
  ];

  return (
    <header className="relative border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-2 px-4 py-2 sm:px-6">
        <Link href="/" className="mr-auto font-display text-2xl font-bold text-brand-600 md:mr-4">
          Qyou
        </Link>

        <nav aria-label="Main" className="mr-auto hidden items-center gap-1 md:flex">
          {primary.map((l) => (
            <NavLink
              key={l.href}
              href={l.href}
              className={desktopLink}
              activeClassName={desktopCurrent}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-1 md:flex">
          {user ? (
            <>
              <NavLink href="/account" className={desktopLink} activeClassName={desktopCurrent}>
                {user.name.split(' ')[0]}
              </NavLink>
              <LogoutButton variant="ghost" size="sm" />
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses('ghost', 'sm')}>
                Log in
              </Link>
              <Link href="/register" className={buttonClasses('secondary', 'sm')}>
                Sign up
              </Link>
            </>
          )}
        </div>

        {!user ? (
          <Link href="/login" className={`${buttonClasses('ghost', 'sm')} md:hidden`}>
            Log in
          </Link>
        ) : null}
        {canPost ? (
          <Link href="/requests/new" className={buttonClasses('primary', 'sm')}>
            {/* one flex child, so the button's gap can't split the words */}
            <span>
              Post<span className="sr-only sm:not-sr-only"> a request</span>
            </span>
          </Link>
        ) : null}

        <MobileMenu
          links={[
            ...primary,
            ...(user
              ? [{ href: '/account', label: 'Your account' }]
              : [
                  { href: '/register', label: 'Sign up' },
                  { href: '/login', label: 'Log in' },
                ]),
            { href: '/assistant', label: 'Become an assistant' },
          ]}
        >
          {user ? <LogoutButton variant="secondary" size="md" /> : null}
        </MobileMenu>
      </div>

      {user ? (
        <nav
          data-tabbar
          aria-label="Quick"
          className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-line bg-surface md:hidden"
        >
          {[
            { href: '/', label: 'Home' },
            { href: '/assistants', label: 'Assistants' },
            { href: '/requests', label: 'Requests' },
            ...(isAssistant ? [{ href: '/assistant/requests', label: 'Jobs' }] : []),
            { href: '/account', label: 'Account' },
          ].map((l) => (
            <NavLink key={l.href} href={l.href} className={tabLink} activeClassName={tabCurrent}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
