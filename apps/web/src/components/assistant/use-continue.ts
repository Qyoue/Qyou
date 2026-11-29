'use client';

import { useRouter } from 'next/navigation';

/**
 * For the step-by-step application: after a successful save, move to the next part. Without a
 * `nextHref` (the approved assistant's dashboard) the form just saves, as before.
 */
export function useContinue(nextHref: string | undefined) {
  const router = useRouter();
  return {
    label: (plain: string) => (nextHref ? 'Save and continue' : plain),
    after: (result: { ok: boolean }) => {
      if (result.ok && nextHref) router.push(nextHref);
    },
  };
}
