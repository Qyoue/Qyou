/** Shared look and error wiring for selects, text areas and plain inputs. */
export const controlClasses = (error?: string) =>
  `w-full rounded-xl border bg-surface px-4 text-base text-ink disabled:bg-canvas disabled:text-ink-muted ${
    error ? 'border-2 border-danger' : 'border-control hover:border-ink'
  }`;

export const labelClasses = 'mb-1.5 block text-sm font-semibold';

export function FieldError({ message, id }: { message: string | undefined; id?: string }) {
  return message ? (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-danger">
      <span aria-hidden="true">▲</span>
      <span>{message}</span>
    </p>
  ) : null;
}
