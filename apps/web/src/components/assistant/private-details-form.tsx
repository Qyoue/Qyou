'use client';

import type { FormEvent } from 'react';
import type { OwnDashboard } from '@/lib/assistants';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/text-field';
import { useApiAction } from './use-api-action';
import { useContinue } from './use-continue';

/** The legal name is PRIVATE: only Qyou reviewers see it. */
export function PrivateDetailsForm({
  details,
  editScope,
  nextHref,
}: {
  details: NonNullable<OwnDashboard['private']>;
  editScope: 'full' | 'limited' | 'none';
  nextHref?: string | undefined;
}) {
  const save = useApiAction();
  const next = useContinue(nextHref);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await save.run(
      'PUT',
      '/api/v1/assistants/me/private',
      { legalName: String(data.get('legalName') ?? '') },
      { success: 'Details saved.' },
    );
    next.after(result);
  }

  return (
    <form onSubmit={onSave} noValidate className="space-y-5">
      <p className="rounded-xl bg-canvas p-3 text-sm text-ink-muted">
        <strong className="text-ink">Private.</strong> Your legal name is never shown on your
        profile. Only the Qyou team reviewing your application can see it.
      </p>
      <TextField
        label="Legal name"
        name="legalName"
        defaultValue={details.legalName ?? ''}
        disabled={editScope !== 'full'}
        error={save.fieldErrors.legalName}
        hint="As it appears on your ID."
      />
      {save.error ? <Alert tone="error">{save.error}</Alert> : null}
      {save.notice ? <Alert tone="success">{save.notice}</Alert> : null}
      <Button type="submit" loading={save.pending} disabled={editScope !== 'full'}>
        {save.pending ? 'Saving…' : next.label('Save details')}
      </Button>
    </form>
  );
}
