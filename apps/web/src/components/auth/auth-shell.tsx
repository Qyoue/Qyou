import type { ReactNode } from 'react';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-6xl lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold">{title}</h1>
          {subtitle ? <p className="mt-2 text-ink-muted">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-6 text-center text-sm text-ink-muted">{footer}</div> : null}
        </div>
      </div>
      <aside
        aria-hidden="true"
        className="hidden lg:m-6 lg:flex lg:flex-col lg:justify-end lg:rounded-3xl lg:bg-brand-600 lg:p-12 lg:text-white"
      >
        <p className="font-display text-4xl font-bold leading-tight">
          Someone to wait in line,
          <br />
          so you can get on with your day.
        </p>
        <ol className="mt-8 space-y-4 text-lg">
          {['Describe the job', 'Compare quotes', 'Choose your preferred assistant'].map(
            (label, i) => (
              <li key={label} className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-base font-bold ${i === 0 ? 'bg-accent text-ink' : 'border-2 border-white'}`}
                >
                  {i + 1}
                </span>
                {label}
              </li>
            ),
          )}
        </ol>
      </aside>
    </main>
  );
}
