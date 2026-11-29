'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

/**
 * A modal confirmation built on the native <dialog>: the browser traps focus, closes on Escape and
 * returns focus to the opener. A bottom sheet on phones, a centred panel on wider screens.
 */
export function ConfirmDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-3xl bg-surface p-5 text-ink backdrop:bg-ink/60 sm:m-auto sm:max-w-lg sm:rounded-3xl sm:p-7"
    >
      <h2 id={titleId} className="text-2xl font-bold">
        {title}
      </h2>
      <div className="mt-4 space-y-4">{children}</div>
    </dialog>
  );
}
