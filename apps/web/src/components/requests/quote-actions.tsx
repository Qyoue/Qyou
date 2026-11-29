'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatNaira, type OwnerQuote, type RequestStatus } from '@/lib/requests';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { LimitationNotice, SELECTION_NOTICE } from './limitation-notice';
import { useApiAction } from '../assistant/use-api-action';

/**
 * Choose one quote. Confirms in a dialog first because it closes the others; the notice that this
 * is not a payment or a booking is on screen before anything is sent. The API re-checks everything.
 */
export function SelectQuoteButton({ requestId, quote }: { requestId: string; quote: OwnerQuote }) {
  const { run, pending, error } = useApiAction();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const name = quote.assistant.displayName;

  function close() {
    setConfirming(false);
    // After a refusal the list is probably stale (someone else was chosen, or they became ineligible).
    if (error) router.refresh();
  }

  return (
    <>
      <Button fullWidth aria-label={`Choose ${name}`} onClick={() => setConfirming(true)}>
        Choose
      </Button>
      {confirming ? (
        <ConfirmDialog title={`Choose ${name}?`} onClose={close}>
          <dl className="grid grid-cols-[1fr_auto] gap-2">
            <dt className="text-ink-muted">Quoted price</dt>
            <dd className="text-right font-bold">{formatNaira(quote.amountKobo)}</dd>
            <dt className="text-ink-muted">Other quotes</dt>
            <dd className="text-right font-bold">Will be closed</dd>
          </dl>
          <LimitationNotice id={`selection-notice-${quote.id}`}>
            {SELECTION_NOTICE}
          </LimitationNotice>
          {error ? <Alert tone="error">{error}</Alert> : null}
          <div className="flex flex-col gap-3">
            <Button
              fullWidth
              loading={pending}
              disabled={Boolean(error)}
              aria-describedby={`selection-notice-${quote.id}`}
              onClick={async () => {
                const res = await run(
                  'POST',
                  `/api/v1/service-requests/${requestId}/quotes/${quote.id}/select`,
                  {},
                );
                if (res.ok) setConfirming(false);
              }}
            >
              {pending ? 'Selecting…' : 'Yes, select this assistant'}
            </Button>
            <Button fullWidth variant="secondary" disabled={pending} onClick={close}>
              {error ? 'Close' : 'Not now'}
            </Button>
          </div>
        </ConfirmDialog>
      ) : null}
    </>
  );
}

/** Cancel the request. A reason is required once a quote has been accepted (the API enforces it). */
export function CancelRequestForm({
  requestId,
  status,
}: {
  requestId: string;
  status: RequestStatus;
}) {
  const { run, pending, error, fieldErrors } = useApiAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const needsReason = status === 'QUOTE_ACCEPTED';

  if (!open)
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Cancel this request
      </Button>
    );
  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        await run(
          'POST',
          `/api/v1/service-requests/${requestId}/cancel`,
          reason.trim() ? { reason } : {},
        );
      }}
    >
      <label htmlFor="cancel-reason" className="block text-sm font-semibold">
        Reason {needsReason ? '(required: an assistant was chosen)' : '(optional)'}
      </label>
      <textarea
        id="cancel-reason"
        value={reason}
        maxLength={300}
        rows={3}
        onChange={(e) => setReason(e.target.value)}
        aria-invalid={fieldErrors.reason ? true : undefined}
        className="w-full rounded-xl border border-control bg-surface p-3 text-sm"
      />
      {fieldErrors.reason ? (
        <p className="text-sm font-medium text-danger">▲ {fieldErrors.reason}</p>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <p className="text-sm text-ink-muted">Cancelling closes every quote and can’t be undone.</p>
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={pending}>
          {pending ? 'Cancelling…' : 'Cancel request'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() => setOpen(false)}
        >
          Keep it
        </Button>
      </div>
    </form>
  );
}
