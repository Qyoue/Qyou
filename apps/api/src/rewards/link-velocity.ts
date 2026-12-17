export interface LinkAction {
  userId: string;
  publicKey: string;
  at: Date;
}

export type LinkFlag = 'rapid_relink' | 'shared_key';

const DAY_MS = 24 * 60 * 60 * 1000;

export function linkFlags(history: LinkAction[], next: LinkAction): LinkFlag[] {
  const all = [...history, next];
  const within = (ms: number) => all.filter((a) => next.at.getTime() - a.at.getTime() < ms);
  const flags: LinkFlag[] = [];

  if (within(DAY_MS).filter((a) => a.userId === next.userId).length > 3) {
    flags.push('rapid_relink');
  }
  const owners = new Set(
    within(30 * DAY_MS)
      .filter((a) => a.publicKey === next.publicKey)
      .map((a) => a.userId),
  );
  if (owners.size > 2) flags.push('shared_key');
  return flags;
}
