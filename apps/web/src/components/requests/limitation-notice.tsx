/**
 * The only two places the product explains what is not live yet: right before a customer posts a
 * request, and before they accept a quote. The words live here so they cannot drift apart or start
 * to sound like a payment or a booking.
 */
export const POSTING_NOTICE =
  'You’re not paying or booking yet. Your request will be shared with eligible assistants so they can send you quotes.';

export const SELECTION_NOTICE =
  'You’re selecting your preferred assistant, not making a payment or confirming a booking. Booking and payment aren’t available yet.';

/** A static note (not a live region): quiet, readable, and next to the action it explains. */
export function LimitationNotice({ children, id }: { children: string; id?: string }) {
  return (
    <p
      id={id}
      role="note"
      className="flex items-start gap-2 rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink"
    >
      <span aria-hidden="true">ℹ</span>
      <span>{children}</span>
    </p>
  );
}
